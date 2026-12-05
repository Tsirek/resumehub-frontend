import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { analyzeVacancy, getVacancyAnalysis, vacancyAnalysisPath, type AdaptationJob } from '../../api/adaptation';
import { errorMessage } from '../../api/client';
import { isActiveBackgroundJob } from '../../api/jobs';
import { duplicateResume, getResumes } from '../../api/resumes';
import { getVacancy } from '../../api/vacancies';
import { JobProgress } from '../../components/jobs/JobProgress';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { useJobPolling } from '../../hooks/useJobPolling';
import { usePageTitle } from '../../hooks/usePageTitle';
import { resumePath, ROUTES } from '../../router/paths';
import type { AdaptationResult, Resume, Vacancy } from '../../types';

export function AdaptationPage() {
  usePageTitle('Адаптация');
  const [params] = useSearchParams();
  const vacancyId = params.get('vacancy');
  const resumeId = params.get('resume');
  return <AdaptationForm key={JSON.stringify([vacancyId, resumeId])} vacancyId={vacancyId} initialResumeId={resumeId} />;
}

function AdaptationForm({ vacancyId, initialResumeId }: { vacancyId: string | null; initialResumeId: string | null }) {
  const [data, setData] = useState<{ resumes: Resume[]; vacancy: Vacancy | null } | null>(null);
  const [loadError, setLoadError] = useState<string>();
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [resumeId, setResumeId] = useState('');
  const [text, setText] = useState('');
  const [result, setResult] = useState<AdaptationResult | null>(null);
  const [job, setJob] = useState<AdaptationJob | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copying, setCopying] = useState(false);
  const [copyId, setCopyId] = useState<string>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getResumes(controller.signal),
      vacancyId ? getVacancy(vacancyId, controller.signal) : null,
    ]).then(([resumes, vacancy]) => {
      if (controller.signal.aborted) return;
      const preferred = initialResumeId ?? vacancy?.resumeId;
      setResumeId(resumes.find((resume) => resume.id === preferred)?.id ?? resumes[0]?.id ?? '');
      setText(vacancy?.description ?? '');
      setData({ resumes, vacancy });
    }).catch((error) => {
      if (!controller.signal.aborted) setLoadError(errorMessage(error));
    });
    return () => controller.abort();
  }, [vacancyId, initialResumeId, loadAttempt]);

  const active = !!job && isActiveBackgroundJob(job);
  const { error: pollError, retry } = useJobPolling(
    job ? vacancyAnalysisPath(job.id) : null, getVacancyAnalysis, setJob, true, active,
  );
  const analysis = result ?? (job?.status === 'completed' ? job.result : null);
  const locked = submitting || active || copying;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resumeId || !text.trim() || locked) return;
    clearAnalysis();
    setSubmitting(true);
    try {
      const response = await analyzeVacancy(text.trim(), resumeId, vacancyId ?? undefined);
      if ('status' in response) setJob(response);
      else setResult(response);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  function clearAnalysis() {
    setJob(null);
    setResult(null);
    setCopyId(undefined);
    setError(undefined);
  }

  async function createCopy() {
    setCopying(true);
    setError(undefined);
    try {
      const copy = await duplicateResume(resumeId);
      setCopyId(copy.id);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setCopying(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Адаптация резюме" subtitle="Сравните технологии из вакансии с навыками и проектами выбранного резюме." />
      {loadError && (
        <div className="space-y-3">
          <p role="alert" className="text-sm text-red-700">{loadError}</p>
          <Button size="sm" variant="secondary" onClick={() => {
            setLoadError(undefined);
            setLoadAttempt((attempt) => attempt + 1);
          }}>Повторить загрузку</Button>
        </div>
      )}
      {!data && !loadError && <p role="status" className="text-muted">Загрузка…</p>}
      {data && (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <form onSubmit={submit} className="space-y-5 rounded-2xl border border-line bg-white p-5 sm:p-6">
            {data.vacancy && <h2 className="text-lg font-semibold">{data.vacancy.position} · {data.vacancy.company}</h2>}
            {data.resumes.length ? (
              <Select label="Резюме" value={resumeId} disabled={locked}
                options={data.resumes.map(({ id, title }) => ({ value: id, label: title }))}
                onChange={(value) => { setResumeId(value); clearAnalysis(); }} />
            ) : (
              <Link to={ROUTES.resumes} className="text-sm font-medium text-primary underline">Создайте резюме для анализа</Link>
            )}
            <Textarea label="Текст вакансии" value={text} rows={8} maxLength={50000} disabled={locked} required
              onChange={(event) => { setText(event.target.value); clearAnalysis(); }} />
            <Button type="submit" disabled={!resumeId || !text.trim() || locked} loading={submitting}>
              Анализировать вакансию
            </Button>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          </form>

          <section aria-label="Результат анализа" className="min-w-0 space-y-4 rounded-2xl border border-line bg-white p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Соответствие вакансии</h2>
            {job && <JobProgress job={job} />}
            {pollError && active && (
              <div className="space-y-2">
                <p role="status" className="text-sm text-amber-900">
                  Не удалось обновить статус. {pollError.message} {pollError.retrying && 'Повторяем запрос…'}
                </p>
                {!pollError.retrying && <Button size="sm" variant="secondary" onClick={retry}>Обновить статус</Button>}
              </div>
            )}
            {!analysis && !job && <p className="text-sm text-muted">Здесь появятся найденные в вакансии технологии и рекомендации.</p>}
            {job?.status === 'completed' && !analysis && <p className="text-sm text-muted">API завершил анализ без рекомендаций.</p>}
            {analysis && (
              <>
                {analysis.requirements.length ? (
                  <ul className="divide-y divide-line">
                    {analysis.requirements.map(({ label, matched }, index) => (
                      <li key={index} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                        <span className="break-words">{label}</span>
                        <span className={matched ? 'text-emerald-800' : 'text-muted'}>
                          {matched ? 'Указано в резюме' : 'Не найдено в резюме'}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-sm text-muted">В тексте не нашлось технологий для сравнения.</p>}
                {analysis.advice && (
                  <div className="rounded-xl bg-primary-soft p-4 text-sm">
                    <h3 className="font-semibold">{analysis.advice.projectName}</h3>
                    <p className="mt-2 whitespace-pre-wrap break-words">{analysis.advice.text}</p>
                  </div>
                )}
                {copyId ? (
                  <Link to={resumePath(copyId)} target="_blank" rel="noopener" className="text-sm font-medium text-primary underline">
                    Открыть копию в новой вкладке
                  </Link>
                ) : (
                  <Button size="sm" variant="secondary" loading={copying} onClick={() => void createCopy()}>
                    Создать копию для правок
                  </Button>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
