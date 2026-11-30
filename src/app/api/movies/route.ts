import { withAppDatabase } from "@/db/app-db";
import { SqliteCatalogRepository } from "@/features/catalog/repositories/sqlite-catalog.repository";
import { CatalogService } from "@/features/catalog/services/catalog.service";
import { errorResponse, jsonResponse } from "@/shared/http/api-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
	try {
		const url = new URL(request.url);
		const data = withAppDatabase((db, config) => {
			const service = new CatalogService(new SqliteCatalogRepository(db), {
				defaultPageSize: config.defaultPageSize,
				maxPageSize: config.maxPageSize,
			});
			return service.listMovies({
				page: url.searchParams.get("page") ?? undefined,
				pageSize: url.searchParams.get("pageSize") ?? undefined,
				q: url.searchParams.get("q"),
				genre: url.searchParams.get("genre"),
				format: url.searchParams.get("format"),
			});
		});

		return jsonResponse(data, { status: 200 });
	} catch (error) {
		return errorResponse(error);
	}
}
