import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft, MapPin } from "lucide-react";
import { DemoNotice } from "@/components/DemoNotice";
import { HistoryDataPage } from "./HistoryDataPage";

export default function HistoryPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 pt-4 pb-10">
      <nav className="flex items-center justify-between gap-2">
        <Link
          href="/attendance"
          className="inline-flex items-center gap-1 rounded-full py-1 pr-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
          <span>Check In</span>
        </Link>
        <Link
          href="/location"
          className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <MapPin className="size-3.5 text-sky-600 dark:text-sky-400" />
          <span>Location</span>
        </Link>
      </nav>

      <header className="flex flex-col gap-0.5 px-0.5">
        <h1 className="text-xl font-semibold tracking-tight">
          Attendance History
        </h1>
        <p className="text-xs text-muted-foreground">
          All check-ins and check-outs with their saved locations.
        </p>
      </header>

      <DemoNotice compact />

      <Suspense
        fallback={
          <div className="flex flex-col gap-2.5">
            <div className="card-shadow h-24 animate-pulse rounded-2xl border bg-card/70" />
            <div className="card-shadow h-24 animate-pulse rounded-2xl border bg-card/70" />
          </div>
        }
      >
        <HistoryDataPage />
      </Suspense>
    </main>
  );
}
