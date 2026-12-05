import { jobStatusText, type JobStatus } from '../../api/reports';
import { JobSteps } from '../jobs/JobSteps';

const stages: JobStatus[] = ['queued', 'preparing', 'waiting', 'completed'];
const labels = stages.map((stage) => jobStatusText[stage]);

export function ReportJobProgress({ status }: { status: JobStatus }) {
  const current = stages.indexOf(status);
  return (
    <div className="rounded-xl border border-line bg-field p-4" role="status">
      {current >= 0 ? (
        <JobSteps labels={labels} current={current} completed={status === 'completed'} label="Этапы анализа GitHub" />
      ) : (
        <p className={status === 'superseded' ? 'text-sm text-muted' : 'text-sm font-medium text-red-700'}>
          {jobStatusText[status]}
        </p>
      )}
    </div>
  );
}
