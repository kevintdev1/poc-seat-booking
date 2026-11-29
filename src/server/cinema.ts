import "server-only";

import type { DatabaseSync } from "node:sqlite";
import type { Catalog, CinemaFunction, FunctionAvailability, Movie, Seat } from "@/app/api/cinema/contracts";
import { cinemaTransaction, withCinemaDatabase } from "./cinema-database";

export const CINEMA_FAILURE = {
  invalid: "invalid", missing: "missing", conflict: "conflict", payment: "payment",
} as const;
type Failure = (typeof CINEMA_FAILURE)[keyof typeof CINEMA_FAILURE];

export class CinemaFailure extends Error {
  constructor(readonly reason: Failure) { super(reason); }
}

const functionQuery = `SELECT f.id, f.movieId, f.date, f.time, f.roomName,
  f.format, f.basePriceCents, 'USD' AS currency,
  (SELECT COUNT(*) FROM cinema_seats s WHERE s.functionId = f.id AND s.reservationId IS NULL) AS availableSeats
  FROM cinema_functions f`;

export function readCatalog(): Catalog {
  return withCinemaDatabase((database) => cinemaTransaction(database, false, () => ({
    movies: database.prepare("SELECT payload FROM cinema_movies ORDER BY id").all()
      .map((row) => JSON.parse(String(row.payload)) as Movie),
    functions: database.prepare(`${functionQuery} ORDER BY f.date, f.time, f.id`).all() as unknown as CinemaFunction[],
  })));
}

// Detalle consistente: metadatos, asientos y revisión pertenecen a la misma lectura.
export function availabilityInTransaction(database: DatabaseSync, id: string): FunctionAvailability {
  const functionRow = database.prepare(`${functionQuery} WHERE f.id = ?`).get(id) as unknown as CinemaFunction | undefined;
  if (!functionRow) throw new CinemaFailure(CINEMA_FAILURE.missing);
  const revision = database.prepare("SELECT revision FROM cinema_functions WHERE id = ?").get(id)!;
  const seats = database.prepare(`SELECT id, row, number, kind, priceCents,
    reservationId IS NOT NULL AS occupied FROM cinema_seats WHERE functionId = ? ORDER BY row, number`).all(id)
    .map((row) => ({ ...row, occupied: Boolean(row.occupied) })) as unknown as Seat[];
  return { function: functionRow, seats, revision: Number(revision.revision) };
}

export function readAvailability(id: string): FunctionAvailability {
  return withCinemaDatabase((database) => cinemaTransaction(database, false, () => availabilityInTransaction(database, id)));
}
