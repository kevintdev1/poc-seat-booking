import "server-only";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { EXPERIMENTAL_MOVIES } from "./cinema-experimental-catalog";
import { experimentalDatabasePath } from "./experimental-config";
import { SCENARIO } from "@/app/api/cinema/experimental-contracts";

export function transaction<T>(database: DatabaseSync, write: boolean, operation: () => T): T {
  database.exec(write ? "BEGIN IMMEDIATE" : "BEGIN");
  try {
    const result = operation();
    database.exec("COMMIT");
    return result;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}
function seed(database: DatabaseSync): void {
  database.exec(`CREATE TABLE IF NOT EXISTS experimental_movies (
    id TEXT PRIMARY KEY, position INTEGER NOT NULL UNIQUE, payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS experimental_functions (
      id TEXT PRIMARY KEY, movieId TEXT NOT NULL REFERENCES experimental_movies(id),
      scenario TEXT NOT NULL CHECK(scenario IN ('stuck','race','catalog')), payload TEXT NOT NULL,
      revision INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS experimental_seats (
      functionId TEXT NOT NULL REFERENCES experimental_functions(id), id TEXT NOT NULL,
      row TEXT NOT NULL, number INTEGER NOT NULL, kind TEXT NOT NULL, priceCents INTEGER NOT NULL,
      holdUser TEXT, holdFlow TEXT, PRIMARY KEY(functionId,id));
    CREATE TABLE IF NOT EXISTS experimental_validations (
      id TEXT PRIMARY KEY, payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS experimental_reservations (
      requestId TEXT PRIMARY KEY, id TEXT NOT NULL UNIQUE, normalized TEXT NOT NULL,
      validationId TEXT UNIQUE REFERENCES experimental_validations(id), payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS experimental_confirmations (
      reservationId TEXT NOT NULL REFERENCES experimental_reservations(id),
      functionId TEXT NOT NULL, seatId TEXT NOT NULL,
      FOREIGN KEY(functionId,seatId) REFERENCES experimental_seats(functionId,id),
      PRIMARY KEY(reservationId,functionId,seatId));`);
  if (Number(database.prepare("SELECT COUNT(*) AS count FROM experimental_movies").get()!.count) !== 0) return;
  if (EXPERIMENTAL_MOVIES.length !== 50 || new Set(EXPERIMENTAL_MOVIES.map((m) => m.id)).size !== 50) throw new Error("Catálogo experimental inválido");
  transaction(database, true, () => {
    // Otro proceso puede haber inicializado mientras esperábamos al escritor.
    if (Number(database.prepare("SELECT COUNT(*) AS count FROM experimental_movies").get()!.count) !== 0) return;
    const movieInsert = database.prepare("INSERT INTO experimental_movies VALUES (?, ?, ?)");
    const functionInsert = database.prepare("INSERT INTO experimental_functions (id,movieId,scenario,payload) VALUES (?,?,?,?)");
    const seatInsert = database.prepare("INSERT INTO experimental_seats (functionId,id,row,number,kind,priceCents) VALUES (?,?,?,?,?,?)");
    EXPERIMENTAL_MOVIES.forEach((movie, index) => {
      movieInsert.run(movie.id, index, JSON.stringify(movie));
      for (const scenario of Object.values(SCENARIO)) {
        const id = `experimental-${scenario}-${movie.id}`;
        const basePriceCents = index % 2 ? 1000 : 800;
        const show = { id, movieId: movie.id, scenario, date: index % 2 ? "2030-06-16" : "2030-06-15",
          time: index % 2 ? "20:00" : "17:30", roomName: `Sala demo ${index % 3 + 1}`,
          format: index % 2 ? "3D" : "2D", basePriceCents, currency: "USD" };
        functionInsert.run(id, movie.id, scenario, JSON.stringify(show));
        for (const row of ["A", "B", "C", "D", "E", "F"]) for (let number = 1; number <= 6; number++) {
          const premium = row === "E" || row === "F";
          seatInsert.run(id, `${id}-${row}${number}`, row, number, premium ? "premium" : "standard", basePriceCents + (premium ? 300 : 0));
        }
      }
    });
  });
}
export function withExperimentalDatabase<T>(operation: (database: DatabaseSync) => T): T {
  const path = experimentalDatabasePath();
  mkdirSync(dirname(path), { recursive: true });
  const database = new DatabaseSync(path);
  try {
    database.exec("PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
    seed(database);
    return operation(database);
  } finally { database.close(); }
}
