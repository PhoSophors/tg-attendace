"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarCheck2,
  CheckCheck,
  ChevronRight,
  History,
  LocateFixed,
  LogIn,
  LogOut,
  MapPin,
} from "lucide-react";
import {
  AttendanceStatusBadge,
  WorkScheduleBadge,
} from "@/app/attendance/AttendanceStatusBadge";
import { Badge } from "@/components/ui/badge";
import { ShimmerButton } from "@/components/ui/shimmer-button";
import {
  useAttendanceSchedule,
  useCurrentUser,
  useLocationState,
  useMyAttendance,
  useTelegram,
} from "@/hooks";
import { formatMinutesDuration } from "@/lib/attendance-schedule";
import {
  formatBongGreeting,
  formatReadableDate,
  formatShortTime,
} from "@/lib/format";

export function HomeActionCards() {
  const router = useRouter();
  const schedule = useAttendanceSchedule();

  const { user: telegramUser } = useTelegram();
  const { data: currentUser } = useCurrentUser();
  const { data: locationState, isPending: isLocationPending } =
    useLocationState();
  const { data: records, isError: isHistoryError } = useMyAttendance();

  const activeLocation = locationState?.activeLocation ?? null;

  const { safeRecords, hasHistory, onTimeCount, todayRecord } = useMemo(() => {
    const list = !isHistoryError && records ? records : [];
    let onTime = 0;
    let today: (typeof list)[number] | undefined;

    for (const record of list) {
      if (record.lateMinutes === 0) onTime += 1;
      if (schedule && record.attendanceDate === schedule.dateString) {
        today = record;
      }
    }

    return {
      safeRecords: list,
      hasHistory: list.length > 0,
      onTimeCount: onTime,
      todayRecord: today,
    };
  }, [isHistoryError, records, schedule]);

  const hasCheckedInToday = Boolean(todayRecord);
  const hasCheckedOutToday = Boolean(todayRecord?.checkedOutAt);

  const greetingText = formatBongGreeting(
    schedule?.hour,
    currentUser?.firstName ?? telegramUser?.first_name,
    currentUser?.lastName ?? telegramUser?.last_name
  );

  const needsSetup = !isLocationPending && !activeLocation;
  const ctaHref = needsSetup ? "/location" : "/attendance";
  const ctaLabel = needsSetup
    ? "Set Up Check-In Location"
    : hasCheckedOutToday
      ? "View Today's Attendance"
      : hasCheckedInToday
        ? "Check Out Now"
        : "Check In Now";

  const ctaBackground = needsSetup
    ? "linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%)"
    : hasCheckedOutToday
      ? "linear-gradient(135deg, #0f172a 0%, #334155 100%)"
      : hasCheckedInToday
        ? "linear-gradient(135deg, #0d9488 0%, #059669 100%)"
        : "linear-gradient(135deg, #10b981 0%, #059669 100%)";

  const ctaShimmerColor = needsSetup
    ? "#bae6fd"
    : hasCheckedOutToday
      ? "#cbd5e1"
      : "#a7f3d0";

  const accentBarClass = needsSetup
    ? "from-sky-500 to-blue-600"
    : hasCheckedOutToday
      ? "from-blue-500 to-indigo-600"
      : hasCheckedInToday
        ? "from-teal-500 to-emerald-600"
        : "from-emerald-500 to-green-600";

  return (
    <div className="flex flex-col gap-3.5">
      {/* Main Hero Live Status Card */}
      <section className="card-shadow overflow-hidden rounded-3xl border bg-card">
        <div className={`h-1 w-full bg-gradient-to-r ${accentBarClass}`} />

        <div className="flex flex-col gap-4 p-5">
          {/* Greeting + Status Pill */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-col gap-0.5">
              <h2 className="truncate text-lg font-semibold tracking-tight">
                {greetingText}
              </h2>
              <p className="text-xs text-muted-foreground">
                {formatReadableDate(schedule?.dateString)}
              </p>
            </div>

            <div className="shrink-0">
              {needsSetup ? (
                <Badge variant="blue" className="h-6 px-2.5">
                  <MapPin />
                  Step 1
                </Badge>
              ) : todayRecord ? (
                <AttendanceStatusBadge
                  status={todayRecord.status}
                  lateMinutes={todayRecord.lateMinutes}
                />
              ) : (
                <WorkScheduleBadge schedule={schedule} />
              )}
            </div>
          </div>

          {/* Live Clock + Active Zone Strip */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border bg-muted/40 px-4 py-3.5">
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                Local Time
              </span>
              <span className="mt-0.5 text-3xl leading-none font-bold tracking-tight tabular-nums">
                {schedule?.localTimeLabel ?? "--:--"}
              </span>
            </div>

            <div className="flex max-w-[48%] flex-col items-end gap-1 text-right">
              <span className="inline-flex max-w-full items-center gap-1 rounded-full border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground">
                <span
                  className={`size-1.5 shrink-0 rounded-full ${
                    activeLocation ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
                <span className="truncate">
                  {activeLocation ? activeLocation.name : "No zone set"}
                </span>
              </span>
              <span className="text-[11px] text-muted-foreground">
                {activeLocation
                  ? `${activeLocation.radiusMeters}m GPS zone`
                  : "Set location first"}
              </span>
            </div>
          </div>

          {/* Today's Check-In / Check-Out Mini Metrics */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-0.5 rounded-2xl border bg-background/60 px-3.5 py-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <LogIn className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Check In</span>
              </div>
              <span className="mt-0.5 text-base font-semibold tracking-tight tabular-nums">
                {formatShortTime(todayRecord?.checkedInAt)}
              </span>
              <span className="truncate text-[11px] text-muted-foreground">
                {todayRecord
                  ? todayRecord.lateMinutes > 0
                    ? `Late ${formatMinutesDuration(todayRecord.lateMinutes)}`
                    : "On time"
                  : "Starts 8:00 AM"}
              </span>
            </div>

            <div className="flex flex-col gap-0.5 rounded-2xl border bg-background/60 px-3.5 py-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <LogOut className="size-3.5 text-blue-600 dark:text-blue-400" />
                <span>Check Out</span>
              </div>
              <span className="mt-0.5 text-base font-semibold tracking-tight tabular-nums">
                {formatShortTime(todayRecord?.checkedOutAt)}
              </span>
              <span className="truncate text-[11px] text-muted-foreground">
                {hasCheckedOutToday
                  ? "Shift completed"
                  : hasCheckedInToday
                    ? "Ready at 6:00 PM"
                    : "Ends 6:00 PM"}
              </span>
            </div>
          </div>

          {/* Primary Magic UI Shimmer CTA */}
          <ShimmerButton
            type="button"
            onClick={() => router.push(ctaHref)}
            borderRadius="16px"
            shimmerSize="2px"
            shimmerDuration="2.6s"
            shimmerColor={ctaShimmerColor}
            background={ctaBackground}
            className="h-12 w-full justify-between px-4 text-sm font-semibold shadow-md active:scale-[0.99]"
          >
            <span className="inline-flex items-center gap-2">
              {needsSetup ? (
                <MapPin className="size-4" />
              ) : hasCheckedOutToday ? (
                <CheckCheck className="size-4" />
              ) : hasCheckedInToday ? (
                <LogOut className="size-4" />
              ) : (
                <LocateFixed className="size-4" />
              )}
              <span>{ctaLabel}</span>
            </span>
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </ShimmerButton>
        </div>
      </section>

      {/* Bento Navigation Tiles (History hidden until user has >= 1 check-in) */}
      {hasHistory ? (
        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/history"
            className="card-shadow group flex flex-col justify-between gap-3 rounded-2xl border bg-card p-4 transition-all hover:border-foreground/20 active:scale-[0.99]"
          >
            <div className="flex items-center justify-between">
              <div className="flex size-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
                <History className="size-5" />
              </div>
              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-foreground tabular-nums">
                {safeRecords.length}d
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="inline-flex items-center justify-between text-sm font-semibold">
                <span>History</span>
                <ChevronRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </span>
              <span className="truncate text-[11px] text-muted-foreground">
                {onTimeCount} on time · Saved places
              </span>
            </div>
          </Link>

          <Link
            href="/location"
            className="card-shadow group flex flex-col justify-between gap-3 rounded-2xl border bg-card p-4 transition-all hover:border-foreground/20 active:scale-[0.99]"
          >
            <div className="flex items-center justify-between">
              <div className="flex size-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                <MapPin className="size-5" />
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  activeLocation
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${
                    activeLocation ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
                {activeLocation ? "Active" : "Setup"}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="inline-flex items-center justify-between text-sm font-semibold">
                <span>Location</span>
                <ChevronRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </span>
              <span className="truncate text-[11px] text-muted-foreground">
                {activeLocation
                  ? `${activeLocation.name} · ${activeLocation.radiusMeters}m`
                  : "Choose on map or GPS"}
              </span>
            </div>
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <Link
            href="/location"
            className="card-shadow group flex items-center justify-between gap-3 rounded-2xl border bg-card p-4 transition-all hover:border-foreground/20 active:scale-[0.99]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
                <MapPin className="size-5" />
              </div>
              <div className="flex min-w-0 flex-col">
                <span className="text-sm font-semibold">Check-In Location</span>
                <span className="truncate text-xs text-muted-foreground">
                  {activeLocation
                    ? `${activeLocation.name} (${activeLocation.radiusMeters}m) · Tap to edit`
                    : "Use current GPS or pick any spot on the map"}
                </span>
              </div>
            </div>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>

          <div className="card-shadow grid grid-cols-3 divide-x rounded-2xl border bg-card py-3 text-center">
            <div className="flex flex-col items-center gap-1 px-2">
              <MapPin className="size-4 text-sky-600 dark:text-sky-400" />
              <span className="text-[11px] font-semibold">1. Set Zone</span>
            </div>
            <div className="flex flex-col items-center gap-1 px-2">
              <LocateFixed className="size-4 text-emerald-600 dark:text-emerald-400" />
              <span className="text-[11px] font-semibold">2. 1-Tap GPS</span>
            </div>
            <div className="flex flex-col items-center gap-1 px-2">
              <CalendarCheck2 className="size-4 text-violet-600 dark:text-violet-400" />
              <span className="text-[11px] font-semibold">3. Track Time</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
