import "server-only";

import { getDb, type AppDatabase } from "@/server/db";
import { AppError } from "@/server/lib/errors";

export abstract class BaseService {
  protected get db(): AppDatabase {
    return getDb();
  }

  protected fail(
    status: number,
    code: string,
    message: string,
    details?: Record<string, string[]>
  ): never {
    throw new AppError(status, code, message, details);
  }

  protected badRequest(
    code: string,
    message: string,
    details?: Record<string, string[]>
  ): never {
    throw new AppError(400, code, message, details);
  }

  protected unauthorized(
    message = "Unauthorized request.",
    code = "UNAUTHORIZED"
  ): never {
    throw new AppError(401, code, message);
  }

  protected notFound(
    message = "Resource not found.",
    code = "NOT_FOUND"
  ): never {
    throw new AppError(404, code, message);
  }

  protected conflict(code: string, message: string): never {
    throw new AppError(409, code, message);
  }

  protected ensureFound<T>(
    value: T | null | undefined,
    message: string,
    code = "NOT_FOUND"
  ): T {
    if (value === null || value === undefined) {
      throw new AppError(404, code, message);
    }
    return value;
  }

  protected ensurePersisted<T>(
    value: T | null | undefined,
    code: string,
    message: string
  ): T {
    if (value === null || value === undefined) {
      throw new AppError(500, code, message);
    }
    return value;
  }
}
