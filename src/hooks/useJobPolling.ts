import { useEffect, useState } from 'react';
import { ApiError, errorMessage } from '../api/client';
import { isActiveBackgroundJob, type BackgroundJob } from '../api/jobs';

const POLL_DELAY_MS = 4000;

export function useJobPolling<T extends BackgroundJob>(
  path: string | null,
  readJob: (path: string, signal: AbortSignal) => Promise<T | null>,
  onStatus: (job: T | null) => void,
  enabled: boolean,
  active: boolean,
  readOnMount = false,
) {
  const [error, setError] = useState<{ message: string; retrying: boolean } | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!path || !enabled) return;
    if (!active && !readOnMount) return;

    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const job = await readJob(path, controller.signal);
        if (controller.signal.aborted) return;
        onStatus(job);
        setError(null);
        if (!job || !isActiveBackgroundJob(job)) return;
      } catch (error) {
        if (controller.signal.aborted) return;
        const retrying = !(error instanceof ApiError) || error.status >= 500 || error.status === 429;
        setError({ message: errorMessage(error), retrying });
        if (!retrying) return;
      }
      timer = setTimeout(poll, POLL_DELAY_MS);
    };
    timer = setTimeout(poll, !active && readOnMount ? 0 : POLL_DELAY_MS);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [path, readJob, onStatus, enabled, active, readOnMount, reload]);

  return { error, retry: () => setReload((value) => value + 1) };
}
