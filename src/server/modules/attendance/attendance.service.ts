import "server-only";

import { and, desc, eq, type SQL } from "drizzle-orm";
import {
  evaluateAttendanceSchedule,
  getLateSuggestion,
  MIN_LATE_REASON_LENGTH,
} from "@/lib/attendance-schedule";
import { formatDistance, isWithinGeofence } from "@/lib/geo";
import { BaseService } from "@/server/base";
import { env } from "@/server/config/env";
import {
  attendanceRecords,
  users,
  type AttendanceRecordRow,
} from "@/server/db/schema";
import type { VerifiedTelegramUser } from "@/server/lib/telegram-auth";
import {
  locationService,
  type LocationService,
} from "@/server/modules/location/location.service";
import {
  userService,
  type UserService,
} from "@/server/modules/user/user.service";
import type {
  AttendanceQuery,
  AttendanceRecord,
  AttendanceScanResult,
  CheckInInput,
} from "./attendance.type";

type RecordOwnerIdentity = {
  telegramId: number;
  firstName: string;
  lastName: string | null;
  username: string | null;
};

export class AttendanceService extends BaseService {
  constructor(
    private readonly locations: LocationService = locationService,
    private readonly usersService: UserService = userService
  ) {
    super();
  }

  private formatDisplayName(owner: RecordOwnerIdentity): string {
    const fullName = [owner.firstName, owner.lastName]
      .filter(Boolean)
      .join(" ")
      .trim();
    if (fullName) return fullName;
    return owner.username ? `@${owner.username}` : "Telegram User";
  }

  private toAttendanceRecord(
    row: Omit<AttendanceRecordRow, "createdAt" | "checkInLocationId" | "checkOutLocationId">,
    owner: RecordOwnerIdentity,
    suggestionOverride?: string | null
  ): AttendanceRecord {
    return {
      id: row.id,
      userId: row.userId,
      telegramUserId: owner.telegramId,
      userName: this.formatDisplayName(owner),
      attendanceDate: row.attendanceDate,
      status: row.status,
      lateMinutes: row.lateMinutes,
      suggestion:
        suggestionOverride !== undefined
          ? suggestionOverride
          : getLateSuggestion(row.lateMinutes).suggestion,
      note: row.note,
      checkInLocationName: row.checkInLocationName,
      checkInLatitude: row.checkInLatitude,
      checkInLongitude: row.checkInLongitude,
      checkInDistanceMeters: row.checkInDistanceMeters,
      checkedInAt: row.checkedInAt.toISOString(),
      checkOutLocationName: row.checkOutLocationName,
      checkOutLatitude: row.checkOutLatitude,
      checkOutLongitude: row.checkOutLongitude,
      checkOutDistanceMeters: row.checkOutDistanceMeters,
      checkedOutAt: row.checkedOutAt ? row.checkedOutAt.toISOString() : null,
    };
  }

  async list(
    query: AttendanceQuery,
    telegramUserId?: number
  ): Promise<AttendanceRecord[]> {
    const conditions: SQL[] = [];

    if (query.date) {
      conditions.push(eq(attendanceRecords.attendanceDate, query.date));
    }
    if (query.scope === "mine" && telegramUserId !== undefined) {
      conditions.push(eq(users.telegramId, telegramUserId));
    }

    const rows = await this.db
      .select({
        id: attendanceRecords.id,
        userId: attendanceRecords.userId,
        telegramId: users.telegramId,
        firstName: users.firstName,
        lastName: users.lastName,
        username: users.username,
        attendanceDate: attendanceRecords.attendanceDate,
        status: attendanceRecords.status,
        lateMinutes: attendanceRecords.lateMinutes,
        note: attendanceRecords.note,
        checkInLocationName: attendanceRecords.checkInLocationName,
        checkInLatitude: attendanceRecords.checkInLatitude,
        checkInLongitude: attendanceRecords.checkInLongitude,
        checkInDistanceMeters: attendanceRecords.checkInDistanceMeters,
        checkedInAt: attendanceRecords.checkedInAt,
        checkOutLocationName: attendanceRecords.checkOutLocationName,
        checkOutLatitude: attendanceRecords.checkOutLatitude,
        checkOutLongitude: attendanceRecords.checkOutLongitude,
        checkOutDistanceMeters: attendanceRecords.checkOutDistanceMeters,
        checkedOutAt: attendanceRecords.checkedOutAt,
      })
      .from(attendanceRecords)
      .innerJoin(users, eq(attendanceRecords.userId, users.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(attendanceRecords.checkedInAt))
      .limit(query.limit);

    return rows.map((row) => this.toAttendanceRecord(row, row));
  }

  async recordAttendance(
    telegramUser: VerifiedTelegramUser,
    input: CheckInInput
  ): Promise<AttendanceScanResult> {
    const user = await this.usersService.syncFromTelegram(telegramUser);
    const activeLocation = await this.locations.getActiveByUserId(user.id);

    if (!activeLocation) {
      this.badRequest(
        "LOCATION_NOT_SET",
        "Please create your check-in location first."
      );
    }

    const geofence = isWithinGeofence(
      input.latitude,
      input.longitude,
      activeLocation.latitude,
      activeLocation.longitude,
      activeLocation.radiusMeters
    );

    if (!geofence.inside) {
      this.badRequest(
        "OUTSIDE_LOCATION_ZONE",
        `You are ${formatDistance(geofence.distanceMeters)} away from ${activeLocation.name}. Move within ${activeLocation.radiusMeters}m to check in or check out.`
      );
    }

    const now = new Date();
    const schedule = evaluateAttendanceSchedule(now, env.ATTENDANCE_TIMEZONE);

    const [existing] = await this.db
      .select()
      .from(attendanceRecords)
      .where(
        and(
          eq(attendanceRecords.userId, user.id),
          eq(attendanceRecords.attendanceDate, schedule.dateString)
        )
      )
      .limit(1);

    // Second tap today -> Check Out (saves exact check-out location snapshot).
    if (existing) {
      if (existing.checkedOutAt) {
        this.conflict(
          "ALREADY_COMPLETED",
          "You have already checked in and checked out for today."
        );
      }

      const trimmedNote = input.note?.trim() ?? "";
      const mergedNote =
        trimmedNote && existing.note
          ? `${existing.note} | Out: ${trimmedNote}`
          : trimmedNote || existing.note;

      const [updatedRow] = await this.db
        .update(attendanceRecords)
        .set({
          status: "checked_out",
          checkedOutAt: now,
          checkOutLocationId: activeLocation.id,
          checkOutLocationName: activeLocation.name,
          checkOutLatitude: input.latitude,
          checkOutLongitude: input.longitude,
          checkOutDistanceMeters: geofence.distanceMeters,
          note: mergedNote,
        })
        .where(eq(attendanceRecords.id, existing.id))
        .returning();

      const updated = this.ensurePersisted(
        updatedRow,
        "CHECK_OUT_FAILED",
        "Failed to record attendance check-out."
      );

      return {
        action: "check_out",
        record: this.toAttendanceRecord(updated, user),
        suggestion: schedule.earlyLeaveSuggestion,
      };
    }

    // First tap today -> enforce Mon-Sat 8:00 AM - 6:00 PM schedule (early arrival from 7:00 AM).
    if (env.ENFORCE_WORK_SCHEDULE) {
      if (!schedule.isWorkDay) {
        this.badRequest(
          "OUTSIDE_WORK_DAYS",
          "Check-in is only open Monday to Saturday (8:00 AM – 6:00 PM)."
        );
      }

      if (schedule.isBeforeCheckInWindow) {
        this.badRequest(
          "TOO_EARLY",
          "Check-in opens at 7:00 AM for the 8:00 AM – 6:00 PM workday."
        );
      }

      if (schedule.isAfterWorkHours) {
        this.badRequest(
          "OUTSIDE_WORK_HOURS",
          "Check-in closed at 6:00 PM. Work hours are Monday–Saturday, 8:00 AM – 6:00 PM."
        );
      }
    }

    const status = schedule.isLate ? "late" : "checked_in";
    const trimmedNote = input.note?.trim() ?? "";

    if (schedule.isLate && trimmedNote.length < MIN_LATE_REASON_LENGTH) {
      this.badRequest(
        "LATE_REASON_REQUIRED",
        `You are late (past 8:00 AM). Please provide a reason (at least ${MIN_LATE_REASON_LENGTH} characters) before checking in.`
      );
    }

    const [insertedRow] = await this.db
      .insert(attendanceRecords)
      .values({
        userId: user.id,
        attendanceDate: schedule.dateString,
        status,
        lateMinutes: schedule.lateMinutes,
        note: trimmedNote || null,
        checkInLocationId: activeLocation.id,
        checkInLocationName: activeLocation.name,
        checkInLatitude: input.latitude,
        checkInLongitude: input.longitude,
        checkInDistanceMeters: geofence.distanceMeters,
      })
      .returning();

    const inserted = this.ensurePersisted(
      insertedRow,
      "CHECK_IN_FAILED",
      "Failed to record attendance check-in."
    );

    return {
      action: "check_in",
      record: this.toAttendanceRecord(inserted, user, schedule.suggestion),
      suggestion: schedule.suggestion,
    };
  }
}

export const attendanceService = new AttendanceService();
