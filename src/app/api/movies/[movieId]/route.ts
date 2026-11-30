import { withAppDatabase } from "@/db/app-db";
import { SqliteCatalogRepository } from "@/features/catalog/repositories/sqlite-catalog.repository";
import { CatalogService } from "@/features/catalog/services/catalog.service";
import { errorResponse, jsonResponse } from "@/shared/http/api-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ movieId: string }> }) {
	try {
		const { movieId } = await context.params;
		const movie = withAppDatabase((db) => {
			const service = new CatalogService(new SqliteCatalogRepository(db));
			return service.getMovieById(movieId);
		});

		return jsonResponse({ movie }, { status: 200 });
	} catch (error) {
		return errorResponse(error);
	}
}
