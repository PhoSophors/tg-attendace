"use client";

import {
  AlertTriangle,
  CheckCheck,
  CheckCircle2,
  Clock,
  LocateFixed,
  MapPinCheck,
  MapPinOff,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  formatMinutesDuration,
  type ScheduleEvaluation,
} from "@/lib/attendance-schedule";
import { formatDistance } from "@/lib/geo";
import type { AttendanceStatus } from "./attendance.type";

type AttendanceStatusBadgeProps = {
  status: AttendanceStatus;
  lateMinutes?: number;
};

export function AttendanceStatusBadge({
  status,
  lateMinutes = 0,
}: AttendanceStatusBadgeProps) {
  switch (status) {
    case "checked_in":
      return (
        <Badge variant="green" className="h-6 px-2.5">
          <CheckCircle2 />
          On Time
        </Badge>
      );
    case "late":
      return (
        <Badge variant="red" className="h-6 px-2.5">
          <AlertTriangle />
          {lateMinutes > 0
            ? `Late · ${formatMinutesDuration(lateMinutes)}`
            : "Late"}
        </Badge>
      );
    case "checked_out":
      return (
        <Badge variant="blue" className="h-6 px-2.5">
          <CheckCheck />
          Checked Out
        </Badge>
      );
    case "absent":
      return (
        <Badge variant="secondary" className="h-6 px-2.5">
          <XCircle />
          Absent
        </Badge>
      );
  }
}

type WorkScheduleBadgeProps = {
  schedule: ScheduleEvaluation | null;
};

export function WorkScheduleBadge({ schedule }: WorkScheduleBadgeProps) {
  if (!schedule) {
    return (
      <Badge variant="outline" className="h-6 px-2.5">
        <Clock />
        Mon–Sat · 8AM–6PM
      </Badge>
    );
  }

  if (!schedule.isWorkDay) {
    return (
      <Badge variant="blue" className="h-6 px-2.5">
        <Clock />
        Sunday Off
      </Badge>
    );
  }

  if (schedule.isBeforeCheckInWindow) {
    return (
      <Badge variant="blue" className="h-6 px-2.5">
        <Clock />
        Opens 7:00 AM
      </Badge>
    );
  }

  if (schedule.isAfterWorkHours) {
    return (
      <Badge variant="blue" className="h-6 px-2.5">
        <Clock />
        After Hours
      </Badge>
    );
  }

  if (schedule.isLate) {
    return (
      <Badge
        variant={schedule.lateSeverity === "minor" ? "amber" : "red"}
        className="h-6 px-2.5"
      >
        <AlertTriangle />
        Late · {formatMinutesDuration(schedule.lateMinutes)}
      </Badge>
    );
  }

  return (
    <Badge variant="green" className="h-6 px-2.5">
      <CheckCircle2 />
      On Time
    </Badge>
  );
}

type LocationZoneBadgeProps = {
  distanceMeters: number | null;
  isInsideZone: boolean;
  isLocating: boolean;
  showDistance?: boolean;
};

export function LocationZoneBadge({
  distanceMeters,
  isInsideZone,
  isLocating,
  showDistance = false,
}: LocationZoneBadgeProps) {
  if (distanceMeters === null) {
    return (
      <Badge variant="outline" className="h-6 px-2.5">
        <LocateFixed className={isLocating ? "animate-pulse" : ""} />
        {isLocating ? "Detecting GPS..." : "GPS Off"}
      </Badge>
    );
  }

  const distanceSuffix = showDistance
    ? ` · ${formatDistance(distanceMeters)}`
    : "";

  if (isInsideZone) {
    return (
      <Badge variant="green" className="h-6 px-2.5">
        <MapPinCheck />
        In Location{distanceSuffix}
      </Badge>
    );
  }

  return (
    <Badge variant="red" className="h-6 px-2.5">
      <MapPinOff />
      Outside Location{distanceSuffix}
    </Badge>
  );
}
