import { Suspense } from "react";
import { Clock, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { DemoNotice } from "@/components/DemoNotice";
import { HomeActionCards } from "./HomeActionCards";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-between gap-5 px-4 pt-5 pb-8">
      <div className="flex flex-col gap-4">
        {/* Top App Bar */}
        <header className="flex items-center justify-between gap-3 px-0.5">
          <div className="flex items-center gap-2.5">
            <div className="card-shadow rounded-xl">
              <BrandLogo size={38} variant="badge" />
            </div>
            <div className="flex flex-col">
              <h1 className="text-sm leading-tight font-semibold tracking-tight">
                Daily Attendance
              </h1>
              <span className="text-[11px] text-muted-foreground">
                1-Tap GPS Check-In
              </span>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-[11px] font-medium text-muted-foreground shadow-2xs">
            <Clock className="size-3 text-sky-600 dark:text-sky-400" />
            <span>Mon–Sat · 8–6</span>
          </div>
        </header>

        {/* Live Hero Dashboard + Bento Actions */}
        <Suspense
          fallback={
            <div className="flex flex-col gap-3.5">
              <div className="card-shadow h-72 animate-pulse rounded-3xl border bg-card/70" />
              <div className="card-shadow h-20 animate-pulse rounded-2xl border bg-card/70" />
            </div>
          }
        >
          <HomeActionCards />
        </Suspense>

        <DemoNotice compact />
      </div>

      {/* Subtle Trust Footer */}
      <footer className="flex items-center justify-center gap-1.5 pt-2 text-[11px] text-muted-foreground">
        <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
        <span>Verified automatically with your Telegram account</span>
      </footer>
    </main>
  );
}
