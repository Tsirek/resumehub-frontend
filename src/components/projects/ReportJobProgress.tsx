import { isActiveJob, jobStatusText, type JobStatus, type ReportJob, type ReportProgressStage } from '../../api/reports';
import { JobSteps } from '../jobs/JobSteps';

const stages: JobStatus[] = ['queued', 'preparing', 'waiting', 'completed'];
const labels = stages.map((stage) => jobStatusText[stage]);
const progressLabels: Record<ReportProgressStage, string> = {
  checking_cache: 'Проверяем кеш',
  collecting_repository: 'Загружаем репозиторий',
  analyzing_repository: 'Анализируем репозиторий',
  repository_processed: 'Репозиторий обработан',
  building_profile: 'Собираем профиль',
  generating_resume: 'Формируем черновик резюме',
};

export function ReportJobProgress({ job }: { job: ReportJob }) {
  const { status, progress } = job;
  const current = stages.indexOf(status);
  const repo = job.repositories.find((item) => item.repo_id === progress?.repo_id);
  const emptyRepositories = job.repositories.filter((item) => item.skipped_reason === 'empty_repository');
  return (
    <div className="rounded-xl border border-line bg-field p-4" role="status">
      {current >= 0 ? (
        <JobSteps labels={labels} current={current} completed={status === 'completed'} label="Этапы анализа GitHub" />
      ) : (
        <p className={status === 'superseded' ? 'text-sm text-muted' : 'text-sm font-medium text-red-700'}>
          {jobStatusText[status]}
        </p>
      )}
      {isActiveJob(job) && progress && (
        <p className="mt-3 text-sm text-muted">
          {progressLabels[progress.stage] ?? 'Анализируем проекты'}
          {repo?.name ? ` · ${repo.name}` : ''}
          <span className="block">
            Обработано репозиториев: {progress.processed_repositories} из {progress.total_repositories}
          </span>
        </p>
      )}
      {emptyRepositories.length > 0 && (
        <p className="mt-3 text-sm text-muted">
          Пропущены репозитории без коммитов: {emptyRepositories.map((item) => item.name || item.repo_id).join(', ')}
        </p>
      )}
      {status === 'completed' && job.ml_status === 'partial' && (
        <p className="mt-3 text-sm text-muted">Готов частичный отчёт.</p>
      )}
    </div>
  );
}
