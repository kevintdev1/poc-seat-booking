import "server-only";

import type { DatabaseSync } from "node:sqlite";
import type { Movie } from "@/app/api/cinema/contracts";
import { REAL_MOVIES } from "./cinema-real-catalog";

const movies: Movie[] = [
  { id: "orbita-de-papel", title: "Órbita de papel", synopsis: "Una cartógrafa construye una nave de papel para encontrar una luna perdida.", genre: "Aventura", durationMinutes: 108, classification: "Todo público" },
  { id: "el-faro-azul", title: "El faro azul", synopsis: "Dos hermanas descubren que un faro abandonado guarda las canciones del mar.", genre: "Fantasía", durationMinutes: 96, classification: "Mayores de 7 años" },
  { id: "ultimo-tranvia", title: "El último tranvía", synopsis: "Un conductor y una inventora recorren una ciudad que cambia al anochecer.", genre: "Misterio", durationMinutes: 114, classification: "Mayores de 12 años" },
];

export function seedCinema(database: DatabaseSync): void {
  // Un marcador persistido evita reseed, fechas móviles y cambios de IDs al reiniciar.
  const exists = database.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'cinema_seed'").get();
  if (exists
    && database.prepare("SELECT version FROM cinema_seed WHERE version = ?").get(1)
    && database.prepare("SELECT version FROM cinema_seed WHERE version = ?").get(2)) return;
  database.exec("BEGIN IMMEDIATE");
  try {
    database.exec(`
      CREATE TABLE IF NOT EXISTS cinema_seed (version INTEGER PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS cinema_movies (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS cinema_functions (
        id TEXT PRIMARY KEY, movieId TEXT NOT NULL REFERENCES cinema_movies(id),
        date TEXT NOT NULL, time TEXT NOT NULL, roomName TEXT NOT NULL,
        format TEXT NOT NULL, basePriceCents INTEGER NOT NULL CHECK(basePriceCents >= 0),
        revision INTEGER NOT NULL DEFAULT 0 CHECK(revision >= 0)
      );
      CREATE TABLE IF NOT EXISTS cinema_reservations (
        requestId TEXT PRIMARY KEY, id TEXT NOT NULL UNIQUE,
        normalized TEXT NOT NULL, payload TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS cinema_seats (
        functionId TEXT NOT NULL REFERENCES cinema_functions(id), id TEXT NOT NULL,
        row TEXT NOT NULL, number INTEGER NOT NULL, kind TEXT NOT NULL,
        priceCents INTEGER NOT NULL CHECK(priceCents >= 0),
        reservationId TEXT REFERENCES cinema_reservations(id),
        PRIMARY KEY(functionId, id), UNIQUE(functionId, row, number)
      );
    `);
    // Revisión dentro de la transacción: otro proceso pudo inicializar primero.
    if (!database.prepare("SELECT version FROM cinema_seed WHERE version = ?").get(1)) {
      const insertMovie = database.prepare("INSERT INTO cinema_movies (id, payload) VALUES (?, ?)");
      const insertFunction = database.prepare("INSERT INTO cinema_functions (id, movieId, date, time, roomName, format, basePriceCents) VALUES (?, ?, ?, ?, ?, ?, ?)");
      const insertSeat = database.prepare("INSERT INTO cinema_seats (functionId, id, row, number, kind, priceCents) VALUES (?, ?, ?, ?, ?, ?)");
      for (const movie of movies) insertMovie.run(movie.id, JSON.stringify(movie));
      // Fechas ficticias estables de demo: 15 y 16 de junio de 2030, sin caducidad.
      for (const date of ["2030-06-15", "2030-06-16"]) {
        for (const [index, movie] of movies.entries()) {
          for (const [slot, format] of ["2D", "3D"].entries()) {
            const id = `${movie.id}-${date}-${format}`;
            const base = format === "2D" ? 800 : 1000;
            insertFunction.run(id, movie.id, date, `${14 + index * 2 + slot}:00`, "Sala Aurora", format, base);
            for (const row of ["A", "B", "C", "D", "E", "F"]) {
              for (let number = 1; number <= 6; number += 1) {
                const kind = row === "E" || row === "F" ? "premium" : "standard";
                insertSeat.run(id, `${id}-${row}${number}`, row, number, kind, base + (kind === "premium" ? 300 : 0));
              }
            }
          }
        }
      }
      database.prepare("INSERT INTO cinema_seed (version) VALUES (?)").run(1);
    }
    // Carga aditiva v2: el marcador y todos los registros nuevos se confirman juntos.
    // La comprobación bajo BEGIN IMMEDIATE también protege entre procesos.
    if (!database.prepare("SELECT version FROM cinema_seed WHERE version = ?").get(2)) {
      const insertMovie = database.prepare("INSERT INTO cinema_movies (id, payload) VALUES (?, ?)");
      const insertFunction = database.prepare("INSERT INTO cinema_functions (id, movieId, date, time, roomName, format, basePriceCents) VALUES (?, ?, ?, ?, ?, ?, ?)");
      const insertSeat = database.prepare("INSERT INTO cinema_seats (functionId, id, row, number, kind, priceCents) VALUES (?, ?, ?, ?, ?, ?)");
      for (const movie of REAL_MOVIES) {
        insertMovie.run(movie.id, JSON.stringify(movie));
        for (const date of ["2030-06-15", "2030-06-16"]) {
          for (const format of ["2D", "3D"]) {
            const id = `${movie.id}-${date}-${format}`;
            const base = format === "2D" ? 800 : 1000;
            // Horarios de demostración explícitos: no ampliar la fórmula histórica v1.
            const time = format === "2D" ? "16:00" : "19:00";
            insertFunction.run(id, movie.id, date, time, "Sala Aurora", format, base);
            for (const row of ["A", "B", "C", "D", "E", "F"]) {
              for (let number = 1; number <= 6; number += 1) {
                const kind = row === "E" || row === "F" ? "premium" : "standard";
                insertSeat.run(id, `${id}-${row}${number}`, row, number, kind, base + (kind === "premium" ? 300 : 0));
              }
            }
          }
        }
      }
      database.prepare("INSERT INTO cinema_seed (version) VALUES (?)").run(2);
    }
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}
