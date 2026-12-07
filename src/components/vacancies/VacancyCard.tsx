import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import { ROUTES } from "../../router/paths";
import { buttonClasses } from "../ui/buttonStyles";
import { Button } from "../ui/Button";
import { Select } from "../ui/Select";
import { VACANCY_STATUS_OPTIONS } from "../../lib/vacancyStatus";
import type { Vacancy, VacancyStatus } from "../../types";

interface VacancyCardProps {
  vacancy: Vacancy;
  busy: boolean;
  onStatusChange: (status: VacancyStatus) => void;
  onEdit: () => void;
  onJournal: () => void;
  onSnapshot: () => void;
  onDelete: () => void;
}

export function VacancyCard({
  vacancy,
  busy,
  onStatusChange,
  onEdit,
  onJournal,
  onSnapshot,
  onDelete,
}: VacancyCardProps) {
  return (
    <li
      className="flex flex-wrap items-start justify-between gap-6 border-b border-line py-7 last:border-b-0"
      aria-busy={busy}
    >
      <div className="min-w-0 flex-1">
        <h3>
          <button
            type="button"
            onClick={onJournal}
            disabled={busy}
            className="-ml-2 flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-2 py-1 text-left transition hover:bg-field focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-wait"
          >
            <span className="min-w-0">
              <span className="block break-words text-lg font-semibold text-ink">{vacancy.company}</span>
              <span className="mt-1 block break-words text-sm font-medium text-muted">{vacancy.position}</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-primary" aria-hidden />
          </button>
        </h3>
        {vacancy.url && (
          <a
            href={vacancy.url}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-block break-all text-sm text-primary underline"
          >
            Открыть вакансию ↗
          </a>
        )}
        <button
          type="button"
          onClick={onJournal}
          disabled={busy}
          className="mt-2 block cursor-pointer rounded text-left text-xs text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-wait"
        >
          {vacancy.nextStepDate
            ? `Следующий шаг: ${new Date(`${vacancy.nextStepDate}T00:00:00`).toLocaleDateString("ru-RU")}`
            : "Назначить дату следующего шага"}
        </button>
        {vacancy.resumeTitle && (
          <p className="mt-2 text-xs text-muted">
            Снимок резюме: {vacancy.resumeTitle}
          </p>
        )}
        {vacancy.notes && (
          <p className="mt-3 whitespace-pre-wrap break-words text-sm text-muted">
            {vacancy.notes}
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={busy}
            onClick={onEdit}
          >
            Изменить
          </Button>
          <Link
            to={`${ROUTES.adaptation}?${new URLSearchParams({ vacancy: vacancy.id })}`}
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            Анализировать вакансию
          </Link>
          {vacancy.resumeTitle && (
            <Button
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={onSnapshot}
            >
              Снимок резюме
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            disabled={busy}
            onClick={onDelete}
            aria-label={`Удалить вакансию ${vacancy.company}`}
          >
            Удалить
          </Button>
        </div>
      </div>
      <Select
        label="Статус"
        value={vacancy.status}
        options={VACANCY_STATUS_OPTIONS}
        onChange={onStatusChange}
        disabled={busy}
        className="w-44"
      />
    </li>
  );
}
