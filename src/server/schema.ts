import "server-only";

import type { DatabaseSync } from "node:sqlite";

import { addDays, localDate } from "./dates";
import { DEMO_MOVIES, DEMO_ROOMS, DEMO_SLOTS, PREFERRED_ROWS, demoMovie } from "./demo-data";
import {
  BASE_PRICE_CENTS,
  PAYMENT_METHOD,
  RESERVATION_STATUS,
  SCHEDULE_DAYS,
  SEAT_SURCHARGE_CENTS,
  SEAT_TYPE,
  SHOWTIME_FORMAT,
  type SeatType,
} from "./domain";

const SCHEMA_VERSION = 2;

// Escenario acordado (reserva simultánea): ni seat_holds ni reservation_seats tienen
// una restricción única por función y asiento; la integridad depende de comprobaciones previas.
const SCHEMA = `
CREATE TABLE movies (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  synopsis TEXT NOT NULL,
  genre TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  rating TEXT NOT NULL,
  language TEXT NOT NULL
);
CREATE TABLE rooms (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  rows INTEGER NOT NULL,
  seats_per_row INTEGER NOT NULL
);
CREATE TABLE seats (
  id INTEGER PRIMARY KEY,
  room_id INTEGER NOT NULL REFERENCES rooms(id),
  row_label TEXT NOT NULL,
  number INTEGER NOT NULL,
  type TEXT NOT NULL,
  UNIQUE (room_id, row_label, number)
);
CREATE TABLE showtimes (
  id INTEGER PRIMARY KEY,
  movie_id INTEGER NOT NULL REFERENCES movies(id),
  room_id INTEGER NOT NULL REFERENCES rooms(id),
  starts_at TEXT NOT NULL,
  format TEXT NOT NULL,
  base_price_cents INTEGER NOT NULL,
  UNIQUE (room_id, starts_at)
);
CREATE TABLE seat_holds (
  id INTEGER PRIMARY KEY,
  showtime_id INTEGER NOT NULL REFERENCES showtimes(id),
  seat_id INTEGER NOT NULL REFERENCES seats(id),
  session_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'seleccionado'
);
CREATE TABLE reservations (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  showtime_id INTEGER NOT NULL REFERENCES showtimes(id),
  session_id TEXT NOT NULL,
  status TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  total_cents INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE reservation_seats (
  reservation_id INTEGER NOT NULL REFERENCES reservations(id),
  seat_id INTEGER NOT NULL REFERENCES seats(id),
  price_cents INTEGER NOT NULL,
  PRIMARY KEY (reservation_id, seat_id)
);
CREATE INDEX showtimes_by_movie ON showtimes (movie_id, starts_at);
CREATE INDEX holds_by_showtime ON seat_holds (showtime_id, expires_at);
CREATE INDEX reservations_by_showtime ON reservations (showtime_id, status);
`;

function inTransaction(database: DatabaseSync, work: () => void): void {
  database.exec("BEGIN IMMEDIATE");
  try {
    work();
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

function createSchemaAndCatalog(database: DatabaseSync): void {
  database.exec(SCHEMA);
  const insertRoom = database.prepare("INSERT INTO rooms (name, rows, seats_per_row) VALUES (?, ?, ?)");
  const insertSeat = database.prepare("INSERT INTO seats (room_id, row_label, number, type) VALUES (?, ?, ?, ?)");
  for (const room of DEMO_ROOMS) {
    const roomId = insertRoom.run(room.name, room.rows, room.seatsPerRow).lastInsertRowid;
    for (let row = 0; row < room.rows; row += 1) {
      const type = row >= room.rows - PREFERRED_ROWS ? SEAT_TYPE.PREFERRED : SEAT_TYPE.STANDARD;
      for (let number = 1; number <= room.seatsPerRow; number += 1) {
        insertSeat.run(roomId, String.fromCharCode(65 + row), number, type);
      }
    }
  }
  database.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}

// Escenario EP-03 (catálogo sin paginación): volumen de películas configurable por entorno.
const DEFAULT_CATALOG_SIZE = 5_000;
const MAX_CATALOG_SIZE = 50_000;

function catalogSize(): number {
  const configured = process.env.CINEMASEAT_CATALOG_SIZE;
  if (configured === undefined) return DEFAULT_CATALOG_SIZE;
  const size = Number(configured);
  if (!Number.isInteger(size) || size < 1 || size > MAX_CATALOG_SIZE) {
    throw new Error(`CINEMASEAT_CATALOG_SIZE debe ser un entero entre 1 y ${MAX_CATALOG_SIZE}.`);
  }
  return size;
}

function movieCount(database: DatabaseSync): number {
  return (database.prepare("SELECT count(*) AS n FROM movies").get() as { n: number }).n;
}

// Solo añade películas hasta el volumen pedido; reducirlo exige otra base de datos.
function addMovies(database: DatabaseSync, size: number): void {
  const insertMovie = database.prepare(
    "INSERT INTO movies (title, synopsis, genre, duration_minutes, rating, language) VALUES (?, ?, ?, ?, ?, ?)",
  );
  for (let index = movieCount(database); index < size; index += 1) {
    const movie = demoMovie(index);
    insertMovie.run(movie.title, movie.synopsis, movie.genre, movie.durationMinutes, movie.rating, movie.language);
  }
}

interface SeatRow {
  id: number;
  type: SeatType;
}

// Genera funciones para los próximos días que falten y ocupa algunos asientos de muestra.
function scheduleShowtimes(database: DatabaseSync, today: Date): void {
  const rooms = database.prepare("SELECT id FROM rooms ORDER BY id").all() as { id: number }[];
  // Supuesto IA: solo las películas destacadas tienen funciones; el resto del catálogo no.
  const featured = Math.min(movieCount(database), DEMO_MOVIES.length);
  const insertShowtime = database.prepare(
    "INSERT OR IGNORE INTO showtimes (movie_id, room_id, starts_at, format, base_price_cents) VALUES (?, ?, ?, ?, ?)",
  );
  const seatsByRoom = database.prepare("SELECT id, type FROM seats WHERE room_id = ? ORDER BY id");
  const insertReservation = database.prepare(
    `INSERT INTO reservations (code, showtime_id, session_id, status, payment_method, total_cents, created_at)
     VALUES (?, ?, 'demo', ?, ?, ?, ?)`,
  );
  const insertReservationSeat = database.prepare(
    "INSERT INTO reservation_seats (reservation_id, seat_id, price_cents) VALUES (?, ?, ?)",
  );

  for (let day = 0; day < SCHEDULE_DAYS; day += 1) {
    const date = localDate(addDays(today, day));
    // Rotación estable por fecha para que cada día muestre toda la cartelera.
    const dayNumber = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
    rooms.forEach((room, roomIndex) => {
      DEMO_SLOTS.forEach((slot, slotIndex) => {
        const movieId = ((dayNumber * 5 + roomIndex * 4 + slotIndex) % featured) + 1;
        const format = roomIndex === 0 && slotIndex >= 2 ? SHOWTIME_FORMAT.THREE_D : SHOWTIME_FORMAT.TWO_D;
        const basePrice = BASE_PRICE_CENTS[format];
        const result = insertShowtime.run(movieId, room.id, `${date} ${slot}`, format, basePrice);
        if (result.changes === 0) return;

        const showtimeId = Number(result.lastInsertRowid);
        const seats = (seatsByRoom.all(room.id) as unknown as SeatRow[])
          .filter((_, index) => (index * 7 + showtimeId * 13) % 10 === 0);
        const prices = seats.map((seat) => basePrice + SEAT_SURCHARGE_CENTS[seat.type]);
        const total = prices.reduce((sum, price) => sum + price, 0);
        const reservationId = insertReservation.run(
          `DEMO-${showtimeId}`, showtimeId, RESERVATION_STATUS.CONFIRMED, PAYMENT_METHOD.BOX_OFFICE,
          total, new Date().toISOString(),
        ).lastInsertRowid;
        seats.forEach((seat, index) => insertReservationSeat.run(reservationId, seat.id, prices[index]));
      });
    });
  }
}

function schemaVersion(database: DatabaseSync): number {
  return (database.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
}

export function ensureDemoData(database: DatabaseSync, now = new Date()): void {
  const size = catalogSize();
  const lastDay = localDate(addDays(now, SCHEDULE_DAYS - 1));
  const ready = schemaVersion(database) === SCHEMA_VERSION
    && movieCount(database) >= size
    && database.prepare("SELECT 1 FROM showtimes WHERE starts_at LIKE ? LIMIT 1").get(`${lastDay} %`);
  if (ready) return;

  // Se vuelve a leer la versión dentro de la transacción por si otro proceso ya la creó.
  inTransaction(database, () => {
    const version = schemaVersion(database);
    if (version === 0) createSchemaAndCatalog(database);
    // Única migración: la versión 2 añade el estado del bloqueo (EP-01) a las bases ya creadas.
    if (version === 1) {
      database.exec(`ALTER TABLE seat_holds ADD COLUMN status TEXT NOT NULL DEFAULT 'seleccionado';
        PRAGMA user_version = ${SCHEMA_VERSION}`);
    }
    addMovies(database, size);
    scheduleShowtimes(database, now);
  });
}
