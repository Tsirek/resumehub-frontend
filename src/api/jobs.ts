import { ApiError, request } from './client';

export const jobStages = ['created', 'processing', 'analyzed', 'completed'] as const;
export type JobStatus = typeof jobStages[number] | 'failed';

export interface BackgroundJob {
  status: JobStatus;
  error?: string | null;
}

export const isActiveBackgroundJob = (job: BackgroundJob) =>
  job.status !== 'completed' && job.status !== 'failed';

export function isBackgroundJob(value: unknown): value is BackgroundJob {
  if (typeof value !== 'object' || value === null || !('status' in value)) return false;
  const knownStatus = jobStages.some((stage) => stage === value.status) || value.status === 'failed';
  return knownStatus && (!('error' in value) || value.error === null || typeof value.error === 'string');
}

export async function requestJob<T extends BackgroundJob>(path: string, options: RequestInit) {
  const job = await request<T>(path, options);
  if (!isBackgroundJob(job)) throw new ApiError(502, 'API вернул неизвестный статус задачи.');
  return job;
}
