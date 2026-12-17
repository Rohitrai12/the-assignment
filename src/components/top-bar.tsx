"use client";

import { ROLES } from "@/lib/types";
import { useRole } from "./role-provider";

export function TopBar() {
  const { role, setRole, isAdmin } = useRole();

  return (
    <header className="sticky top-0 z-20 border-b border-line/80 bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent text-sm font-bold text-white dark:text-zinc-950"
          >
            Tb
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
              Taskboard
            </p>
            <h1 className="truncate text-lg font-semibold tracking-tight">Operations</h1>
          </div>
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <div
            className="flex min-w-0 max-w-full items-center gap-2 rounded-full border border-line bg-surface-muted py-1 pr-3 pl-1"
            id="role-label"
          >
            <span
              aria-hidden="true"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-white dark:text-zinc-950"
            >
              {role.slice(0, 1)}
            </span>
            <p className="min-w-0 truncate text-sm text-zinc-500 dark:text-zinc-400">
              Logged in as{" "}
              <span className="font-semibold text-foreground">{role}</span>
            </p>
            <span className="sr-only">
              {isAdmin
                ? "You can create, update, and delete tasks."
                : "You can view, search, and filter tasks only."}
            </span>
          </div>
          <div
            role="radiogroup"
            aria-labelledby="role-label"
            className="inline-flex rounded-full border border-line bg-surface-muted p-1"
          >
            {ROLES.map((option) => {
              const selected = role === option;
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setRole(option)}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    selected
                      ? "bg-surface text-foreground shadow-sm"
                      : "text-zinc-500 hover:text-foreground"
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
}
