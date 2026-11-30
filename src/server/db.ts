import "server-only";

import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { experimentalDatabasePath } from "./experimental-config";
import { DatabaseSync } from "node:sqlite";

// La configuración se resuelve al invocar la comprobación, nunca al importar.
export function checkDatabaseConnection(): void {
  const databasePath = experimentalDatabasePath();
  mkdirSync(dirname(databasePath), { recursive: true });

  const database = new DatabaseSync(databasePath);
  try {
    database.prepare("SELECT 1").get();
  } finally {
    database.close();
  }
}
