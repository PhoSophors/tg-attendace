"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  Clock,
  Lightbulb,
  LogIn,
  LogOut,
  MapPin,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useAttendanceSchedule,
  useCurrentUser,
  useGeolocation,
  useLocationState,
  useMyAttendance,
  useRecordAttendance,
  useTelegram,
} from "@/hooks";
import {
  formatMinutesDuration,
  LATE_REASON_SUGGESTIONS,
  MIN_LATE_REASON_LENGTH,
} from "@/lib/attendance-schedule";
import {
  formatBongGreeting,
  formatReadableDate,
  formatShortTime,
} from "@/lib/format";
import { formatDistance, isWithinGeofence } from "@/lib/geo";
import { AttendanceActionCircle } from "./AttendanceActionCircle";
import {
  AttendanceStatusBadge,
  LocationZoneBadge,
  WorkScheduleBadge,
} from "./AttendanceStatusBadge";

const LocationForm = dynamic(
  () => import("@/app/location/LocationForm").then((mod) => mod.LocationForm),
  {
    ssr: false,
    loading: () => (
      <div className="card-shadow h-80 animate-pulse rounded-3xl border bg-card/70" />
    ),
  }
);

export function AttendanceForm() {
  const [note, setNote] = useState("");
  const noteInputRef = useRef<HTMLInputElement | null>(null);

  const schedule = useAttendanceSchedule();
  const { user: telegramUser, notifyHaptic } = useTelegram();
  const { data: currentUser } = useCurrentUser();
  const {
    data: locationState,
    isPending: isLocationPending,
    isError: isLocationError,
    error: locationError,
  } = useLocationState();
  const { data: records = [] } = useMyAttendance();
  const attendanceMutation = useRecordAttendance();

  const activeLocation = locationState?.activeLocation ?? null;

  const {
    coords,
    isLocating,
    error: geoError,
    refresh: refreshGps,
  } = useGeolocation({
    autoStart: Boolean(activeLocation),
  });

  const todayRecord = schedule
    ? records.find((record) => record.attendanceDate === schedule.dateString)
    : undefined;
  const hasCheckedInToday = Boolean(todayRecord);
  const hasCheckedOutToday = Boolean(todayRecord?.checkedOutAt);

  const geofence =
    activeLocation && coords
      ? isWithinGeofence(
          coords.latitude,
          coords.longitude,
          activeLocation.latitude,
          activeLocation.longitude,
          activeLocation.radiusMeters
        )
      : null;

  const isInsideZone = geofence?.inside ?? false;
  const isOutsideZone = Boolean(coords && geofence && !geofence.inside);

  const requiresLateReason = Boolean(
    schedule?.isWithinCheckInWindow && schedule.isLate && !hasCheckedInToday
  );
  const isLateReasonMissing =
    requiresLateReason && note.trim().length < MIN_LATE_REASON_LENGTH;

  async function handleCircleTap() {
    if (attendanceMutation.isPending || hasCheckedOutToday) return;

    if (!coords || !isInsideZone) {
      await refreshGps();
      return;
    }

    if (isLateReasonMissing) {
      notifyHaptic("warning");
      noteInputRef.current?.focus();
      noteInputRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }

    attendanceMutation.mutate(
      {
        latitude: coords.latitude,
        longitude: coords.longitude,
        note: note.trim() || undefined,
      },
      {
        onSuccess: (result) => {
          setNote("");
          notifyHaptic(result.record.status === "late" ? "warning" : "success");
        },
        onError: () => notifyHaptic("error"),
      }
    );
  }

  const greetingText = formatBongGreeting(
    schedule?.hour,
    currentUser?.firstName ?? telegramUser?.first_name,
    currentUser?.lastName ?? telegramUser?.last_name
  );

  const showOutsideHoursNotice = Boolean(
    schedule && !schedule.isWithinCheckInWindow && !hasCheckedOutToday
  );

  const confirmedLocationName =
    attendanceMutation.data?.action === "check_out"
      ? attendanceMutation.data.record.checkOutLocationName
      : attendanceMutation.data?.record.checkInLocationName;
  const confirmedDistance =
    attendanceMutation.data?.action === "check_out"
      ? attendanceMutation.data.record.checkOutDistanceMeters
      : attendanceMutation.data?.record.checkInDistanceMeters;

  return (
    <section className="flex flex-col gap-4">
      {/* Greeting, Live Clock & Status Badges */}
      <div className="flex flex-col gap-2 px-0.5">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-xl font-semibold tracking-tight">
            {greetingText}
          </h1>
          <p className="text-xs text-muted-foreground tabular-nums">
            {schedule
              ? `${formatReadableDate(schedule.dateString)} · ${schedule.localTimeLabel}`
              : "Mon – Sat · 8:00 AM – 6:00 PM"}
          </p>
        </div>

        {activeLocation && (
          <div className="flex flex-wrap items-center gap-1.5">
            {todayRecord ? (
              <AttendanceStatusBadge
                status={todayRecord.status}
                lateMinutes={todayRecord.lateMinutes}
              />
            ) : (
              <WorkScheduleBadge schedule={schedule} />
            )}

            <LocationZoneBadge
              distanceMeters={geofence?.distanceMeters ?? null}
              isInsideZone={isInsideZone}
              isLocating={isLocating}
              showDistance
            />
          </div>
        )}
      </div>

      {/* Loading / Error / First-Time Location Setup / Active Check-In */}
      {isLocationPending ? (
        <div className="card-shadow h-72 animate-pulse rounded-3xl border bg-card/70" />
      ) : isLocationError ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-700 dark:text-red-300">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <span>{locationError.message}</span>
        </div>
      ) : !activeLocation ? (
        <LocationForm embedded />
      ) : (
        <div className="card-shadow flex flex-col gap-5 rounded-3xl border bg-card p-5">
          {/* Minimal 1-line active zone indicator + GPS refresh */}
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
              <MapPin
                className={`size-3.5 shrink-0 ${
                  isInsideZone
                    ? "text-emerald-600 dark:text-emerald-400"
                    : isOutsideZone
                      ? "text-red-600 dark:text-red-400"
                      : "text-sky-600 dark:text-sky-400"
                }`}
              />
              <span className="truncate font-medium text-foreground">
                {activeLocation.name}
              </span>
              <span className="shrink-0">· {activeLocation.radiusMeters}m</span>
            </span>

            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => void refreshGps()}
              disabled={isLocating}
              aria-label="Refresh GPS position"
              className="shrink-0 rounded-full text-muted-foreground"
            >
              <RefreshCw
                className={`size-3.5 ${isLocating ? "animate-spin" : ""}`}
              />
            </Button>
          </div>

          <AttendanceActionCircle
            hasCheckedInToday={hasCheckedInToday}
            hasCheckedOutToday={hasCheckedOutToday}
            checkedOutAt={todayRecord?.checkedOutAt}
            isInsideZone={isInsideZone}
            isOutsideZone={isOutsideZone}
            isLocating={isLocating}
            isSubmitting={attendanceMutation.isPending}
            isLateReasonMissing={isLateReasonMissing}
            distanceMeters={geofence?.distanceMeters ?? null}
            geoError={geoError}
            onTap={() => void handleCircleTap()}
          />

          {/* Today's Check-In / Check-Out Summary Tiles */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1 rounded-2xl border bg-muted/50 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <LogIn className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Check In</span>
              </div>
              <span className="text-lg font-semibold tracking-tight tabular-nums">
                {formatShortTime(todayRecord?.checkedInAt)}
              </span>
              <span className="truncate text-[11px] text-muted-foreground">
                {todayRecord?.checkInLocationName || "Starts 8:00 AM"}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-2xl border bg-muted/50 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <LogOut className="size-3.5 text-blue-600 dark:text-blue-400" />
                <span>Check Out</span>
              </div>
              <span className="text-lg font-semibold tracking-tight tabular-nums">
                {formatShortTime(todayRecord?.checkedOutAt)}
              </span>
              <span className="truncate text-[11px] text-muted-foreground">
                {todayRecord?.checkOutLocationName ||
                  (hasCheckedInToday ? "Ready at 6:00 PM" : "Ends 6:00 PM")}
              </span>
            </div>
          </div>

          {/* Late Notice, Outside Hours & Note Input */}
          {!hasCheckedOutToday && (
            <>
              {requiresLateReason && schedule?.suggestion && (
                <div
                  className={`flex flex-col gap-2.5 rounded-2xl border p-3.5 text-xs ${
                    schedule.lateSeverity === "minor"
                      ? "border-amber-500/30 bg-amber-500/10 text-amber-950 dark:text-amber-200"
                      : "border-red-500/30 bg-red-500/10 text-red-950 dark:text-red-200"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <Lightbulb className="mt-0.5 size-4 shrink-0" />
                    <div className="flex flex-col gap-0.5">
                      <span className="font-semibold">
                        Running {formatMinutesDuration(schedule.lateMinutes)}{" "}
                        late today
                      </span>
                      <p className="leading-relaxed opacity-90">
                        {schedule.suggestion}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {LATE_REASON_SUGGESTIONS.map((preset) => {
                      const isSelected = note === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setNote(preset)}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all ${
                            isSelected
                              ? "border-current bg-foreground text-background"
                              : "border-current/20 bg-background/70 hover:bg-background"
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {showOutsideHoursNotice && schedule && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-blue-500/25 bg-blue-500/10 p-3.5 text-xs text-blue-950 dark:text-blue-200">
                  <Clock className="mt-0.5 size-4 shrink-0" />
                  <p className="leading-relaxed">
                    {!schedule.isWorkDay
                      ? "Enjoy your Sunday! Check-in reopens Monday at 7:00 AM."
                      : schedule.isBeforeCheckInWindow
                        ? "You're early! Check-in opens at 7:00 AM for the 8:00 AM shift."
                        : hasCheckedInToday
                          ? "Work hours ended at 6:00 PM. Tap Check Out whenever you're ready to leave."
                          : "Check-in closed at 6:00 PM. Regular hours are Monday – Saturday, 8:00 AM – 6:00 PM."}
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="attendance-note"
                  className="text-xs font-medium text-foreground"
                >
                  {requiresLateReason ? (
                    <>
                      Reason for arriving late{" "}
                      <span className="text-destructive">*</span>
                    </>
                  ) : (
                    <span className="text-muted-foreground">
                      Note (optional)
                    </span>
                  )}
                </label>
                <Input
                  ref={noteInputRef}
                  id="attendance-note"
                  type="text"
                  className="h-11 rounded-xl px-3.5 text-sm"
                  placeholder={
                    requiresLateReason
                      ? "Tap a reason above or type yours..."
                      : hasCheckedInToday
                        ? "Any note before leaving?"
                        : "Add a short note (optional)"
                  }
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  maxLength={255}
                  aria-invalid={isLateReasonMissing}
                  disabled={attendanceMutation.isPending}
                />
                {isLateReasonMissing && (
                  <p className="text-xs text-destructive">
                    Please add a brief reason before checking in.
                  </p>
                )}
              </div>
            </>
          )}

          {/* Error Feedback */}
          {attendanceMutation.isError && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-700 dark:text-red-300">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <span className="leading-relaxed">
                {attendanceMutation.error.message}
              </span>
            </div>
          )}

          {/* Fresh Confirmation */}
          {attendanceMutation.isSuccess && (
            <div className="flex flex-col gap-2 rounded-2xl border bg-muted/40 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold">
                  {attendanceMutation.data.action === "check_out"
                    ? "Checked out"
                    : "Checked in"}{" "}
                  at{" "}
                  {formatShortTime(
                    attendanceMutation.data.action === "check_out"
                      ? attendanceMutation.data.record.checkedOutAt
                      : attendanceMutation.data.record.checkedInAt
                  )}
                </span>
                <AttendanceStatusBadge
                  status={attendanceMutation.data.record.status}
                  lateMinutes={attendanceMutation.data.record.lateMinutes}
                />
              </div>

              {confirmedLocationName && (
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <MapPin className="size-3.5" />
                  {confirmedLocationName}
                  {confirmedDistance !== null && confirmedDistance !== undefined
                    ? ` · ${formatDistance(confirmedDistance)} away`
                    : ""}
                </span>
              )}

              {attendanceMutation.data.suggestion && (
                <p className="rounded-xl bg-background/80 p-2.5 leading-relaxed text-muted-foreground">
                  {attendanceMutation.data.suggestion}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
