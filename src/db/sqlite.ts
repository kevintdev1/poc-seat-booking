import "server-only";

import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { getServerConfig, type ServerConfig } from "@/shared/config/env";

export function openDatabase(config: ServerConfig = getServerConfig()): DatabaseSync {
	if (config.databasePath !== ":memory:") {
		mkdirSync(dirname(config.databasePath), { recursive: true });
	}

	const db = new DatabaseSync(config.databasePath);
	if (config.databasePath !== ":memory:") {
		db.exec("PRAGMA journal_mode = WAL;");
		db.exec("PRAGMA synchronous = FULL;");
	}
	db.exec("PRAGMA foreign_keys = ON;");
	db.exec(`PRAGMA busy_timeout = ${config.sqliteBusyTimeoutMs};`);
	return db;
}

export function withDatabase<T>(
	operation: (db: DatabaseSync) => T,
	config: ServerConfig = getServerConfig(),
): T {
	const db = openDatabase(config);
	try {
		return operation(db);
	} finally {
		db.close();
	}
}

export function withImmediateTransaction<T>(db: DatabaseSync, operation: () => T): T {
	db.exec("BEGIN IMMEDIATE;");
	try {
		const result = operation();
		db.exec("COMMIT;");
		return result;
	} catch (error) {
		try {
			db.exec("ROLLBACK;");
		} catch {
			// Si la transacción ya fue revertida por SQLite, preservamos el error original.
		}
		throw error;
	}
}

export function checkDatabaseConnection(config: ServerConfig = getServerConfig()): void {
	withDatabase((db) => {
		db.prepare("SELECT 1 AS ok").get();
	}, config);
}
