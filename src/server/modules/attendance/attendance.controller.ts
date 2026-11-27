import "server-only";

import type { NextRequest } from "next/server";
import { BaseController } from "@/server/base";
import {
  attendanceService,
  type AttendanceService,
} from "./attendance.service";
import {
  attendanceQuerySchema,
  checkInInputSchema,
} from "./attendance.type";

export class AttendanceController extends BaseController {
  constructor(private readonly service: AttendanceService = attendanceService) {
    super();
  }

  getAll = (request: NextRequest) =>
    this.execute(async () => {
      const query = this.parseQuery(request, attendanceQuerySchema);
      const telegramUser =
        query.scope === "mine" ? this.requireTelegramUser(request) : undefined;

      const records = await this.service.list(query, telegramUser?.id);
      return this.ok(records);
    });

  checkIn = (request: NextRequest) =>
    this.execute(async () => {
      const telegramUser = this.requireTelegramUser(request);
      const input = await this.parseBody(request, checkInInputSchema);
      const result = await this.service.recordAttendance(telegramUser, input);

      if (result.action === "check_out") {
        return this.ok(result, "Checked out successfully");
      }

      return this.created(
        result,
        result.record.status === "late"
          ? "Checked in (Late)"
          : "Checked in on time"
      );
    });
}

export const attendanceController = new AttendanceController();
