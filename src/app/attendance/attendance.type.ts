import type {
  AttendanceQuery,
  AttendanceRecord,
  AttendanceScanAction,
  AttendanceScanResult,
  AttendanceStatus,
  CheckInInput,
} from "@/server/modules/attendance/attendance.type";

export type {
  AttendanceQuery,
  AttendanceRecord,
  AttendanceScanAction,
  AttendanceScanResult,
  AttendanceStatus,
  CheckInInput,
};

export const attendanceKeys = {
  all: ["attendance"] as const,
  list: (filters?: Partial<AttendanceQuery>) =>
    [...attendanceKeys.all, "list", filters ?? {}] as const,
};
