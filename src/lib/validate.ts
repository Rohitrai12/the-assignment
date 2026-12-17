import { PRIORITIES, STATUSES, type Priority, type Status, type TaskInput } from "./types";

export type ValidationError = {
  error: string;
};

function isStatus(value: unknown): value is Status {
  return typeof value === "string" && (STATUSES as readonly string[]).includes(value);
}

function isPriority(value: unknown): value is Priority {
  return typeof value === "string" && (PRIORITIES as readonly string[]).includes(value);
}

export function validateCreate(input: TaskInput):
  | { ok: true; data: { title: string; description: string; status: Status; priority: Priority } }
  | { ok: false; error: string } {
  const title = typeof input.title === "string" ? input.title.trim() : "";
  if (!title) {
    return { ok: false, error: "Title is required." };
  }
  if (title.length > 120) {
    return { ok: false, error: "Title must be 120 characters or fewer." };
  }

  const description =
    typeof input.description === "string" ? input.description.trim() : "";
  if (description.length > 500) {
    return { ok: false, error: "Description must be 500 characters or fewer." };
  }

  const status = input.status ?? "Todo";
  if (!isStatus(status)) {
    return { ok: false, error: "Status must be Todo, In Progress, or Done." };
  }

  const priority = input.priority ?? "Medium";
  if (!isPriority(priority)) {
    return { ok: false, error: "Priority must be Low, Medium, or High." };
  }

  return { ok: true, data: { title, description, status, priority } };
}

export function validatePatch(input: TaskInput):
  | {
      ok: true;
      data: Partial<{
        title: string;
        description: string;
        status: Status;
        priority: Priority;
      }>;
    }
  | { ok: false; error: string } {
  const data: Partial<{
    title: string;
    description: string;
    status: Status;
    priority: Priority;
  }> = {};

  if (input.title !== undefined) {
    if (typeof input.title !== "string" || !input.title.trim()) {
      return { ok: false, error: "Title cannot be empty." };
    }
    const title = input.title.trim();
    if (title.length > 120) {
      return { ok: false, error: "Title must be 120 characters or fewer." };
    }
    data.title = title;
  }

  if (input.description !== undefined) {
    if (typeof input.description !== "string") {
      return { ok: false, error: "Description must be a string." };
    }
    const description = input.description.trim();
    if (description.length > 500) {
      return { ok: false, error: "Description must be 500 characters or fewer." };
    }
    data.description = description;
  }

  if (input.status !== undefined) {
    if (!isStatus(input.status)) {
      return { ok: false, error: "Status must be Todo, In Progress, or Done." };
    }
    data.status = input.status;
  }

  if (input.priority !== undefined) {
    if (!isPriority(input.priority)) {
      return { ok: false, error: "Priority must be Low, Medium, or High." };
    }
    data.priority = input.priority;
  }

  if (Object.keys(data).length === 0) {
    return { ok: false, error: "No valid fields to update." };
  }

  return { ok: true, data };
}
