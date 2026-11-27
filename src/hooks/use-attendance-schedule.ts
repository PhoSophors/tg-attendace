"use client";

import { useEffect, useState } from "react";
import {
  evaluateAttendanceSchedule,
  type ScheduleEvaluation,
} from "@/lib/attendance-schedule";

const SCHEDULE_SYNC_INTERVAL_MS = 15_000;

/**
 * Keeps the client's local attendance schedule evaluation synced cleanly
 * without running clock logic during SSR prerendering.
 */
export function useAttendanceSchedule(): ScheduleEvaluation | null {
  const [schedule, setSchedule] = useState<ScheduleEvaluation | null>(null);

  useEffect(() => {
    const syncSchedule = () => {
      setSchedule(evaluateAttendanceSchedule());
    };

    const initialId = window.setTimeout(syncSchedule, 0);
    const intervalId = window.setInterval(
      syncSchedule,
      SCHEDULE_SYNC_INTERVAL_MS
    );

    return () => {
      window.clearTimeout(initialId);
      window.clearInterval(intervalId);
    };
  }, []);

  return schedule;
}
