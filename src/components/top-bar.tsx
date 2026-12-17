"use client";

import { ROLES } from "@/lib/types";
import { useRole } from "./role-provider";

export function TopBar() {
  const { role, setRole, isAdmin } = useRole();

  return (
    <header className="sticky top-0 z-20 border-b border-line/80 bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-sm font-bold text-white dark:text-zinc-950"
          >
            Tb
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
              Taskboard
            </p>
            <h1 className="text-lg font-semibold tracking-tight">Operations</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-zinc-500 dark:text-zinc-400" id="role-label">
            Viewing as{" "}
            <span className="font-semibold text-foreground">{role}</span>
            <span className="sr-only">
              {isAdmin
                ? "You can create, update, and delete tasks."
                : "You can view, search, and filter tasks only."}
            </span>
          </p>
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
