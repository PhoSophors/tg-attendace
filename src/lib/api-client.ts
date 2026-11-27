import type { ApiErrorResponse, ApiResponse } from "@/types/api.type";

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, string[]>;

  constructor(status: number, error: ApiErrorResponse["error"]) {
    super(error.message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = error.code;
    this.details = error.details;
  }
}

type RequestOptions = Omit<RequestInit, "method" | "body"> & {
  initData?: string;
};

function resolveTelegramInitData(explicit?: string): string | undefined {
  if (explicit) return explicit;
  if (typeof window === "undefined") return undefined;
  const raw = window.Telegram?.WebApp?.initData;
  return raw ? raw : undefined;
}

async function request<T>(
  url: string,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  body?: unknown,
  options?: RequestOptions
): Promise<T> {
  const { initData, headers, ...rest } = options ?? {};

  const mergedHeaders = new Headers(headers);
  if (body !== undefined && !mergedHeaders.has("Content-Type")) {
    mergedHeaders.set("Content-Type", "application/json");
  }

  const resolvedInitData = resolveTelegramInitData(initData);
  if (resolvedInitData) {
    mergedHeaders.set("Authorization", `tma ${resolvedInitData}`);
  }

  const response = await fetch(url, {
    ...rest,
    method,
    headers: mergedHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const payload = (await response.json()) as ApiResponse<T>;

  if (!response.ok || !payload.success) {
    const errorPayload = !payload.success
      ? payload.error
      : { code: "HTTP_ERROR", message: response.statusText || "Request failed" };
    throw new ApiClientError(response.status, errorPayload);
  }

  return payload.data;
}

export const apiClient = {
  get: <T>(url: string, options?: RequestOptions) =>
    request<T>(url, "GET", undefined, options),
  post: <T, TBody = unknown>(
    url: string,
    body?: TBody,
    options?: RequestOptions
  ) => request<T>(url, "POST", body, options),
  put: <T, TBody = unknown>(
    url: string,
    body?: TBody,
    options?: RequestOptions
  ) => request<T>(url, "PUT", body, options),
  patch: <T, TBody = unknown>(
    url: string,
    body?: TBody,
    options?: RequestOptions
  ) => request<T>(url, "PATCH", body, options),
  delete: <T>(url: string, options?: RequestOptions) =>
    request<T>(url, "DELETE", undefined, options),
};
