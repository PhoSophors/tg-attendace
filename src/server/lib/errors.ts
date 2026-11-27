import "server-only";

import type { NextResponse } from "next/server";
import type { ApiErrorResponse } from "@/types/api.type";
import { fail } from "./api-response";

export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, string[]>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, string[]>
  ) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function handleRouteError(
  error: unknown
): NextResponse<ApiErrorResponse> {
  if (error instanceof AppError) {
    return fail(error.code, error.message, error.status, error.details);
  }

  // PostgreSQL unique constraint violation (23505)
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "23505"
  ) {
    return fail(
      "CONFLICT",
      "A conflicting record already exists.",
      409
    );
  }

  if (
    error instanceof Error &&
    error.message.includes("DATABASE_URL is not configured")
  ) {
    return fail("DB_NOT_CONFIGURED", error.message, 503);
  }

  console.error("[API Error]", error);
  return fail("INTERNAL_ERROR", "An unexpected server error occurred.", 500);
}
