"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { PRIORITIES, STATUSES, type Priority, type Status, type Task } from "@/lib/types";

type TaskPayload = {
  title: string;
  description: string;
  status: Status;
  priority: Priority;
};

type TaskModalProps = {
  open: boolean;
  task: Task | null;
  onClose: () => void;
  onSubmit: (payload: TaskPayload) => Promise<boolean>;
  busy: boolean;
  error: string | null;
};

const EMPTY_FORM: TaskPayload = {
  title: "",
  description: "",
  status: "Todo",
  priority: "Medium",
};

export function TaskModal({
  open,
  task,
  onClose,
  onSubmit,
  busy,
  error,
}: TaskModalProps) {
  const titleId = useId();
  const descId = useId();
  const statusId = useId();
  const priorityId = useId();
  const headingId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<TaskPayload>(() =>
    task
      ? {
          title: task.title,
          description: task.description,
          status: task.status,
          priority: task.priority,
        }
      : EMPTY_FORM,
  );
  const isEdit = Boolean(task);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      titleRef.current?.focus();
    }
    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function resetForm() {
    setForm(EMPTY_FORM);
  }

  function handleOverlayMouseDown(event: MouseEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || busy) return;
    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const saved = await onSubmit({
      title: form.title.trim(),
      description: form.description.trim(),
      status: form.status,
      priority: form.priority,
    });
    if (saved) {
      resetForm();
    }
  }

  const fieldClass =
    "min-w-0 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm outline-none transition placeholder:text-zinc-400 focus:border-accent focus:ring-4 focus:ring-accent/15";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      className="task-modal"
      onClose={() => {
        resetForm();
        onClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div
        className="flex min-h-full items-center justify-center p-4 sm:p-6"
        onMouseDown={handleOverlayMouseDown}
      >
        <div
          role="document"
          className="w-full max-w-md min-w-0 overflow-hidden rounded-3xl border border-line bg-surface p-5 text-foreground shadow-[0_24px_80px_rgb(18_17_14/0.28)] sm:p-6"
          onMouseDown={(event) => event.stopPropagation()}
        >
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
                  {isEdit ? "Update" : "Create"}
                </p>
                <h2 id={headingId} className="mt-1 text-xl font-semibold tracking-tight">
                  {isEdit ? "Edit task" : "New task"}
                </h2>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                  {isEdit
                    ? "Change the title, details, status, or priority."
                    : "Add work to the shared board."}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                aria-label={isEdit ? "Close edit task dialog" : "Close new task dialog"}
                className="rounded-full p-2 text-zinc-500 transition hover:bg-surface-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
              >
                <CloseIcon />
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={titleId} className="text-sm font-medium">
                Title
              </label>
              <input
                ref={titleRef}
                id={titleId}
                name="title"
                required
                maxLength={120}
                value={form.title}
                onChange={(event) =>
                  setForm((current) => ({ ...current, title: event.target.value }))
                }
                placeholder="What needs to get done?"
                className={fieldClass}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={descId} className="text-sm font-medium">
                Description
              </label>
              <textarea
                id={descId}
                name="description"
                rows={3}
                maxLength={500}
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({ ...current, description: event.target.value }))
                }
                placeholder="Optional context"
                className={`${fieldClass} resize-y`}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor={statusId} className="text-sm font-medium">
                  Status
                </label>
                <select
                  id={statusId}
                  name="status"
                  value={form.status}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, status: event.target.value as Status }))
                  }
                  className={fieldClass}
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={priorityId} className="text-sm font-medium">
                  Priority
                </label>
                <select
                  id={priorityId}
                  name="priority"
                  value={form.priority}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      priority: event.target.value as Priority,
                    }))
                  }
                  className={fieldClass}
                >
                  {PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error ? (
              <p
                role="alert"
                className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"
              >
                {error}
              </p>
            ) : null}

            <div className="mt-1 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="rounded-full px-4 py-2.5 text-sm font-medium text-zinc-600 transition hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60 dark:text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-zinc-950"
              >
                {busy
                  ? isEdit
                    ? "Saving…"
                    : "Creating…"
                  : isEdit
                    ? "Save changes"
                    : "Create task"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </dialog>
  );
}

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M4 4l8 8M12 4l-8 8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
