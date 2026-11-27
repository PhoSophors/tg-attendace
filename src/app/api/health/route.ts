import type { NextRequest } from "next/server";
import { pingDb } from "@/server/db";
import { ok } from "@/server/lib/api-response";
import { handleRouteError } from "@/server/lib/errors";

export async function GET(request: NextRequest) {
  const checkDb = request.nextUrl.searchParams.get("db") === "true";

  if (!checkDb) {
    return ok({ status: "ok" });
  }

  try {
    await pingDb();
    return ok({ status: "ok", database: "connected" });
  } catch (error) {
    return handleRouteError(error);
  }
}
