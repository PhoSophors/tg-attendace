import "server-only";

import type { NextRequest, NextResponse } from "next/server";
import type { z } from "zod";
import { created, fail, ok } from "@/server/lib/api-response";
import { AppError, handleRouteError } from "@/server/lib/errors";
import {
  verifyTelegramRequest,
  type VerifiedTelegramUser,
} from "@/server/lib/telegram-auth";
import { formatZodError } from "@/server/lib/validation";
import type { ApiErrorResponse, ApiSuccessResponse } from "@/types/api.type";

type ParseBodyOptions = {
  allowEmpty?: boolean;
};

export abstract class BaseController {
  protected ok<T>(
    data: T,
    message?: string,
    status = 200
  ): NextResponse<ApiSuccessResponse<T>> {
    return ok(data, message, status);
  }

  protected created<T>(
    data: T,
    message?: string
  ): NextResponse<ApiSuccessResponse<T>> {
    return created(data, message);
  }

  protected fail(
    code: string,
    message: string,
    status = 400,
    details?: Record<string, string[]>
  ): NextResponse<ApiErrorResponse> {
    return fail(code, message, status, details);
  }

  protected handleError(error: unknown): NextResponse<ApiErrorResponse> {
    return handleRouteError(error);
  }

  protected async execute(
    action: () => Promise<NextResponse>
  ): Promise<NextResponse> {
    try {
      return await action();
    } catch (error) {
      return this.handleError(error);
    }
  }

  protected requireTelegramUser(request: NextRequest): VerifiedTelegramUser {
    return verifyTelegramRequest(request);
  }

  protected parseQuery<TSchema extends z.ZodType>(
    request: NextRequest,
    schema: TSchema
  ): z.infer<TSchema> {
    const rawQuery: Record<string, string> = {};
    request.nextUrl.searchParams.forEach((value, key) => {
      if (value !== "") {
        rawQuery[key] = value;
      }
    });

    const parsed = schema.safeParse(rawQuery);
    if (!parsed.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Invalid query parameters",
        formatZodError(parsed.error)
      );
    }

    return parsed.data;
  }

  protected async parseBody<TSchema extends z.ZodType>(
    request: NextRequest,
    schema: TSchema,
    options?: ParseBodyOptions
  ): Promise<z.infer<TSchema>> {
    const rawText = await request.text();
    let rawBody: unknown = {};

    if (rawText.trim().length === 0) {
      if (!options?.allowEmpty) {
        throw new AppError(
          400,
          "INVALID_JSON",
          "Request body must be valid JSON"
        );
      }
    } else {
      try {
        rawBody = JSON.parse(rawText);
      } catch {
        throw new AppError(
          400,
          "INVALID_JSON",
          "Request body must be valid JSON"
        );
      }
    }

    const parsed = schema.safeParse(rawBody);
    if (!parsed.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Invalid request payload",
        formatZodError(parsed.error)
      );
    }

    return parsed.data;
  }
}
