import { Suspense } from "react";
import { connection } from "next/server";
import { Dashboard } from "@/components/dashboard";
import { RoleProvider } from "@/components/role-provider";
import { TopBar } from "@/components/top-bar";
import { listTasks } from "@/lib/store";

export default function Home() {
  return (
    <RoleProvider>
      <TopBar />
      <Suspense fallback={<BoardFallback />}>
        <TaskBoard />
      </Suspense>
    </RoleProvider>
  );
}

async function TaskBoard() {
  await connection();
  const tasks = listTasks();
  return <Dashboard initialTasks={tasks} />;
}

function BoardFallback() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-16 text-center text-sm text-zinc-500 sm:px-6">
      Loading tasks…
    </div>
  );
}
