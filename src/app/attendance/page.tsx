import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft, History, MapPin } from "lucide-react";
import { DemoNotice } from "@/components/DemoNotice";
import { AttendanceForm } from "./AttendanceForm";

export default function AttendancePage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 pt-4 pb-10">
      <nav className="flex items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1 rounded-full py-1 pr-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
          <span>Home</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href="/history"
            className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <History className="size-3.5" />
            <span>History</span>
          </Link>
          <Link
            href="/location"
            className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <MapPin className="size-3.5 text-sky-600 dark:text-sky-400" />
            <span>Location</span>
          </Link>
        </div>
      </nav>

      <DemoNotice compact />

      <Suspense
        fallback={
          <div className="card-shadow h-72 animate-pulse rounded-3xl border bg-card/70" />
        }
      >
        <AttendanceForm />
      </Suspense>
    </main>
  );
}
