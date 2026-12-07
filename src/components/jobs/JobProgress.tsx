import { TriangleAlert } from 'lucide-react';
import { jobStages, type BackgroundJob } from '../../api/jobs';
import { JobSteps } from './JobSteps';

const labels = ['Создано', 'В работе', 'Проанализировано', 'Готово'];

export function JobProgress({ job }: { job: BackgroundJob }) {
  const current = job.status === 'failed' ? -1 : jobStages.indexOf(job.status);

  return (
    <div className="rounded-xl border border-line bg-field p-4" aria-live="polite">
      <JobSteps labels={labels} current={current} completed={job.status === 'completed'} label="Этапы обработки" />
      {job.status === 'failed' && (
        <p className="mt-3 flex items-start gap-2 text-sm text-red-700">
          <TriangleAlert aria-hidden className="size-4 shrink-0" />
          {job.error || 'Обработка завершилась ошибкой.'}
        </p>
      )}
    </div>
  );
}
