import "server-only";

import type { DatabaseSync } from "node:sqlite";

import { addDays, isLocalDate, localDate, localDateTime } from "./dates";
import { withDatabase } from "./db";
import {
  RESERVATION_STATUS,
  SCHEDULE_DAYS,
  SEAT_SURCHARGE_CENTS,
  SEAT_TYPE,
  type ShowtimeFormat,
} from "./domain";

export interface ShowtimeSummary {
  id: number;
  startsAt: string;
  format: ShowtimeFormat;
  basePriceCents: number;
  roomName: string;
  capacity: number;
  available: number;
}

export interface MovieSchedule {
  dates: string[];
  selectedDate: string;
  showtimes: ShowtimeSummary[];
}

export interface ShowtimeDetail extends ShowtimeSummary {
  movieId: number;
  movieTitle: string;
  rows: number;
  seatsPerRow: number;
  preferredSurchargeCents: number;
  hasStarted: boolean;
}

// Supuesto IA (RF-008): disponibles = capacidad − asientos de reservas confirmadas − bloqueos vigentes.
// Cuenta bloqueos, no asientos distintos: si dos personas bloquean el mismo asiento, se descuenta dos veces.
const SHOWTIME_COLUMNS = `
  s.id, s.starts_at AS startsAt, s.format, s.base_price_cents AS basePriceCents,
  r.name AS roomName, r.rows, r.seats_per_row AS seatsPerRow, r.rows * r.seats_per_row AS capacity,
  r.rows * r.seats_per_row
    - (SELECT count(*) FROM reservation_seats rs JOIN reservations rv ON rv.id = rs.reservation_id
       WHERE rv.showtime_id = s.id AND rv.status = :confirmed)
    - (SELECT count(*) FROM seat_holds h WHERE h.showtime_id = s.id AND h.expires_at > :nowIso) AS available`;

function now() {
  const date = new Date();
  return { date, nowIso: date.toISOString(), nowLocal: localDateTime(date) };
}

function listForDate(database: DatabaseSync, movieId: number, date: string): ShowtimeSummary[] {
  const { nowIso, nowLocal } = now();
  // RN-001: solo funciones que aún no empiezan.
  const rows = database.prepare(
    `SELECT ${SHOWTIME_COLUMNS} FROM showtimes s JOIN rooms r ON r.id = s.room_id
     WHERE s.movie_id = :movieId AND s.starts_at LIKE :day AND s.starts_at > :nowLocal
     ORDER BY s.starts_at, r.name`,
  ).all({ movieId, day: `${date} %`, nowLocal, nowIso, confirmed: RESERVATION_STATUS.CONFIRMED }) as unknown as ShowtimeDetail[];
  return rows.map(({ id, startsAt, format, basePriceCents, roomName, capacity, available }) =>
    ({ id, startsAt, format, basePriceCents, roomName, capacity, available }));
}

// Supuesto IA (RF-006): se ofrecen los próximos 7 días; una fecha fuera de ese rango vuelve a hoy.
export function getMovieSchedule(movieId: number, requestedDate: string): MovieSchedule {
  const today = new Date();
  const dates = Array.from({ length: SCHEDULE_DAYS }, (_, day) => localDate(addDays(today, day)));
  const selectedDate = isLocalDate(requestedDate) && dates.includes(requestedDate) ? requestedDate : dates[0];
  return withDatabase((database) => ({ dates, selectedDate, showtimes: listForDate(database, movieId, selectedDate) }));
}

export function getShowtime(id: number): ShowtimeDetail | undefined {
  return withDatabase((database) => {
    const { nowIso, nowLocal } = now();
    const row = database.prepare(
      `SELECT ${SHOWTIME_COLUMNS}, m.id AS movieId, m.title AS movieTitle
       FROM showtimes s JOIN rooms r ON r.id = s.room_id JOIN movies m ON m.id = s.movie_id
       WHERE s.id = :id`,
    ).get({ id, nowIso, confirmed: RESERVATION_STATUS.CONFIRMED }) as ShowtimeDetail | undefined;
    return row && {
      ...row,
      preferredSurchargeCents: SEAT_SURCHARGE_CENTS[SEAT_TYPE.PREFERRED],
      hasStarted: row.startsAt <= nowLocal,
    };
  });
}
