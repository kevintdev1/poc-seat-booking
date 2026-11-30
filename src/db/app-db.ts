import "server-only";

import type { DatabaseSync } from "node:sqlite";
import { ensureDatabaseSchema } from "@/db/schema";
import { withDatabase } from "@/db/sqlite";
import { getServerConfig, type ServerConfig } from "@/shared/config/env";

export function withAppDatabase<T>(
	operation: (db: DatabaseSync, config: ServerConfig) => T,
	config: ServerConfig = getServerConfig(),
): T {
	return withDatabase((db) => {
		const hasMoviesTable = db
			.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'movies' LIMIT 1")
			.get();
		if (!hasMoviesTable) {
			ensureDatabaseSchema(db);
		}
		return operation(db, config);
	}, config);
}
