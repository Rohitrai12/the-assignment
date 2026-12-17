import { NextRequest } from "next/server";
import { forbidden, getRoleFromRequest } from "@/lib/auth";
import { deleteTask, updateTask } from "@/lib/store";
import { validatePatch } from "@/lib/validate";

export async function PATCH(
  request: NextRequest,
  { params }: RouteContext<"/api/tasks/[id]">,
) {
  if (getRoleFromRequest(request) !== "Admin") {
    return forbidden();
  }

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = validatePatch((body ?? {}) as Record<string, unknown>);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const task = updateTask(id, parsed.data);
  if (!task) {
    return Response.json({ error: "Task not found." }, { status: 404 });
  }

  return Response.json({ task });
}

export async function DELETE(
  request: NextRequest,
  { params }: RouteContext<"/api/tasks/[id]">,
) {
  if (getRoleFromRequest(request) !== "Admin") {
    return forbidden();
  }

  const { id } = await params;
  const removed = deleteTask(id);
  if (!removed) {
    return Response.json({ error: "Task not found." }, { status: 404 });
  }

  return Response.json({ ok: true });
}
