import "server-only";

import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

import { ensureDemoData } from "./schema";

// La configuración se resuelve al invocar, nunca al importar.
function resolveDatabasePath(): string {
  const configuredPath = process.env.CINEMASEAT_DATABASE_PATH;
  if (configuredPath !== undefined && configuredPath.trim() === "") {
    throw new Error("CINEMASEAT_DATABASE_PATH no puede estar vacío.");
  }

  // La base es un archivo runtime, no un recurso que Turbopack deba empaquetar.
  const databasePath = resolve(/* turbopackIgnore: true */ configuredPath ?? ".data/cinemaseat.sqlite");
  mkdirSync(dirname(databasePath), { recursive: true });
  return databasePath;
}

export function checkDatabaseConnection(): void {
  const database = new DatabaseSync(resolveDatabasePath());
  try {
    database.prepare("SELECT 1").get();
  } finally {
    database.close();
  }
}

// Abre bajo demanda, garantiza esquema y datos de demostración, y cierra siempre.
export function withDatabase<T>(work: (database: DatabaseSync) => T): T {
  const database = new DatabaseSync(resolveDatabasePath());
  try {
    database.exec("PRAGMA foreign_keys = ON");
    ensureDemoData(database);
    return work(database);
  } finally {
    database.close();
  }
}
