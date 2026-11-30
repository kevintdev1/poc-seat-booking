import { checkDatabaseConnection } from "@/db/sqlite";
import { jsonResponse } from "@/shared/http/api-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
	try {
		checkDatabaseConnection();
		return jsonResponse({ status: "ok", database: "sqlite" }, { status: 200, noStore: true });
	} catch {
		return jsonResponse(
			{ status: "error", database: "unavailable" },
			{ status: 503, noStore: true },
		);
	}
}
