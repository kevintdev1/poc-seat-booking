import "server-only";

import type { DatabaseSync } from "node:sqlite";

import { audit, sessionTag } from "./audit";
import { localDateTime } from "./dates";
import { withDatabase } from "./db";
import {
  HOLD_TTL_MINUTES,
  RESERVATION_STATUS,
  SEAT_STATUS,
  SEAT_SURCHARGE_CENTS,
  type SeatStatus,
  type SeatType,
} from "./domain";

export interface SeatView {
  id: number;
  row: string;
  number: number;
  type: SeatType;
  priceCents: number;
  status: SeatStatus;
}

export interface SeatMap {
  showtimeId: number;
  seatsPerRow: number;
  seats: SeatView[];
  // Vencimiento más próximo de los bloqueos propios (ISO UTC), o null si no hay.
  holdExpiresAt: string | null;
}

export const HOLD_ERROR = {
  SHOWTIME_NOT_FOUND: "funcion_no_encontrada",
  SHOWTIME_UNAVAILABLE: "funcion_no_disponible",
  SEAT_NOT_FOUND: "asiento_no_encontrado",
  SEAT_OCCUPIED: "asiento_ocupado",
} as const;
export type HoldError = (typeof HOLD_ERROR)[keyof typeof HOLD_ERROR];

export type HoldResult = { ok: true; expiresAt: string } | { ok: false; error: HoldError };

interface ShowtimeRow {
  id: number;
  roomId: number;
  startsAt: string;
  basePriceCents: number;
  seatsPerRow: number;
}

interface SeatRow {
  id: number;
  row: string;
  number: number;
  type: SeatType;
  occupied: number;
  heldByMe: string | null;
  heldByOthers: number;
}

function findShowtime(database: DatabaseSync, showtimeId: number): ShowtimeRow | undefined {
  return database.prepare(
    `SELECT s.id, s.room_id AS roomId, s.starts_at AS startsAt, s.base_price_cents AS basePriceCents,
            r.seats_per_row AS seatsPerRow
     FROM showtimes s JOIN rooms r ON r.id = s.room_id WHERE s.id = ?`,
  ).get(showtimeId) as ShowtimeRow | undefined;
}

function seatRows(database: DatabaseSync, showtime: ShowtimeRow, sessionId: string): SeatRow[] {
  return database.prepare(
    `SELECT st.id, st.row_label AS row, st.number, st.type,
       EXISTS (SELECT 1 FROM reservation_seats rs JOIN reservations rv ON rv.id = rs.reservation_id
               WHERE rs.seat_id = st.id AND rv.showtime_id = :showtimeId AND rv.status = :confirmed) AS occupied,
       (SELECT min(h.expires_at) FROM seat_holds h WHERE h.seat_id = st.id AND h.showtime_id = :showtimeId
          AND h.expires_at > :nowIso AND h.session_id = :sessionId) AS heldByMe,
       EXISTS (SELECT 1 FROM seat_holds h WHERE h.seat_id = st.id AND h.showtime_id = :showtimeId
          AND h.expires_at > :nowIso AND h.session_id <> :sessionId) AS heldByOthers
     FROM seats st WHERE st.room_id = :roomId ORDER BY st.row_label, st.number`,
  ).all({
    showtimeId: showtime.id,
    roomId: showtime.roomId,
    sessionId,
    nowIso: new Date().toISOString(),
    confirmed: RESERVATION_STATUS.CONFIRMED,
  }) as unknown as SeatRow[];
}

// RF-010 leído literalmente: solo hay tres estados, así que el asiento bloqueado
// por otra persona se muestra como "ocupado".
function toStatus(seat: SeatRow): SeatStatus {
  if (seat.occupied) return SEAT_STATUS.OCCUPIED;
  if (seat.heldByMe) return SEAT_STATUS.SELECTED;
  if (seat.heldByOthers) return SEAT_STATUS.OCCUPIED;
  return SEAT_STATUS.AVAILABLE;
}

export function getSeatMap(showtimeId: number, sessionId = ""): SeatMap | undefined {
  return withDatabase((database) => {
    const showtime = findShowtime(database, showtimeId);
    if (!showtime) return undefined;
    const rows = seatRows(database, showtime, sessionId);
    const myExpirations = rows.flatMap((seat) => (seat.heldByMe && !seat.occupied ? [seat.heldByMe] : [])).sort();
    return {
      showtimeId,
      seatsPerRow: showtime.seatsPerRow,
      seats: rows.map((seat) => ({
        id: seat.id,
        row: seat.row,
        number: seat.number,
        type: seat.type,
        priceCents: showtime.basePriceCents + SEAT_SURCHARGE_CENTS[seat.type],
        status: toStatus(seat),
      })),
      holdExpiresAt: myExpirations[0] ?? null,
    };
  });
}

// ESCENARIO ACORDADO (reserva simultánea): el bloqueo solo comprueba que el asiento
// no esté en una reserva confirmada (RN-002). No vuelve a comprobar bloqueos ajenos:
// confía en lo que la persona vio en su última consulta periódica. Entre esa lectura
// y esta escritura, otra sesión puede bloquear el mismo asiento y ambas lo tendrán.
export function holdSeat(showtimeId: number, seatId: number, sessionId: string): HoldResult {
  return withDatabase((database): HoldResult => {
    const showtime = findShowtime(database, showtimeId);
    if (!showtime) return { ok: false, error: HOLD_ERROR.SHOWTIME_NOT_FOUND };
    if (showtime.startsAt <= localDateTime(new Date())) return { ok: false, error: HOLD_ERROR.SHOWTIME_UNAVAILABLE };

    const seat = seatRows(database, showtime, sessionId).find((row) => row.id === seatId);
    if (!seat) return { ok: false, error: HOLD_ERROR.SEAT_NOT_FOUND };
    const label = { funcion: showtimeId, asiento: `${seat.row}${seat.number}`, sesion: sessionTag(sessionId) };
    if (seat.occupied) {
      audit("bloqueo_rechazado", { ...label, motivo: HOLD_ERROR.SEAT_OCCUPIED });
      return { ok: false, error: HOLD_ERROR.SEAT_OCCUPIED };
    }
    if (seat.heldByMe) return { ok: true, expiresAt: seat.heldByMe };

    const expiresAt = new Date(Date.now() + HOLD_TTL_MINUTES * 60_000).toISOString();
    database.prepare("INSERT INTO seat_holds (showtime_id, seat_id, session_id, expires_at) VALUES (?, ?, ?, ?)")
      .run(showtimeId, seatId, sessionId, expiresAt);
    // heldByOthers no se usa para decidir: el registro deja ver el doble bloqueo del escenario.
    audit("bloqueo_creado", { ...label, vence: expiresAt, bloqueado_por_otra_sesion: seat.heldByOthers ? "si" : "no" });
    return { ok: true, expiresAt };
  });
}

// RF-012: quitar uno o todos los asientos propios de la selección.
export function releaseSeats(showtimeId: number, sessionId: string, seatId?: number): void {
  withDatabase((database) => {
    database.prepare(
      "DELETE FROM seat_holds WHERE showtime_id = ? AND session_id = ? AND (? IS NULL OR seat_id = ?)",
    ).run(showtimeId, sessionId, seatId ?? null, seatId ?? null);
    audit("bloqueo_liberado", { funcion: showtimeId, asiento_id: seatId ?? "todos", sesion: sessionTag(sessionId) });
  });
}
