import "server-only";

import { eq } from "drizzle-orm";
import { BaseService } from "@/server/base";
import { users, type UserRow } from "@/server/db/schema";
import type { VerifiedTelegramUser } from "@/server/lib/telegram-auth";
import type { UpsertUserInput, UserProfile } from "./user.type";

export class UserService extends BaseService {
  private mapRow(row: UserRow): UserProfile {
    return {
      id: row.id,
      telegramId: row.telegramId,
      firstName: row.firstName,
      lastName: row.lastName,
      username: row.username,
      photoUrl: row.photoUrl,
      role: row.role,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async getByTelegramId(telegramId: number): Promise<UserProfile | null> {
    const [row] = await this.db
      .select()
      .from(users)
      .where(eq(users.telegramId, telegramId))
      .limit(1);

    return row ? this.mapRow(row) : null;
  }

  async upsert(input: UpsertUserInput): Promise<UserProfile> {
    const [row] = await this.db
      .insert(users)
      .values({
        telegramId: input.telegramId,
        firstName: input.firstName,
        lastName: input.lastName ?? null,
        username: input.username ?? null,
        photoUrl: input.photoUrl ?? null,
      })
      .onConflictDoUpdate({
        target: users.telegramId,
        set: {
          firstName: input.firstName,
          lastName: input.lastName ?? null,
          username: input.username ?? null,
          photoUrl: input.photoUrl ?? null,
          updatedAt: new Date(),
        },
      })
      .returning();

    const saved = this.ensurePersisted(
      row,
      "USER_UPSERT_FAILED",
      "Failed to save user profile."
    );

    return this.mapRow(saved);
  }

  /**
   * Returns the existing user without issuing a DB write when profile fields
   * are unchanged, avoiding redundant upsert writes on every read request.
   */
  async syncFromTelegram(
    telegramUser: VerifiedTelegramUser
  ): Promise<UserProfile> {
    const existing = await this.getByTelegramId(telegramUser.id);
    const nextLastName = telegramUser.lastName ?? null;
    const nextUsername = telegramUser.username ?? null;
    const nextPhotoUrl = telegramUser.photoUrl ?? null;

    if (
      existing &&
      existing.firstName === telegramUser.firstName &&
      existing.lastName === nextLastName &&
      existing.username === nextUsername &&
      existing.photoUrl === nextPhotoUrl
    ) {
      return existing;
    }

    return this.upsert({
      telegramId: telegramUser.id,
      firstName: telegramUser.firstName,
      lastName: telegramUser.lastName,
      username: telegramUser.username,
      photoUrl: telegramUser.photoUrl,
    });
  }
}

export const userService = new UserService();
