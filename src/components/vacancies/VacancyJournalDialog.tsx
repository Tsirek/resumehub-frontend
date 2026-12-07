import { ArrowUpRight, CalendarDays, Check, ListTodo, NotebookPen, Plus, Trash2, X } from "lucide-react";
import { useEffect, useId, useState, type FormEvent } from "react";
import { errorMessage } from "../../api/client";
import {
  addVacancyTask,
  deleteVacancyTask,
  getVacancyTasks,
  setVacancyTaskCompleted,
  updateVacancy,
  type VacancyTask,
} from "../../api/vacancies";
import { cn } from "../../lib/utils";
import { VACANCY_STATUS_OPTIONS } from "../../lib/vacancyStatus";
import type { Vacancy, VacancyStatus } from "../../types";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { Select } from "../ui/Select";
import { Textarea } from "../ui/Textarea";

interface VacancyJournalDialogProps {
  vacancy: Vacancy;
  statusBusy: boolean;
  onStatusChange: (status: VacancyStatus) => Promise<void>;
  onClose: () => void;
  onNotesSaved: (notes: string) => void;
  onNextStepDateSaved: (nextStepDate: Vacancy["nextStepDate"]) => void;
}

export function VacancyJournalDialog({
  vacancy, statusBusy, onStatusChange, onClose, onNotesSaved, onNextStepDateSaved,
}: VacancyJournalDialogProps) {
  const titleId = useId();
  const taskInputId = useId();
  const dateInputId = useId();
  const [statusError, setStatusError] = useState("");
  const [tasks, setTasks] = useState<VacancyTask[] | null>(null);
  const [taskText, setTaskText] = useState("");
  const [loadError, setLoadError] = useState("");
  const [taskError, setTaskError] = useState("");
  const [retry, setRetry] = useState(0);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const [dateDraft, setDateDraft] = useState(vacancy.nextStepDate ?? "");
  const [savingDate, setSavingDate] = useState(false);
  const [dateFeedback, setDateFeedback] = useState<{ text: string; error: boolean } | null>(null);
  const [notes, setNotes] = useState(vacancy.notes);
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesFeedback, setNotesFeedback] = useState<{ text: string; error: boolean } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getVacancyTasks(vacancy.id, controller.signal).then(
      (items) => {
        if (!controller.signal.aborted) setTasks(items);
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setLoadError(errorMessage(error));
      },
    );
    return () => controller.abort();
  }, [vacancy.id, retry]);

  async function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = taskText.trim();
    if (!text || adding || tasks === null) return;
    setAdding(true);
    setTaskError("");
    try {
      const task = await addVacancyTask(vacancy.id, text);
      setTasks((items) => items ? [...items, task] : [task]);
      setTaskText("");
    } catch (error) {
      setTaskError(errorMessage(error));
    } finally {
      setAdding(false);
    }
  }

  function replaceTask(task: VacancyTask) {
    setTasks((items) => items?.map((item) => item.id === task.id ? task : item) ?? null);
  }

  async function changeTask(task: VacancyTask, operation: "toggle" | "delete") {
    if (busy.has(task.id)) return;
    setBusy((ids) => new Set(ids).add(task.id));
    setTaskError("");
    const next = { ...task, completed: !task.completed };
    if (operation === "toggle") replaceTask(next);
    try {
      if (operation === "toggle") {
        replaceTask(await setVacancyTaskCompleted(vacancy.id, task.id, next.completed));
      } else {
        await deleteVacancyTask(vacancy.id, task.id);
        setTasks((items) => items?.filter((item) => item.id !== task.id) ?? null);
      }
    } catch (error) {
      if (operation === "toggle") replaceTask(task);
      setTaskError(errorMessage(error));
    } finally {
      setBusy((ids) => {
        const updated = new Set(ids);
        updated.delete(task.id);
        return updated;
      });
    }
  }

  async function saveNotes(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingNotes || vacancy.notes === notes) return;
    setSavingNotes(true);
    setNotesFeedback(null);
    try {
      const saved = await updateVacancy(vacancy.id, { notes });
      setNotes(saved.notes);
      onNotesSaved(saved.notes);
      setNotesFeedback({ text: "Заметки сохранены", error: false });
    } catch (error) {
      setNotesFeedback({ text: errorMessage(error), error: true });
    } finally {
      setSavingNotes(false);
    }
  }

  async function saveNextStepDate(nextStepDate: Vacancy["nextStepDate"]) {
    if (savingDate || vacancy.nextStepDate === nextStepDate) return;
    setSavingDate(true);
    setDateFeedback(null);
    try {
      const saved = await updateVacancy(vacancy.id, { nextStepDate });
      setDateDraft(saved.nextStepDate ?? "");
      onNextStepDateSaved(saved.nextStepDate);
      setDateFeedback({ text: saved.nextStepDate ? "Дата сохранена" : "Дата убрана", error: false });
    } catch (error) {
      setDateFeedback({ text: errorMessage(error), error: true });
    } finally {
      setSavingDate(false);
    }
  }

  async function changeStatus(status: VacancyStatus) {
    setStatusError("");
    try {
      await onStatusChange(status);
    } catch (error) {
      setStatusError(errorMessage(error));
    }
  }

  const completed = tasks?.filter((task) => task.completed).length ?? 0;
  const orderedTasks = tasks?.toSorted((left, right) => Number(left.completed) - Number(right.completed));

  return (
    <Dialog open onClose={onClose} labelledBy={titleId} className="w-[calc(100%-1rem)] max-w-3xl">
      <div className="max-h-[90dvh] overflow-y-auto">
        <header className="relative border-b border-line bg-linear-to-br from-primary-soft/80 to-white px-5 pb-5 pt-6 sm:px-8 sm:pb-6 sm:pt-8">
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть ежедневник"
            className="absolute right-4 top-4 grid size-9 cursor-pointer place-items-center rounded-full text-muted hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-primary"
          >
            <X className="size-5" aria-hidden />
          </button>
          <p className="pr-10 text-sm font-medium text-primary">Ежедневник и заметки</p>
          <h2 id={titleId} className="mt-2 break-words pr-10 text-2xl font-semibold tracking-tight sm:text-3xl">
            {vacancy.company}
          </h2>
          <p className="mt-1 break-words text-sm text-muted sm:text-base">{vacancy.position}</p>
          <div className="mt-5 flex flex-wrap items-end gap-x-5 gap-y-3">
            <Select
              label="Этап отклика"
              value={vacancy.status}
              options={VACANCY_STATUS_OPTIONS}
              onChange={(status) => void changeStatus(status)}
              disabled={statusBusy}
              className="w-44"
            />
            <form
              className="min-w-0"
              onSubmit={(event) => {
                event.preventDefault();
                void saveNextStepDate(dateDraft || null);
              }}
            >
              <label htmlFor={dateInputId} className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-muted">
                <CalendarDays className="size-4" aria-hidden /> Дата следующего шага
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id={dateInputId}
                  type="date"
                  min="1970-01-01"
                  max="2099-12-31"
                  value={dateDraft}
                  disabled={savingDate}
                  onChange={(event) => {
                    setDateDraft(event.target.value);
                    setDateFeedback(null);
                  }}
                  className="min-h-9 rounded-lg border border-line bg-white px-2.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
                />
                <Button type="submit" variant="secondary" size="sm" loading={savingDate} disabled={dateDraft === (vacancy.nextStepDate ?? "")}>
                  Сохранить дату
                </Button>
                {vacancy.nextStepDate && (
                  <button
                    type="button"
                    disabled={savingDate}
                    onClick={() => void saveNextStepDate(null)}
                    className="cursor-pointer rounded px-1 py-1 text-xs text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
                  >
                    Убрать дату
                  </button>
                )}
              </div>
            </form>
            {vacancy.url && (
              <a href={vacancy.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 py-2 text-sm text-primary hover:underline">
                Открыть вакансию <ArrowUpRight className="size-4" aria-hidden />
              </a>
            )}
          </div>
          {statusError && <p role="alert" className="mt-2 text-sm text-red-600">{statusError}</p>}
          {dateFeedback && (
            <p role={dateFeedback.error ? "alert" : "status"} className={dateFeedback.error ? "mt-2 text-sm text-red-600" : "mt-2 text-sm text-muted"}>
              {dateFeedback.text}
            </p>
          )}
        </header>

        <div className="grid gap-6 p-5 sm:p-8 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <section aria-label="Задачи">
            <div className="flex items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 text-lg font-semibold">
                <ListTodo className="size-5 text-primary" aria-hidden /> Задачи
              </h3>
              {!!tasks?.length && (
                <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary" aria-live="polite">
                  {completed} из {tasks.length}
                </span>
              )}
            </div>

            {loadError ? (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <p role="alert" className="text-sm text-red-600">{loadError}</p>
                <Button variant="secondary" size="sm" onClick={() => { setLoadError(""); setRetry(retry + 1); }}>
                  Повторить
                </Button>
              </div>
            ) : !orderedTasks ? (
              <p role="status" className="mt-4 text-sm text-muted">Загружаем задачи…</p>
            ) : (
              <>
                {orderedTasks.length > 0 && (
                  <ul className="mt-3 divide-y divide-line">
                    {orderedTasks.map((task) => (
                      <li key={task.id} className="flex items-center gap-2">
                        <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 py-3">
                          <input
                            type="checkbox"
                            checked={task.completed}
                            disabled={busy.has(task.id)}
                            onChange={() => void changeTask(task, "toggle")}
                            className="peer sr-only"
                          />
                          <span
                            aria-hidden
                            className={cn(
                              "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border transition peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary peer-disabled:opacity-60",
                              task.completed ? "border-primary bg-primary text-white" : "border-muted/45 text-transparent",
                            )}
                          >
                            <Check className="size-4" />
                          </span>
                          <span className={cn("min-w-0 break-words text-sm leading-6", task.completed && "text-muted line-through")}>
                            {task.text}
                          </span>
                        </label>
                        <button
                          type="button"
                          disabled={busy.has(task.id)}
                          onClick={() => void changeTask(task, "delete")}
                          aria-label={`Удалить задачу: ${task.text}`}
                          className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <form onSubmit={addTask} className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-field p-2 focus-within:ring-2 focus-within:ring-primary/25">
                  <label htmlFor={taskInputId} className="sr-only">Новая задача</label>
                  <input
                    id={taskInputId}
                    placeholder="Добавить задачу…"
                    value={taskText}
                    maxLength={300}
                    readOnly={adding}
                    onChange={(event) => setTaskText(event.target.value)}
                    className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm outline-none placeholder:text-muted"
                  />
                  <button
                    type="submit"
                    disabled={!taskText.trim() || adding}
                    aria-label="Добавить задачу"
                    className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg bg-primary text-white hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-default disabled:bg-primary-soft disabled:text-primary/50"
                  >
                    <Plus className="size-5" aria-hidden />
                  </button>
                </form>
                {taskError && <p role="alert" className="mt-2 text-sm text-red-600">{taskError}</p>}
              </>
            )}
          </section>

          <form onSubmit={saveNotes} className="min-w-0 rounded-2xl border border-line bg-field/60 p-4">
            <h3 className="flex items-center gap-2 font-semibold">
              <NotebookPen className="size-4 text-primary" aria-hidden /> Заметки
            </h3>
            <Textarea
              aria-label="Заметки"
              placeholder="Детали отклика или собеседования"
              value={notes}
              rows={5}
              maxLength={20000}
              disabled={savingNotes}
              className="mt-3 text-sm shadow-none"
              onChange={(event) => { setNotes(event.target.value); setNotesFeedback(null); }}
            />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button type="submit" variant="secondary" size="sm" loading={savingNotes} disabled={notes === vacancy.notes}>
                Сохранить заметки
              </Button>
              {notesFeedback && (
                <p role={notesFeedback.error ? "alert" : "status"} className={notesFeedback.error ? "text-sm text-red-600" : "text-sm text-muted"}>
                  {notesFeedback.text}
                </p>
              )}
            </div>
          </form>
        </div>
      </div>
    </Dialog>
  );
}
