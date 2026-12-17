"use client";

import { useMemo, useState } from "react";
import { ApiError, createTask, patchTask, removeTask } from "@/lib/api";
import { PRIORITIES, STATUSES, type Priority, type Status, type Task } from "@/lib/types";
import { TaskModal } from "./task-modal";
import { useRole } from "./role-provider";

type StatusFilter = Status | "All";
type PriorityFilter = Priority | "All";
type SortId =
  | "updated-desc"
  | "updated-asc"
  | "priority-desc"
  | "priority-asc"
  | "title-asc"
  | "title-desc"
  | "status-asc";

const SORT_OPTIONS: { id: SortId; label: string }[] = [
  { id: "updated-desc", label: "Newest updated" },
  { id: "updated-asc", label: "Oldest updated" },
  { id: "priority-desc", label: "Priority: High → Low" },
  { id: "priority-asc", label: "Priority: Low → High" },
  { id: "title-asc", label: "Title A–Z" },
  { id: "title-desc", label: "Title Z–A" },
  { id: "status-asc", label: "Status: Todo → Done" },
];

const PRIORITY_RANK: Record<Priority, number> = { Low: 0, Medium: 1, High: 2 };
const STATUS_RANK: Record<Status, number> = { Todo: 0, "In Progress": 1, Done: 2 };

function sortTasks(tasks: Task[], sort: SortId): Task[] {
  const ranked = [...tasks];
  ranked.sort((a, b) => {
    switch (sort) {
      case "updated-asc":
        return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      case "priority-desc":
        return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
      case "priority-asc":
        return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      case "title-asc":
        return a.title.localeCompare(b.title);
      case "title-desc":
        return b.title.localeCompare(a.title);
      case "status-asc":
        return STATUS_RANK[a.status] - STATUS_RANK[b.status];
      case "updated-desc":
      default:
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    }
  });
  return ranked;
}

export function Dashboard({ initialTasks }: { initialTasks: Task[] }) {
  const { role, isAdmin } = useRole();
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [notice, setNotice] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("All");
  const [sort, setSort] = useState<SortId>("updated-desc");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [modalBusy, setModalBusy] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());

  function openCreateModal() {
    setModalError(null);
    setEditingTask(null);
    setModalOpen(true);
  }

  function openEditModal(task: Task) {
    if (!isAdmin) return;
    setModalError(null);
    setEditingTask(task);
    setModalOpen(true);
  }

  function closeModal() {
    if (modalBusy) return;
    setModalOpen(false);
    setEditingTask(null);
    setModalError(null);
  }

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const next = tasks.filter((task) => {
      const matchesQuery =
        !needle ||
        task.title.toLowerCase().includes(needle) ||
        task.description.toLowerCase().includes(needle);
      const matchesStatus = statusFilter === "All" || task.status === statusFilter;
      const matchesPriority =
        priorityFilter === "All" || task.priority === priorityFilter;
      return matchesQuery && matchesStatus && matchesPriority;
    });
    return sortTasks(next, sort);
  }, [tasks, query, statusFilter, priorityFilter, sort]);

  const counts = useMemo(
    () => ({
      total: tasks.length,
      todo: tasks.filter((task) => task.status === "Todo").length,
      progress: tasks.filter((task) => task.status === "In Progress").length,
      done: tasks.filter((task) => task.status === "Done").length,
    }),
    [tasks],
  );

  function markPending(id: string, on: boolean) {
    setPendingIds((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function handleSave(payload: {
    title: string;
    description: string;
    status: Status;
    priority: Priority;
  }): Promise<boolean> {
    setModalBusy(true);
    setModalError(null);
    try {
      if (editingTask) {
        const updated = await patchTask(role, editingTask.id, payload);
        setTasks((current) =>
          current.map((item) => (item.id === editingTask.id ? updated : item)),
        );
        setNotice("Task updated.");
      } else {
        const task = await createTask(role, payload);
        setTasks((current) => [task, ...current]);
        setNotice("Task created.");
      }
      setModalOpen(false);
      setEditingTask(null);
      return true;
    } catch (error) {
      setModalError(
        error instanceof Error
          ? error.message
          : editingTask
            ? "Could not update task."
            : "Could not create task.",
      );
      return false;
    } finally {
      setModalBusy(false);
    }
  }

  async function handleStatusChange(task: Task, status: Status) {
    if (!isAdmin || task.status === status) return;
    const previous = tasks;
    setNotice(null);
    setTasks((current) =>
      current.map((item) =>
        item.id === task.id ? { ...item, status, updatedAt: new Date().toISOString() } : item,
      ),
    );
    markPending(task.id, true);
    try {
      const updated = await patchTask(role, task.id, { status });
      setTasks((current) => current.map((item) => (item.id === task.id ? updated : item)));
    } catch (error) {
      setTasks(previous);
      setNotice(
        error instanceof ApiError && error.status === 403
          ? "Viewers cannot change status."
          : error instanceof Error
            ? error.message
            : "Could not update status.",
      );
    } finally {
      markPending(task.id, false);
    }
  }

  async function handleDelete(task: Task) {
    if (!isAdmin) return;
    const previous = tasks;
    setNotice(null);
    setTasks((current) => current.filter((item) => item.id !== task.id));
    markPending(task.id, true);
    try {
      await removeTask(role, task.id);
      setNotice(`Deleted “${task.title}”.`);
    } catch (error) {
      setTasks(previous);
      setNotice(
        error instanceof ApiError && error.status === 403
          ? "Viewers cannot delete tasks."
          : error instanceof Error
            ? error.message
            : "Could not delete task.",
      );
    } finally {
      markPending(task.id, false);
    }
  }

  const filtersActive = Boolean(
    query.trim() || statusFilter !== "All" || priorityFilter !== "All",
  );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="All tasks" value={counts.total} tone="all" />
        <Stat label="Todo" value={counts.todo} tone="todo" />
        <Stat label="In progress" value={counts.progress} tone="progress" />
        <Stat label="Done" value={counts.done} tone="done" />
      </section>

      <section className="flex flex-col gap-4 rounded-3xl border border-line bg-surface p-4 shadow-[0_1px_0_rgb(28_25_21/0.04)] sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <label htmlFor="task-search" className="sr-only">
              Search tasks
            </label>
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-zinc-400">
              <SearchIcon />
            </span>
            <input
              id="task-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by title or description"
              className="w-full rounded-full border border-line bg-background py-2.5 pl-10 pr-4 text-sm outline-none transition placeholder:text-zinc-400 focus:border-accent focus:bg-surface focus:ring-4 focus:ring-accent/15"
            />
          </div>
          {isAdmin ? (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:text-zinc-950"
            >
              <PlusIcon />
              New task
            </button>
          ) : (
            <p className="rounded-full bg-surface-muted px-3 py-2 text-sm text-zinc-500">
              Viewer mode — read only
            </p>
          )}
        </div>

        <FilterGroup
          legend="Status"
          value={statusFilter}
          options={["All", ...STATUSES]}
          onChange={setStatusFilter}
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <FilterGroup
            legend="Priority"
            value={priorityFilter}
            options={["All", ...PRIORITIES]}
            onChange={setPriorityFilter}
          />
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex min-w-[12.5rem] flex-col gap-2">
              <label
                htmlFor="task-sort"
                className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500"
              >
                Sort
              </label>
              <select
                id="task-sort"
                value={sort}
                onChange={(event) => setSort(event.target.value as SortId)}
                className="rounded-full border border-line bg-background px-3 py-1.5 text-sm outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            {filtersActive ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setStatusFilter("All");
                  setPriorityFilter("All");
                }}
                className="self-end pb-1.5 text-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {notice ? (
        <p
          role="status"
          className="wrap-anywhere rounded-2xl border border-line bg-accent-soft px-4 py-3 text-sm text-foreground"
        >
          {notice}
        </p>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState filtersActive={filtersActive} />
      ) : (
        <ul className="grid gap-3">
          {filtered.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              isAdmin={isAdmin}
              pending={pendingIds.has(task.id)}
              onEdit={openEditModal}
              onStatusChange={handleStatusChange}
              onDelete={handleDelete}
            />
          ))}
        </ul>
      )}

      <TaskModal
        key={editingTask?.id ?? "create"}
        open={modalOpen}
        task={editingTask}
        onClose={closeModal}
        onSubmit={handleSave}
        busy={modalBusy}
        error={modalError}
      />
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "all" | "todo" | "progress" | "done";
}) {
  const bar = {
    all: "bg-accent",
    todo: "bg-zinc-400",
    progress: "bg-indigo-400",
    done: "bg-emerald-500",
  }[tone];

  return (
    <div className="rounded-3xl border border-line bg-surface p-4">
      <span className={`mb-3 block h-1 w-8 rounded-full ${bar}`} />
      <p className="text-sm text-zinc-500 dark:text-zinc-400">{label}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight">{value}</p>
    </div>
  );
}

function FilterGroup<T extends string>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
        {legend}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = value === option;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                selected
                  ? "bg-foreground text-background"
                  : "bg-surface-muted text-zinc-700 hover:bg-line dark:text-zinc-300"
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function TaskCard({
  task,
  isAdmin,
  pending,
  onEdit,
  onStatusChange,
  onDelete,
}: {
  task: Task;
  isAdmin: boolean;
  pending: boolean;
  onEdit: (task: Task) => void;
  onStatusChange: (task: Task, status: Status) => void;
  onDelete: (task: Task) => void;
}) {
  const statusId = `status-${task.id}`;
  const accent = {
    Todo: "before:bg-zinc-400",
    "In Progress": "before:bg-indigo-400",
    Done: "before:bg-emerald-500",
  }[task.status];

  return (
    <li
      className={`relative overflow-hidden rounded-3xl border border-line bg-surface p-4 pl-5 transition before:absolute before:inset-y-0 before:left-0 before:w-1 ${accent} ${
        pending ? "opacity-60" : "hover:border-accent/40"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start gap-2">
            <h2 className="min-w-0 max-w-full wrap-anywhere text-base font-semibold tracking-tight">
              {task.title}
            </h2>
            <PriorityBadge priority={task.priority} />
            <StatusBadge status={task.status} />
          </div>
          {task.description ? (
            <p className="mt-2 max-w-3xl wrap-anywhere text-sm leading-6 text-zinc-600 dark:text-zinc-400">
              {task.description}
            </p>
          ) : null}
        </div>

        {isAdmin ? (
          <div className="flex shrink-0 items-center gap-1.5">
            <label htmlFor={statusId} className="sr-only">
              Change status for {task.title}
            </label>
            <select
              id={statusId}
              value={task.status}
              disabled={pending}
              onChange={(event) => onStatusChange(task, event.target.value as Status)}
              className="rounded-full border border-line bg-background px-3 py-1.5 text-sm outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15 disabled:opacity-60"
            >
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onEdit(task)}
              disabled={pending}
              aria-label={`Edit ${task.title}`}
              className="rounded-full p-2 text-zinc-500 transition hover:bg-surface-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
            >
              <EditIcon />
            </button>
            <button
              type="button"
              onClick={() => onDelete(task)}
              disabled={pending}
              aria-label={`Delete ${task.title}`}
              className="rounded-full p-2 text-zinc-500 transition hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60 dark:hover:bg-red-950/40 dark:hover:text-red-300"
            >
              <TrashIcon />
            </button>
          </div>
        ) : null}
      </div>
    </li>
  );
}

function EmptyState({ filtersActive }: { filtersActive: boolean }) {
  return (
    <div className="rounded-3xl border border-dashed border-line bg-surface/70 px-6 py-16 text-center">
      <p className="text-lg font-semibold tracking-tight">
        {filtersActive ? "No tasks match these filters" : "No tasks yet"}
      </p>
      <p className="mt-2 text-sm text-zinc-500">
        {filtersActive
          ? "Try a different search, or clear the status and priority filters."
          : "Create a task to get the board started."}
      </p>
    </div>
  );
}

function PriorityBadge({ priority }: { priority: Priority }) {
  const styles = {
    High: "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300",
    Medium: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
    Low: "bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300",
  } as const;
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${styles[priority]}`}>
      {priority}
    </span>
  );
}

function StatusBadge({ status }: { status: Status }) {
  const styles = {
    Todo: "bg-surface-muted text-zinc-700 dark:text-zinc-300",
    "In Progress": "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300",
    Done: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
  } as const;
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${styles[status]}`}>
      {status}
    </span>
  );
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="4.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10.5 10.5L13.5 13.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M7 2.5v9M2.5 7h9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M9.5 3.5l3 3M3 13l.8-3.2L10.6 3a1.1 1.1 0 0 1 1.55 0l.85.85a1.1 1.1 0 0 1 0 1.55L6.2 12.2 3 13Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3.5 4.5h9M6 4.5V3.75A.75.75 0 0 1 6.75 3h2.5a.75.75 0 0 1 .75.75V4.5M6.5 7v4.5M9.5 7v4.5M4.5 4.5l.4 7.2a1.5 1.5 0 0 0 1.5 1.3h3.2a1.5 1.5 0 0 0 1.5-1.3l.4-7.2"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
