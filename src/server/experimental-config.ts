import "server-only";
import { resolve } from "node:path";

// Exclusiva del laboratorio; la variable histórica no participa en esta resolución.
export function experimentalDatabasePath(): string {
  const configured = process.env.CINEMASEAT_EXPERIMENTAL_DATABASE_PATH;
  if (configured !== undefined && configured.trim() === "") throw new Error("Configuración inválida");
  return resolve(/* turbopackIgnore: true */ configured ?? ".data/cinemaseat-experimental.sqlite");
}
