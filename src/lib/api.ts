import { ROLE_HEADER } from "./auth";
import type { Priority, Role, Status, Task } from "./types";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function parseError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string };
    return data.error ?? response.statusText;
  } catch {
    return response.statusText;
  }
}

function headers(role: Role, json = false): HeadersInit {
  return {
    [ROLE_HEADER]: role,
    ...(json ? { "Content-Type": "application/json" } : {}),
  };
}

export async function fetchTasks(role: Role): Promise<Task[]> {
  const response = await fetch("/api/tasks", {
    headers: headers(role),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new ApiError(await parseError(response), response.status);
  }
  const data = (await response.json()) as { tasks: Task[] };
  return data.tasks;
}

export async function createTask(
  role: Role,
  payload: { title: string; description: string; status: Status; priority: Priority },
): Promise<Task> {
  const response = await fetch("/api/tasks", {
    method: "POST",
    headers: headers(role, true),
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new ApiError(await parseError(response), response.status);
  }
  const data = (await response.json()) as { task: Task };
  return data.task;
}

export async function patchTask(
  role: Role,
  id: string,
  payload: Partial<Pick<Task, "title" | "description" | "status" | "priority">>,
): Promise<Task> {
  const response = await fetch(`/api/tasks/${id}`, {
    method: "PATCH",
    headers: headers(role, true),
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new ApiError(await parseError(response), response.status);
  }
  const data = (await response.json()) as { task: Task };
  return data.task;
}

export async function removeTask(role: Role, id: string): Promise<void> {
  const response = await fetch(`/api/tasks/${id}`, {
    method: "DELETE",
    headers: headers(role),
  });
  if (!response.ok) {
    throw new ApiError(await parseError(response), response.status);
  }
}
