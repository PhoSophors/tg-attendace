export const DEFAULT_ATTENDANCE_TIMEZONE = "Asia/Phnom_Penh";
export const WORK_START_HOUR = 8; // 8:00 AM
export const WORK_START_MINUTE = 0;
export const WORK_END_HOUR = 18; // 6:00 PM
export const WORK_END_MINUTE = 0;
export const EARLY_CHECK_IN_HOUR = 7; // Allow early check-in from 7:00 AM
export const MIN_LATE_REASON_LENGTH = 3;

export const WORK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export type WorkWeekday = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";

export type LateSeverity = "none" | "minor" | "moderate" | "severe";

export type ScheduleEvaluation = {
  timeZone: string;
  dateString: string;
  weekday: WorkWeekday;
  localTimeLabel: string;
  hour: number;
  minute: number;
  isWorkDay: boolean;
  isBeforeCheckInWindow: boolean;
  isAfterWorkHours: boolean;
  isWithinCheckInWindow: boolean;
  isLate: boolean;
  lateMinutes: number;
  lateSeverity: LateSeverity;
  suggestion: string | null;
  earlyLeaveMinutes: number;
  earlyLeaveSuggestion: string | null;
};

export const LATE_REASON_SUGGESTIONS = [
  "Traffic jam on the way",
  "Public transport delay",
  "Medical / personal errand",
  "Overslept — making up time today",
] as const;

export function formatMinutesDuration(totalMinutes: number): string {
  const safeMinutes = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safeMinutes / 60);
  const minutes = safeMinutes % 60;

  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

export function getLateSuggestion(lateMinutes: number): {
  severity: LateSeverity;
  suggestion: string | null;
} {
  if (lateMinutes <= 0) {
    return { severity: "none", suggestion: null };
  }

  const formatted = formatMinutesDuration(lateMinutes);

  if (lateMinutes <= 15) {
    return {
      severity: "minor",
      suggestion: `You are ${formatted} late (past 8:00 AM). Add a short reason in your note and try leaving 15 minutes earlier tomorrow.`,
    };
  }

  if (lateMinutes <= 60) {
    return {
      severity: "moderate",
      suggestion: `You are ${formatted} late. Please include a reason in your note and let your team lead know on Telegram.`,
    };
  }

  return {
    severity: "severe",
    suggestion: `You are ${formatted} late (over 1 hour past 8:00 AM). Please add an explanation note and confirm with HR or your manager about making up hours or half-day leave.`,
  };
}

export function getEarlyLeaveSuggestion(earlyLeaveMinutes: number): string | null {
  if (earlyLeaveMinutes <= 0) return null;
  const formatted = formatMinutesDuration(earlyLeaveMinutes);
  return `You checked out ${formatted} before 6:00 PM. Make sure your manager is informed if leaving early.`;
}

function getLocalClockParts(date: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(date);
  const getPart = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  const year = getPart("year");
  const month = getPart("month");
  const day = getPart("day");
  const weekday = (getPart("weekday") || "Mon") as WorkWeekday;
  const hour = Number(getPart("hour"));
  const minute = Number(getPart("minute"));

  const hour12 = hour % 12 || 12;
  const period = hour >= 12 ? "PM" : "AM";
  const paddedMinute = String(minute).padStart(2, "0");

  return {
    dateString: `${year}-${month}-${day}`,
    weekday,
    hour,
    minute,
    localTimeLabel: `${hour12}:${paddedMinute} ${period}`,
  };
}

export function evaluateAttendanceSchedule(
  now: Date = new Date(),
  timeZone: string = DEFAULT_ATTENDANCE_TIMEZONE
): ScheduleEvaluation {
  const { dateString, weekday, hour, minute, localTimeLabel } =
    getLocalClockParts(now, timeZone);

  const isWorkDay = (WORK_DAYS as readonly string[]).includes(weekday);
  const currentTotalMinutes = hour * 60 + minute;
  const earlyWindowMinutes = EARLY_CHECK_IN_HOUR * 60;
  const workStartMinutes = WORK_START_HOUR * 60 + WORK_START_MINUTE;
  const workEndMinutes = WORK_END_HOUR * 60 + WORK_END_MINUTE;

  const isBeforeCheckInWindow = currentTotalMinutes < earlyWindowMinutes;
  const isAfterWorkHours = currentTotalMinutes > workEndMinutes;
  const isWithinCheckInWindow =
    isWorkDay && !isBeforeCheckInWindow && !isAfterWorkHours;

  const lateMinutes =
    isWorkDay && currentTotalMinutes > workStartMinutes
      ? currentTotalMinutes - workStartMinutes
      : 0;

  const isLate = lateMinutes > 0;
  const { severity: lateSeverity, suggestion } = getLateSuggestion(lateMinutes);

  const earlyLeaveMinutes =
    isWorkDay && currentTotalMinutes < workEndMinutes
      ? workEndMinutes - currentTotalMinutes
      : 0;

  return {
    timeZone,
    dateString,
    weekday,
    localTimeLabel,
    hour,
    minute,
    isWorkDay,
    isBeforeCheckInWindow,
    isAfterWorkHours,
    isWithinCheckInWindow,
    isLate,
    lateMinutes,
    lateSeverity,
    suggestion,
    earlyLeaveMinutes,
    earlyLeaveSuggestion: getEarlyLeaveSuggestion(earlyLeaveMinutes),
  };
}
