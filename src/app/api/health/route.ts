import { checkDatabaseConnection } from "@/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  const headers = { "Cache-Control": "no-store" };

  try {
    checkDatabaseConnection();
    return Response.json(
      { status: "ok", database: "sqlite" },
      { status: 200, headers },
    );
  } catch {
    return Response.json(
      { status: "error", database: "unavailable" },
      { status: 503, headers },
    );
  }
}
