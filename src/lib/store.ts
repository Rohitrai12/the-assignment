import type { Task } from "./types";

const GLOBAL_KEY = "__taskboard_store__" as const;

type Store = {
  tasks: Task[];
};

function seed(): Task[] {
  const now = "2026-12-10T09:00:00.000Z";
  return [
    {
      id: "tsk_01",
      title: "Draft Q1 product roadmap",
      description: "Outline themes, owners, and success metrics for the next quarter.",
      status: "Todo",
      priority: "High",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "tsk_02",
      title: "Review accessibility audit",
      description: "Triage WCAG findings from the last design-system pass.",
      status: "In Progress",
      priority: "High",
      createdAt: "2026-12-09T14:20:00.000Z",
      updatedAt: "2026-12-16T11:05:00.000Z",
    },
    {
      id: "tsk_03",
      title: "Update billing FAQ",
      description: "Add notes for prorated upgrades and failed-payment retries.",
      status: "Todo",
      priority: "Medium",
      createdAt: "2026-12-08T10:00:00.000Z",
      updatedAt: "2026-12-08T10:00:00.000Z",
    },
    {
      id: "tsk_04",
      title: "Ship search debounce",
      description: "Reduce API chatter on the dashboard filter bar.",
      status: "Done",
      priority: "Medium",
      createdAt: "2026-12-04T16:40:00.000Z",
      updatedAt: "2026-12-12T09:15:00.000Z",
    },
    {
      id: "tsk_05",
      title: "Write incident postmortem",
      description: "Document Monday's auth outage and follow-up actions.",
      status: "In Progress",
      priority: "High",
      createdAt: "2026-12-15T08:30:00.000Z",
      updatedAt: "2026-12-17T18:00:00.000Z",
    },
    {
      id: "tsk_06",
      title: "Refresh empty-state copy",
      description: "Make the no-results message clearer for new viewers.",
      status: "Todo",
      priority: "Low",
      createdAt: "2026-12-11T12:00:00.000Z",
      updatedAt: "2026-12-11T12:00:00.000Z",
    },
    {
      id: "tsk_07",
      title: "Archive stale staging flags",
      description: "Remove unused feature flags older than 90 days.",
      status: "Done",
      priority: "Low",
      createdAt: "2026-12-02T09:45:00.000Z",
      updatedAt: "2026-12-14T13:22:00.000Z",
    },
    {
      id: "tsk_08",
      title: "Prep customer interview notes",
      description: "Summarize last week's calls for the support team standup.",
      status: "In Progress",
      priority: "Medium",
      createdAt: "2026-12-13T15:10:00.000Z",
      updatedAt: "2026-12-17T10:40:00.000Z",
    },
  ];
}

function getStore(): Store {
  const globalWithStore = globalThis as typeof globalThis & {
    [GLOBAL_KEY]?: Store;
  };
  if (!globalWithStore[GLOBAL_KEY]) {
    globalWithStore[GLOBAL_KEY] = { tasks: seed() };
  }
  return globalWithStore[GLOBAL_KEY];
}

export function listTasks(): Task[] {
  return [...getStore().tasks].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

export function createTask(task: Omit<Task, "id" | "createdAt" | "updatedAt">): Task {
  const now = new Date().toISOString();
  const created: Task = {
    ...task,
    id: `tsk_${crypto.randomUUID().slice(0, 8)}`,
    createdAt: now,
    updatedAt: now,
  };
  getStore().tasks.unshift(created);
  return created;
}

export function updateTask(
  id: string,
  patch: Partial<Pick<Task, "title" | "description" | "status" | "priority">>,
): Task | null {
  const store = getStore();
  const index = store.tasks.findIndex((task) => task.id === id);
  if (index === -1) return null;
  const next: Task = {
    ...store.tasks[index],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  store.tasks[index] = next;
  return next;
}

export function deleteTask(id: string): boolean {
  const store = getStore();
  const index = store.tasks.findIndex((task) => task.id === id);
  if (index === -1) return false;
  store.tasks.splice(index, 1);
  return true;
}
