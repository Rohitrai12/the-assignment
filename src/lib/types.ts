export const STATUSES = ["Todo", "In Progress", "Done"] as const;
export const PRIORITIES = ["Low", "Medium", "High"] as const;
export const ROLES = ["Admin", "Viewer"] as const;

export type Status = (typeof STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type Role = (typeof ROLES)[number];

export type Task = {
  id: string;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  createdAt: string;
  updatedAt: string;
};

export type TaskInput = {
  title?: unknown;
  description?: unknown;
  status?: unknown;
  priority?: unknown;
};
