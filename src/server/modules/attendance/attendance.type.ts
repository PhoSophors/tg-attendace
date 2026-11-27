import { z } from "zod";

export const attendanceStatusSchema = z.enum([
  "checked_in",
  "checked_out",
  "late",
  "absent",
]);

export const checkInInputSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  note: z.string().trim().max(255).optional(),
});

export const attendanceQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
    .optional(),
  scope: z.enum(["mine", "all"]).default("mine"),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export type AttendanceStatus = z.infer<typeof attendanceStatusSchema>;
export type CheckInInput = z.infer<typeof checkInInputSchema>;
export type AttendanceQuery = z.infer<typeof attendanceQuerySchema>;
export type AttendanceScanAction = "check_in" | "check_out";

export type AttendanceRecord = {
  id: string;
  userId: string;
  telegramUserId: number;
  userName: string;
  attendanceDate: string;
  status: AttendanceStatus;
  lateMinutes: number;
  suggestion: string | null;
  note: string | null;
  checkInLocationName: string | null;
  checkInLatitude: number | null;
  checkInLongitude: number | null;
  checkInDistanceMeters: number | null;
  checkedInAt: string;
  checkOutLocationName: string | null;
  checkOutLatitude: number | null;
  checkOutLongitude: number | null;
  checkOutDistanceMeters: number | null;
  checkedOutAt: string | null;
};

export type AttendanceScanResult = {
  action: AttendanceScanAction;
  record: AttendanceRecord;
  suggestion: string | null;
};
