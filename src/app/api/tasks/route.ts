import { connection, type NextRequest } from "next/server";
import { forbidden, getRoleFromRequest } from "@/lib/auth";
import { createTask, listTasks } from "@/lib/store";
import { validateCreate } from "@/lib/validate";

export async function GET() {
  await connection();
  return Response.json({ tasks: listTasks() });
}

export async function POST(request: NextRequest) {
  if (getRoleFromRequest(request) !== "Admin") {
    return forbidden();
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = validateCreate((body ?? {}) as Record<string, unknown>);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const task = createTask(parsed.data);
  return Response.json({ task }, { status: 201 });
}
