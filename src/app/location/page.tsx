import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft, History } from "lucide-react";
import { DemoNotice } from "@/components/DemoNotice";
import { LocationForm } from "./LocationForm";

export default function LocationPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pt-4 pb-10">
      <nav className="flex items-center justify-between gap-2">
        <Link
          href="/attendance"
          className="inline-flex items-center gap-1 rounded-full py-1 pr-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
          <span>Check In</span>
        </Link>
        <Link
          href="/history"
          className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <History className="size-3.5" />
          <span>History</span>
        </Link>
      </nav>

      <header className="flex flex-col gap-0.5 px-0.5">
        <h1 className="text-xl font-semibold tracking-tight">
          Check-In Location
        </h1>
        <p className="text-xs text-muted-foreground">
          Open to edit in demo mode so you can test freely.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="card-shadow h-80 animate-pulse rounded-3xl border bg-card/70" />
        }
      >
        <LocationForm />
      </Suspense>

      <DemoNotice variant="location" />
    </main>
  );
}
