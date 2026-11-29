import "server-only";

import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

// La configuración se resuelve al invocar la comprobación, nunca al importar.
export function checkDatabaseConnection(): void {
  const configuredPath = process.env.CINEMASEAT_DATABASE_PATH;
  if (configuredPath !== undefined && configuredPath.trim() === "") {
    throw new Error("CINEMASEAT_DATABASE_PATH no puede estar vacío.");
  }

  // La base es un archivo runtime, no un recurso que Turbopack deba empaquetar.
  const databasePath = resolve(/* turbopackIgnore: true */ configuredPath ?? ".data/cinemaseat.sqlite");
  mkdirSync(dirname(databasePath), { recursive: true });

  const database = new DatabaseSync(databasePath);
  try {
    database.prepare("SELECT 1").get();
  } finally {
    database.close();
  }
}
