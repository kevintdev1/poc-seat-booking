import "server-only";

import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { seedCinema } from "./cinema-seed";

export function withCinemaDatabase<T>(operation: (database: DatabaseSync) => T): T {
  const configuredPath = process.env.CINEMASEAT_DATABASE_PATH;
  if (configuredPath !== undefined && configuredPath.trim() === "") {
    throw new Error("Configuración de base inválida");
  }
  const path = resolve(/* turbopackIgnore: true */ configuredPath ?? ".data/cinemaseat.sqlite");
  mkdirSync(dirname(path), { recursive: true });
  const database = new DatabaseSync(path);
  try {
    database.exec("PRAGMA foreign_keys = ON");
    seedCinema(database);
    return operation(database);
  } finally {
    database.close();
  }
}

// La transacción no atraviesa awaits ni mantiene conexiones entre peticiones/ticks.
export function cinemaTransaction<T>(database: DatabaseSync, write: boolean, operation: () => T): T {
  database.exec(write ? "BEGIN IMMEDIATE" : "BEGIN");
  try {
    const value = operation();
    database.exec("COMMIT");
    return value;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}
