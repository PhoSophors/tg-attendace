"use client";

import { useMemo } from "react";
import {
  CalendarDays,
  ExternalLink,
  LogIn,
  LogOut,
  MapPin,
  RefreshCw,
} from "lucide-react";
import { AttendanceStatusBadge } from "@/app/attendance/AttendanceStatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useMyAttendance } from "@/hooks";
import { formatMinutesDuration } from "@/lib/attendance-schedule";
import { formatShortTime, parseDateParts } from "@/lib/format";
import { formatDistance, getGoogleMapsDirectionsUrl } from "@/lib/geo";

type EventLocationRowProps = {
  type: "in" | "out";
  timestamp: string;
  locationName: string | null;
  latitude: number | null;
  longitude: number | null;
  distanceMeters: number | null;
};

function EventLocationRow({
  type,
  timestamp,
  locationName,
  latitude,
  longitude,
  distanceMeters,
}: EventLocationRowProps) {
  const hasMapLink = latitude !== null && longitude !== null;

  return (
    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground tabular-nums">
      <span className="inline-flex items-center gap-1 font-medium text-foreground">
        {type === "in" ? (
          <LogIn className="size-3 text-emerald-600 dark:text-emerald-400" />
        ) : (
          <LogOut className="size-3 text-blue-600 dark:text-blue-400" />
        )}
        {type === "in" ? "In" : "Out"} {formatShortTime(timestamp)}
      </span>

      {locationName && (
        <>
          <span>from</span>
          {hasMapLink ? (
            <a
              href={getGoogleMapsDirectionsUrl(latitude, longitude)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 font-medium text-sky-600 hover:underline dark:text-sky-400"
            >
              <MapPin className="size-3" />
              <span>{locationName}</span>
              {distanceMeters !== null && (
                <span className="text-[11px] opacity-80">
                  ({formatDistance(distanceMeters)})
                </span>
              )}
              <ExternalLink className="size-2.5 opacity-70" />
            </a>
          ) : (
            <span className="inline-flex items-center gap-0.5 font-medium text-foreground">
              <MapPin className="size-3" />
              {locationName}
            </span>
          )}
        </>
      )}
    </div>
  );
}

export function HistoryDataPage() {
  const {
    data = [],
    isPending,
    isFetching,
    isError,
    error,
    refetch,
  } = useMyAttendance();

  const { totalCount, onTimeCount, lateCount } = useMemo(() => {
    let late = 0;
    for (const record of data) {
      if (record.lateMinutes > 0) late += 1;
    }
    return {
      totalCount: data.length,
      onTimeCount: data.length - late,
      lateCount: late,
    };
  }, [data]);

  return (
    <section className="flex flex-col gap-4">
      {!isPending && !isError && totalCount > 0 && (
        <div className="grid grid-cols-3 gap-2.5">
          <div className="card-shadow flex flex-col items-center rounded-2xl border bg-card py-3 text-center">
            <span className="text-lg font-bold tabular-nums">{totalCount}</span>
            <span className="text-[11px] text-muted-foreground">
              Total Days
            </span>
          </div>
          <div className="card-shadow flex flex-col items-center rounded-2xl border bg-card py-3 text-center">
            <span className="text-lg font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
              {onTimeCount}
            </span>
            <span className="text-[11px] text-muted-foreground">On Time</span>
          </div>
          <div className="card-shadow flex flex-col items-center rounded-2xl border bg-card py-3 text-center">
            <span className="text-lg font-bold text-red-600 tabular-nums dark:text-red-400">
              {lateCount}
            </span>
            <span className="text-[11px] text-muted-foreground">Late</span>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold tracking-tight">All Records</h2>
          {totalCount > 0 && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
              {totalCount}
            </span>
          )}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => void refetch()}
          disabled={isFetching}
          aria-label="Refresh history"
          className="rounded-full text-muted-foreground"
        >
          <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {isPending ? (
        <div className="flex flex-col gap-2.5">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="card-shadow h-24 animate-pulse rounded-2xl border bg-card/70"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-red-500/25 bg-red-500/10 p-4 text-xs text-red-700 dark:text-red-300">
          {error.message}
        </div>
      ) : totalCount === 0 ? (
        <div className="card-shadow flex flex-col items-center gap-2 rounded-3xl border bg-card px-6 py-10 text-center">
          <div className="flex size-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <CalendarDays className="size-5" />
          </div>
          <p className="text-sm font-medium">No attendance history yet</p>
          <p className="max-w-xs text-xs text-muted-foreground">
            Every check-in and check-out will be saved here with its exact
            location, even if you reset your active location later.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {data.map((record) => {
            const { month, day } = parseDateParts(record.attendanceDate);

            return (
              <li
                key={record.id}
                className="card-shadow flex flex-col gap-2.5 rounded-2xl border bg-card p-3.5"
              >
                <div className="flex items-start gap-3">
                  <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl border bg-muted/60 text-center">
                    <span className="text-[10px] font-semibold tracking-wider text-muted-foreground">
                      {month}
                    </span>
                    <span className="text-base leading-tight font-bold tabular-nums">
                      {day}
                    </span>
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <AttendanceStatusBadge
                        status={record.status}
                        lateMinutes={record.lateMinutes}
                      />
                      {record.status === "checked_out" &&
                        record.lateMinutes > 0 && (
                          <Badge variant="red" className="h-6 px-2">
                            {formatMinutesDuration(record.lateMinutes)} late
                          </Badge>
                        )}
                    </div>

                    <EventLocationRow
                      type="in"
                      timestamp={record.checkedInAt}
                      locationName={record.checkInLocationName}
                      latitude={record.checkInLatitude}
                      longitude={record.checkInLongitude}
                      distanceMeters={record.checkInDistanceMeters}
                    />

                    {record.checkedOutAt && (
                      <EventLocationRow
                        type="out"
                        timestamp={record.checkedOutAt}
                        locationName={record.checkOutLocationName}
                        latitude={record.checkOutLatitude}
                        longitude={record.checkOutLongitude}
                        distanceMeters={record.checkOutDistanceMeters}
                      />
                    )}
                  </div>
                </div>

                {record.note && (
                  <p className="rounded-xl bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                    “{record.note}”
                  </p>
                )}

                {record.lateMinutes > 0 && record.suggestion && (
                  <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-950 dark:text-amber-200">
                    {record.suggestion}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
