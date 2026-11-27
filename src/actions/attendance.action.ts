"use server";

import {
  actionOk,
  actionValidationError,
  handleActionError,
  type ActionAuthInput,
} from "@/server/lib/action-helpers";
import { verifyTelegramRawInitData } from "@/server/lib/telegram-auth";
import { attendanceService } from "@/server/modules/attendance/attendance.service";
import {
  attendanceQuerySchema,
  type AttendanceQuery,
  type AttendanceRecord,
} from "@/server/modules/attendance/attendance.type";
import type { ApiResponse } from "@/types/api.type";

export type GetAttendanceActionInput = Partial<AttendanceQuery> &
  ActionAuthInput;

export async function getAttendanceAction(
  input: GetAttendanceActionInput = {}
): Promise<ApiResponse<AttendanceRecord[]>> {
  try {
    const parsed = attendanceQuerySchema.safeParse({
      date: input.date || undefined,
      scope: input.scope || undefined,
      limit: input.limit,
    });

    if (!parsed.success) {
      return actionValidationError(parsed.error, "Invalid query parameters");
    }

    const telegramUser =
      parsed.data.scope === "mine"
        ? verifyTelegramRawInitData(input.initData)
        : undefined;

    const records = await attendanceService.list(parsed.data, telegramUser?.id);
    return actionOk(records);
  } catch (error) {
    return handleActionError(
      "getAttendanceAction",
      error,
      "Failed to load attendance records."
    );
  }
}
