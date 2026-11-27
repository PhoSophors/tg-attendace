import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { env } from "@/server/config/env";
import { AppError } from "./errors";

const MAX_INIT_DATA_AGE_SECONDS = 60 * 60 * 24; // 24 hours

const telegramUserPayloadSchema = z.object({
  id: z.number().int().positive(),
  first_name: z.string().min(1),
  last_name: z.string().optional(),
  username: z.string().optional(),
  photo_url: z.string().optional(),
});

export type VerifiedTelegramUser = {
  id: number;
  firstName: string;
  lastName?: string;
  username?: string;
  photoUrl?: string;
};

const DEV_MOCK_USER: VerifiedTelegramUser = {
  id: 100001,
  firstName: "Dev",
  lastName: "Tester",
  username: "dev_tester",
};

export function extractTelegramInitData(request: Request): string | null {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("tma ")) {
    return null;
  }

  return authHeader.slice(4).trim() || null;
}

/**
 * Cryptographically verifies Telegram Mini App `initData` using HMAC-SHA256
 * per Telegram's official WebApp specification.
 */
export function verifyTelegramInitData(
  rawInitData: string,
  botToken: string
): VerifiedTelegramUser {
  const params = new URLSearchParams(rawInitData);
  const providedHash = params.get("hash");

  if (!providedHash || !/^[0-9a-f]{64}$/i.test(providedHash)) {
    throw new AppError(401, "UNAUTHORIZED", "Missing or malformed Telegram hash.");
  }

  const authDateRaw = params.get("auth_date");
  const authDate = authDateRaw ? Number(authDateRaw) : NaN;
  if (!Number.isFinite(authDate)) {
    throw new AppError(401, "UNAUTHORIZED", "Missing Telegram auth_date.");
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (nowSeconds - authDate > MAX_INIT_DATA_AGE_SECONDS) {
    throw new AppError(
      401,
      "INIT_DATA_EXPIRED",
      "Telegram session expired. Please reopen the Mini App."
    );
  }

  // Build data_check_string: alphabetically sorted key=value lines excluding hash.
  params.delete("hash");
  const dataCheckString = Array.from(params.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  const secretKey = createHmac("sha256", "WebAppData")
    .update(botToken)
    .digest();

  const expectedHash = createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  const providedBuf = Buffer.from(providedHash, "hex");
  const expectedBuf = Buffer.from(expectedHash, "hex");

  if (
    providedBuf.length !== expectedBuf.length ||
    !timingSafeEqual(providedBuf, expectedBuf)
  ) {
    throw new AppError(
      401,
      "INVALID_SIGNATURE",
      "Invalid Telegram initData signature."
    );
  }

  const rawUser = params.get("user");
  if (!rawUser) {
    throw new AppError(401, "UNAUTHORIZED", "Telegram user payload is missing.");
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawUser);
  } catch {
    throw new AppError(401, "UNAUTHORIZED", "Malformed Telegram user payload.");
  }

  const parsedUser = telegramUserPayloadSchema.safeParse(parsedJson);
  if (!parsedUser.success) {
    throw new AppError(401, "UNAUTHORIZED", "Invalid Telegram user data.");
  }

  return {
    id: parsedUser.data.id,
    firstName: parsedUser.data.first_name,
    lastName: parsedUser.data.last_name,
    username: parsedUser.data.username,
    photoUrl: parsedUser.data.photo_url,
  };
}

/**
 * Resolves the verified Telegram user from a raw `initData` string (for Server Actions
 * or Route Handlers). In development, if `ALLOW_DEV_AUTH=true` and no `initData` is
 * provided, falls back to a deterministic local dev user for browser testing.
 */
export function verifyTelegramRawInitData(
  rawInitData: string | null | undefined
): VerifiedTelegramUser {
  const trimmed = rawInitData?.trim() || null;

  if (!trimmed) {
    if (env.NODE_ENV !== "production" && env.ALLOW_DEV_AUTH) {
      return DEV_MOCK_USER;
    }
    throw new AppError(
      401,
      "UNAUTHORIZED",
      "Open this app inside Telegram to verify your identity."
    );
  }

  if (!env.TELEGRAM_BOT_TOKEN) {
    throw new AppError(
      503,
      "BOT_TOKEN_MISSING",
      "TELEGRAM_BOT_TOKEN is not configured on the server."
    );
  }

  return verifyTelegramInitData(trimmed, env.TELEGRAM_BOT_TOKEN);
}

/**
 * Resolves the verified Telegram user for an incoming API request.
 */
export function verifyTelegramRequest(request: Request): VerifiedTelegramUser {
  return verifyTelegramRawInitData(extractTelegramInitData(request));
}
