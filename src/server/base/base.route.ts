import "server-only";

import type { NextRequest, NextResponse } from "next/server";
import { fail } from "@/server/lib/api-response";
import { handleRouteError } from "@/server/lib/errors";
import type { BaseController } from "./base.controller";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type RouteHandler<TContext = unknown> = (
  request: NextRequest,
  context?: TContext
) => Promise<NextResponse> | NextResponse;

export type RouteMiddleware<TContext = unknown> = (
  request: NextRequest,
  context?: TContext
) => Promise<NextResponse | void> | NextResponse | void;

export abstract class BaseRoute<
  TController extends BaseController = BaseController,
> {
  protected readonly controller: TController;
  private readonly handlers = new Map<HttpMethod, RouteHandler>();
  private readonly middlewares: RouteMiddleware[] = [];
  private initialized = false;

  constructor(controller: TController) {
    this.controller = controller;
  }

  /** Subclasses register HTTP method handlers against `this.controller`. */
  protected abstract registerRoutes(): void;

  private ensureInitialized(): void {
    if (!this.initialized) {
      this.initialized = true;
      this.registerRoutes();
    }
  }

  protected use(middleware: RouteMiddleware): this {
    this.middlewares.push(middleware);
    return this;
  }

  protected get(handler: RouteHandler): this {
    this.handlers.set("GET", handler);
    return this;
  }

  protected post(handler: RouteHandler): this {
    this.handlers.set("POST", handler);
    return this;
  }

  protected put(handler: RouteHandler): this {
    this.handlers.set("PUT", handler);
    return this;
  }

  protected patch(handler: RouteHandler): this {
    this.handlers.set("PATCH", handler);
    return this;
  }

  protected delete(handler: RouteHandler): this {
    this.handlers.set("DELETE", handler);
    return this;
  }

  async dispatch(
    method: HttpMethod,
    request: NextRequest,
    context?: unknown
  ): Promise<NextResponse> {
    this.ensureInitialized();

    try {
      for (const middleware of this.middlewares) {
        const shortCircuit = await middleware(request, context);
        if (shortCircuit) return shortCircuit;
      }

      const handler = this.handlers.get(method);
      if (!handler) {
        return fail(
          "METHOD_NOT_ALLOWED",
          `Method ${method} is not allowed.`,
          405
        );
      }

      return await handler(request, context);
    } catch (error) {
      return handleRouteError(error);
    }
  }

  bind(method: HttpMethod): RouteHandler {
    return (request, context) => this.dispatch(method, request, context);
  }
}
