import "server-only";

import type { ZodError } from "zod";
import { AppError } from "@/server/lib/errors";
import { formatZodError } from "@/server/lib/validation";
import type { ApiResponse } from "@/types/api.type";

export type ActionAuthInput = {
  initData?: string;
};

export function actionOk<T>(data: T, message?: string): ApiResponse<T> {
  return message ? { success: true, data, message } : { success: true, data };
}

export function actionValidationError<T>(
  error: ZodError,
  message: string
): ApiResponse<T> {
  return {
    success: false,
    error: {
      code: "VALIDATION_ERROR",
      message,
      details: formatZodError(error),
    },
  };
}

export function handleActionError<T>(
  scope: string,
  error: unknown,
  fallbackMessage: string
): ApiResponse<T> {
  if (error instanceof AppError) {
    return {
      success: false,
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      },
    };
  }

  console.error(`[${scope} Error]`, error);
  return {
    success: false,
    error: {
      code: "INTERNAL_ERROR",
      message: fallbackMessage,
    },
  };
}
