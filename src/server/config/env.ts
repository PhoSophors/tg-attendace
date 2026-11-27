import "server-only";

import { z } from "zod";
import { DEFAULT_ATTENDANCE_TIMEZONE } from "@/lib/attendance-schedule";

const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DATABASE_URL: z.string().min(1).optional(),
  DATABASE_URL_UNPOOLED: z.string().min(1).optional(),
  NEON_BRANCH: z.string().min(1).optional(),
  NEON_BRANCH_ID: z.string().min(1).optional(),
  TELEGRAM_BOT_TOKEN: z.string().min(1).optional(),
  ATTENDANCE_TIMEZONE: z.string().min(1).default(DEFAULT_ATTENDANCE_TIMEZONE),
  ENFORCE_WORK_SCHEDULE: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),
  ALLOW_SELF_LOCATION_SETUP: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),
  ALLOW_DEV_AUTH: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export const env: ServerEnv = serverEnvSchema.parse({
  NODE_ENV: process.env.NODE_ENV,
  DATABASE_URL: process.env.DATABASE_URL?.trim() || undefined,
  DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED?.trim() || undefined,
  NEON_BRANCH: process.env.NEON_BRANCH?.trim() || undefined,
  NEON_BRANCH_ID: process.env.NEON_BRANCH_ID?.trim() || undefined,
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN?.trim() || undefined,
  ATTENDANCE_TIMEZONE: process.env.ATTENDANCE_TIMEZONE?.trim() || undefined,
  ENFORCE_WORK_SCHEDULE:
    process.env.ENFORCE_WORK_SCHEDULE?.trim() || undefined,
  ALLOW_SELF_LOCATION_SETUP:
    process.env.ALLOW_SELF_LOCATION_SETUP?.trim() || undefined,
  ALLOW_DEV_AUTH: process.env.ALLOW_DEV_AUTH?.trim() || undefined,
});
