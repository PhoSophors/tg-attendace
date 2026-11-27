import "server-only";

import { and, desc, eq } from "drizzle-orm";
import { BaseService } from "@/server/base";
import { env } from "@/server/config/env";
import { userLocations, type UserLocationRow } from "@/server/db/schema";
import type { VerifiedTelegramUser } from "@/server/lib/telegram-auth";
import {
  userService,
  type UserService,
} from "@/server/modules/user/user.service";
import type { UserProfile } from "@/server/modules/user/user.type";
import type {
  CreateLocationInput,
  LocationItem,
  UserLocationState,
} from "./location.type";

export class LocationService extends BaseService {
  constructor(private readonly usersService: UserService = userService) {
    super();
  }

  private mapRow(row: UserLocationRow): LocationItem {
    return {
      id: row.id,
      userId: row.userId,
      name: row.name,
      latitude: row.latitude,
      longitude: row.longitude,
      radiusMeters: row.radiusMeters,
      isActive: row.isActive,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private canManage(user: UserProfile): boolean {
    return env.ALLOW_SELF_LOCATION_SETUP || user.role === "admin";
  }

  private assertCanManage(user: UserProfile): void {
    if (!this.canManage(user)) {
      this.fail(
        403,
        "LOCATION_LOCKED",
        "Check-in locations are managed by your manager or teacher."
      );
    }
  }

  private async getStateForUser(user: UserProfile): Promise<UserLocationState> {
    const rows = await this.db
      .select()
      .from(userLocations)
      .where(eq(userLocations.userId, user.id))
      .orderBy(desc(userLocations.isActive), desc(userLocations.updatedAt))
      .limit(20);

    const locations = rows.map((row) => this.mapRow(row));
    const activeLocation = locations.find((item) => item.isActive) ?? null;

    return {
      activeLocation,
      locations,
      canManageOwnLocation: this.canManage(user),
    };
  }

  async getActiveByUserId(userId: string): Promise<LocationItem | null> {
    const [row] = await this.db
      .select()
      .from(userLocations)
      .where(
        and(
          eq(userLocations.userId, userId),
          eq(userLocations.isActive, true)
        )
      )
      .orderBy(desc(userLocations.updatedAt))
      .limit(1);

    return row ? this.mapRow(row) : null;
  }

  async getState(
    telegramUser: VerifiedTelegramUser
  ): Promise<UserLocationState> {
    const user = await this.usersService.syncFromTelegram(telegramUser);
    return this.getStateForUser(user);
  }

  async createAndActivate(
    telegramUser: VerifiedTelegramUser,
    input: CreateLocationInput
  ): Promise<UserLocationState> {
    const user = await this.usersService.syncFromTelegram(telegramUser);
    this.assertCanManage(user);

    const now = new Date();

    const createdRow = await this.db.transaction(async (tx) => {
      // Deactivate previous locations atomically without deleting history records.
      await tx
        .update(userLocations)
        .set({ isActive: false, updatedAt: now })
        .where(
          and(
            eq(userLocations.userId, user.id),
            eq(userLocations.isActive, true)
          )
        );

      const [inserted] = await tx
        .insert(userLocations)
        .values({
          userId: user.id,
          name: input.name,
          latitude: input.latitude,
          longitude: input.longitude,
          radiusMeters: input.radiusMeters,
          isActive: true,
          updatedAt: now,
        })
        .returning();

      return inserted;
    });

    this.ensurePersisted(
      createdRow,
      "LOCATION_CREATE_FAILED",
      "Failed to save check-in location."
    );

    return this.getStateForUser(user);
  }

  async activateExisting(
    telegramUser: VerifiedTelegramUser,
    locationId: string
  ): Promise<UserLocationState> {
    const user = await this.usersService.syncFromTelegram(telegramUser);
    this.assertCanManage(user);

    const [target] = await this.db
      .select({ id: userLocations.id })
      .from(userLocations)
      .where(
        and(
          eq(userLocations.id, locationId),
          eq(userLocations.userId, user.id)
        )
      )
      .limit(1);

    this.ensureFound(target, "Saved location not found.");

    const now = new Date();
    await this.db.transaction(async (tx) => {
      await tx
        .update(userLocations)
        .set({ isActive: false, updatedAt: now })
        .where(
          and(
            eq(userLocations.userId, user.id),
            eq(userLocations.isActive, true)
          )
        );

      await tx
        .update(userLocations)
        .set({ isActive: true, updatedAt: now })
        .where(eq(userLocations.id, locationId));
    });

    return this.getStateForUser(user);
  }

  async resetActive(
    telegramUser: VerifiedTelegramUser
  ): Promise<UserLocationState> {
    const user = await this.usersService.syncFromTelegram(telegramUser);
    this.assertCanManage(user);

    // Deactivate current location ONLY — never deletes attendance_records or past locations.
    await this.db
      .update(userLocations)
      .set({ isActive: false, updatedAt: new Date() })
      .where(
        and(
          eq(userLocations.userId, user.id),
          eq(userLocations.isActive, true)
        )
      );

    return this.getStateForUser(user);
  }
}

export const locationService = new LocationService();
