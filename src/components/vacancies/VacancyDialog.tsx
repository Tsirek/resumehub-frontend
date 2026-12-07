import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { errorMessage } from '../../api/client';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { fieldClass } from '../ui/fieldStyles';
import { VACANCY_STATUS_OPTIONS } from '../../lib/vacancyStatus';
import type { Resume, Vacancy, VacancyInput, VacancyStatus } from '../../types';

interface VacancyDialogProps {
  vacancy: Vacancy | null; // null → создание
  resumes: Resume[];
  resumeError: string | null;
  onClose: () => void;
  onSubmit: (input: VacancyInput) => Promise<void>;
}

function pickCurrentResume(resumes: Resume[]): Resume | null {
  let best: Resume | null = null;
  let bestTime = -Infinity;
  for (const resume of resumes) {
    const parsed = Date.parse(resume.updatedAt);
    const time = Number.isNaN(parsed) ? 0 : parsed;
    if (time > bestTime) {
      best = resume;
      bestTime = time;
    }
  }
  return best;
}

function isHttpUrl(value: string) {
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

interface FieldProps {
  label: string;
  htmlFor: string;
  required?: boolean;
  children: ReactNode;
}

function Field({ label, htmlFor, required, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-sm text-muted">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>
      {children}
    </div>
  );
}

export function VacancyDialog({ vacancy, resumes, resumeError, onClose, onSubmit }: VacancyDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const uid = useId();

  const [company, setCompany] = useState(vacancy?.company ?? '');
  const [position, setPosition] = useState(vacancy?.position ?? '');
  const [url, setUrl] = useState(vacancy?.url ?? '');
  const [description, setDescription] = useState(vacancy?.description ?? '');
  const [nextStepDate, setNextStepDate] = useState(vacancy?.nextStepDate ?? '');
  const [notes, setNotes] = useState(vacancy?.notes ?? '');
  const [status, setStatus] = useState<VacancyStatus>(vacancy?.status ?? 'saved');
  const [resumeId, setResumeId] = useState(
    () => (vacancy ? vacancy.resumeId : pickCurrentResume(resumes)?.id) ?? '',
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);

  const resumeOptions = resumes.map(({ id, title }) => ({ value: id, label: title }));
  if (vacancy?.resumeId && !resumeOptions.some(({ value }) => value === vacancy.resumeId)) {
    resumeOptions.push({ value: vacancy.resumeId, label: vacancy.resumeTitle || 'Прикреплённое резюме' });
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !position.trim()) {
      setError('Укажите компанию и должность.');
      return;
    }
    const trimmedUrl = url.trim();
    if (trimmedUrl && !isHttpUrl(trimmedUrl)) {
      setError('Ссылка должна начинаться с http:// или https://');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        company: company.trim(),
        position: position.trim(),
        url: trimmedUrl,
        description,
        nextStepDate: nextStepDate || null,
        notes,
        status,
        resumeId: resumeId || null,
      });
    } catch (error) {
      setError(errorMessage(error));
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${uid}-title`}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto w-full max-w-xl rounded-2xl p-0 backdrop:bg-ink/40"
    >
      <form onSubmit={handleSubmit} noValidate className="flex max-h-[90vh] flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-line px-8 py-5">
          <h2 id={`${uid}-title`} className="text-lg font-semibold text-ink">
            {vacancy ? 'Изменить вакансию' : 'Новая вакансия'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="rounded-md border border-line p-1.5 text-muted hover:bg-field hover:text-ink"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-8 py-6">
          <Field label="Компания" htmlFor={`${uid}-company`} required>
            <input
              id={`${uid}-company`}
              maxLength={200}
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className={fieldClass}
            />
          </Field>

          <Field label="Должность" htmlFor={`${uid}-position`} required>
            <input
              id={`${uid}-position`}
              maxLength={200}
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              className={fieldClass}
            />
          </Field>

          <Field label="Ссылка на вакансию" htmlFor={`${uid}-url`}>
            <input
              id={`${uid}-url`}
              type="url"
              inputMode="url"
              placeholder="https://"
              maxLength={2048}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className={fieldClass}
            />
          </Field>

          <Field label="Описание вакансии" htmlFor={`${uid}-description`}>
            <textarea
              id={`${uid}-description`}
              rows={4}
              maxLength={50000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`${fieldClass} resize-y`}
            />
          </Field>

          <Field label="Дата следующего действия" htmlFor={`${uid}-date`}>
            <input
              id={`${uid}-date`}
              type="date"
              min="1970-01-01"
              max="2099-12-31"
              value={nextStepDate}
              onChange={(e) => setNextStepDate(e.target.value)}
              className={fieldClass}
            />
          </Field>

          <Field label="Заметки" htmlFor={`${uid}-notes`}>
            <textarea
              id={`${uid}-notes`}
              rows={3}
              maxLength={20000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={`${fieldClass} resize-y`}
            />
          </Field>

          <Select label="Статус" value={status} options={VACANCY_STATUS_OPTIONS} onChange={setStatus} />

          <div>
            <Select
              label="Снимок резюме"
              value={resumeId}
              options={[{ value: '', label: 'Без снимка' }, ...resumeOptions]}
              onChange={setResumeId}
              disabled={!resumeOptions.length}
            />
            <p className="mt-1 text-xs text-muted">
              {resumeError || (resumeOptions.length
                ? 'Снимок не изменится при дальнейшей правке резюме.'
                : 'Чтобы прикрепить снимок, сначала создайте резюме.')}
            </p>
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-line px-8 py-4">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Отмена
          </Button>
          <Button type="submit" size="sm" disabled={saving}>
            {saving ? 'Сохраняем…' : 'Сохранить'}
          </Button>
        </div>
      </form>
    </dialog>
  );
}