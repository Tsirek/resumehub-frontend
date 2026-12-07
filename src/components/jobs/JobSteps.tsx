import { Check, Circle, LoaderCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

interface JobStepsProps {
  labels: string[];
  current: number;
  completed: boolean;
  label: string;
}

export function JobSteps({ labels, current, completed, label }: JobStepsProps) {
  return (
    <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label={label}>
      {labels.map((label, index) => {
        const done = index < current || (index === current && completed);
        const running = index === current && !completed;
        const Icon = done ? Check : running ? LoaderCircle : Circle;
        return (
          <li
            key={label}
            aria-current={index === current ? 'step' : undefined}
            className={cn(
              'flex items-center gap-2 text-sm',
              done ? 'font-medium text-emerald-800' : running ? 'font-semibold text-primary' : 'text-muted',
            )}
          >
            <Icon aria-hidden className={cn('size-4 shrink-0', running && 'motion-safe:animate-spin')} />
            {label}
          </li>
        );
      })}
    </ol>
  );
}
