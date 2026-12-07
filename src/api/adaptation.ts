import type { AdaptationResult } from '../types';
import { ApiError, request } from './client';
import { isBackgroundJob, requestJob, type BackgroundJob } from './jobs';

interface AdaptationJob extends BackgroundJob {
  id: string;
  result?: AdaptationResult | null;
}

type AdaptationResponse = AdaptationResult | AdaptationJob;

const analyzePath = import.meta.env.VITE_VACANCY_ANALYSIS_PATH || '/adaptation/analyze';

export const vacancyAnalysisPath = (id: string) =>
  (import.meta.env.VITE_VACANCY_ANALYSIS_STATUS_PATH || '/adaptation/analyze/{id}')
    .replace('{id}', encodeURIComponent(id));

export async function analyzeVacancy(vacancyText: string, resumeId: string, vacancyId?: string) {
  const response = await request<AdaptationResponse>(analyzePath, {
    method: 'POST',
    body: JSON.stringify({ vacancyText, resumeId, vacancyId }),
  });
  if (response && typeof response === 'object' && 'requirements' in response && Array.isArray(response.requirements)) return response;
  if (isBackgroundJob(response) && 'id' in response && typeof response.id === 'string' && response.id) return response;
  throw new ApiError(502, 'API вернул некорректный результат анализа вакансии.');
}

export async function getVacancyAnalysis(path: string, signal: AbortSignal) {
  const job = await requestJob<AdaptationJob>(path, { signal, cache: 'no-store' });
  if (typeof job.id !== 'string' || !job.id) {
    throw new ApiError(502, 'API не вернул ID задачи анализа.');
  }
  if (job.result && !Array.isArray(job.result.requirements)) {
    throw new ApiError(502, 'API вернул некорректный результат анализа вакансии.');
  }
  return job;
}

export type { AdaptationJob };
