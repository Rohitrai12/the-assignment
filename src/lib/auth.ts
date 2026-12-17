import { NextRequest } from "next/server";
import { ROLES, type Role } from "./types";

export const ROLE_HEADER = "x-user-role";

export function parseRole(value: string | null): Role {
  if (value && (ROLES as readonly string[]).includes(value)) {
    return value as Role;
  }
  return "Viewer";
}

export function getRoleFromRequest(request: NextRequest): Role {
  return parseRole(request.headers.get(ROLE_HEADER));
}

export function forbidden() {
  return Response.json(
    { error: "Forbidden. Admin role required." },
    { status: 403 },
  );
}
