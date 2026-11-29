import "server-only";

import { randomInt } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { setTimeout as sleep } from "node:timers/promises";

import { audit, sessionTag } from "./audit";
import { localDateTime } from "./dates";
import { withDatabase } from "./db";
import {
  PAYMENT_METHOD,
  PAYMENT_PROCESSING_MS,
  RESERVATION_STATUS,
  SEAT_SURCHARGE_CENTS,
  SIMULATED_RESULT,
  type PaymentMethod,
  type ReservationStatus,
  type SeatType,
  type SimulatedResult,
} from "./domain";

export interface PricedSeat {
  id: number;
  row: string;
  number: number;
  type: SeatType;
  priceCents: number;
}

export interface Checkout {
  showtimeId: number;
  seats: PricedSeat[];
  totalCents: number;
  holdExpiresAt: string | null;
}

export interface ReservationDetail {
  code: string;
  status: ReservationStatus;
  paymentMethod: PaymentMethod;
  totalCents: number;
  showtimeId: number;
  startsAt: string;
  movieTitle: string;
  roomName: string;
  format: string;
  seats: PricedSeat[];
  holdExpiresAt: string | null;
}

export const CHECKOUT_ERROR = {
  SHOWTIME_NOT_FOUND: "funcion_no_encontrada",
  SHOWTIME_UNAVAILABLE: "funcion_no_disponible",
  EMPTY_SELECTION: "seleccion_vacia",
  SEATS_UNAVAILABLE: "asientos_no_disponibles",
} as const;
export type CheckoutError = (typeof CHECKOUT_ERROR)[keyof typeof CHECKOUT_ERROR];

export type CheckoutResult =
  | { ok: true; code: string; status: ReservationStatus }
  | { ok: false; error: CheckoutError };

interface HeldSeatRow extends Omit<PricedSeat, "priceCents"> {
  basePriceCents: number;
  expiresAt: string;
  occupied: number;
}

// Asientos con bloqueo vigente de esta sesión, con precio (RN-005) y si ya están confirmados para otra reserva.
function heldSeats(database: DatabaseSync, showtimeId: number, sessionId: string): HeldSeatRow[] {
  return database.prepare(
    `SELECT st.id, st.row_label AS row, st.number, st.type, s.base_price_cents AS basePriceCents,
       min(h.expires_at) AS expiresAt,
       EXISTS (SELECT 1 FROM reservation_seats rs JOIN reservations rv ON rv.id = rs.reservation_id
               WHERE rs.seat_id = st.id AND rv.showtime_id = s.id AND rv.status = :confirmed) AS occupied
     FROM seat_holds h JOIN seats st ON st.id = h.seat_id JOIN showtimes s ON s.id = h.showtime_id
     WHERE h.showtime_id = :showtimeId AND h.session_id = :sessionId AND h.expires_at > :nowIso
     GROUP BY st.id ORDER BY st.row_label, st.number`,
  ).all({
    showtimeId, sessionId, nowIso: new Date().toISOString(), confirmed: RESERVATION_STATUS.CONFIRMED,
  }) as unknown as HeldSeatRow[];
}

function priced(rows: HeldSeatRow[]): PricedSeat[] {
  return rows.map(({ id, row, number, type, basePriceCents }) =>
    ({ id, row, number, type, priceCents: basePriceCents + SEAT_SURCHARGE_CENTS[type] }));
}

const total = (seats: PricedSeat[]) => seats.reduce((sum, seat) => sum + seat.priceCents, 0);

// RF-016, RF-017: resumen de la selección vigente antes de pagar.
export function getCheckout(showtimeId: number, sessionId = ""): Checkout {
  return withDatabase((database) => {
    const rows = heldSeats(database, showtimeId, sessionId).filter((seat) => !seat.occupied);
    const seats = priced(rows);
    return {
      showtimeId,
      seats,
      totalCents: total(seats),
      holdExpiresAt: rows.map((seat) => seat.expiresAt).sort()[0] ?? null,
    };
  });
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function reservationCode(): string {
  return `CS-${Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("")}`;
}

// RF-015, RF-025, RF-027, RN-004, RN-006: paga la selección vigente y registra la reserva.
//
// ESCENARIO ACORDADO (reserva simultánea): se COMPRUEBA que los asientos sigan libres,
// se espera al pago simulado y DESPUÉS se escribe, sin transacción ni restricción única.
// Dos sesiones que pagan el mismo asiento a la vez pasan ambas la comprobación.
export async function checkout(
  showtimeId: number,
  sessionId: string,
  paymentMethod: PaymentMethod,
  simulatedResult: SimulatedResult,
): Promise<CheckoutResult> {
  const checked = withDatabase((database): CheckoutResult | PricedSeat[] => {
    const showtime = database.prepare("SELECT starts_at AS startsAt FROM showtimes WHERE id = ?")
      .get(showtimeId) as { startsAt: string } | undefined;
    if (!showtime) return { ok: false, error: CHECKOUT_ERROR.SHOWTIME_NOT_FOUND };
    if (showtime.startsAt <= localDateTime(new Date())) return { ok: false, error: CHECKOUT_ERROR.SHOWTIME_UNAVAILABLE };

    const rows = heldSeats(database, showtimeId, sessionId);
    const seats = rows.map((seat) => `${seat.row}${seat.number}`).join(",") || "ninguno";
    const label = { funcion: showtimeId, asientos: seats, sesion: sessionTag(sessionId) };
    if (rows.length === 0) {
      audit("pago_rechazado_en_comprobacion", { ...label, motivo: CHECKOUT_ERROR.EMPTY_SELECTION });
      return { ok: false, error: CHECKOUT_ERROR.EMPTY_SELECTION };
    }
    if (rows.some((seat) => seat.occupied)) {
      audit("pago_rechazado_en_comprobacion", { ...label, motivo: CHECKOUT_ERROR.SEATS_UNAVAILABLE });
      return { ok: false, error: CHECKOUT_ERROR.SEATS_UNAVAILABLE };
    }
    audit("pago_comprobado", { ...label, metodo: paymentMethod });
    return priced(rows);
  });
  if (!Array.isArray(checked)) return checked;

  await sleep(PAYMENT_PROCESSING_MS);

  // Supuesto IA: el pago en caja confirma la reserva y ocupa los asientos sin vencimiento.
  const approved = paymentMethod === PAYMENT_METHOD.BOX_OFFICE || simulatedResult === SIMULATED_RESULT.APPROVED;
  const status = approved ? RESERVATION_STATUS.CONFIRMED : RESERVATION_STATUS.PAYMENT_REJECTED;
  const code = reservationCode();
  withDatabase((database) => {
    const reservationId = database.prepare(
      `INSERT INTO reservations (code, showtime_id, session_id, status, payment_method, total_cents, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(code, showtimeId, sessionId, status, paymentMethod, total(checked), new Date().toISOString()).lastInsertRowid;
    const insertSeat = database.prepare("INSERT INTO reservation_seats (reservation_id, seat_id, price_cents) VALUES (?, ?, ?)");
    for (const seat of checked) insertSeat.run(reservationId, seat.id, seat.priceCents);
    // Rechazado: los bloqueos siguen vigentes hasta su TTL para poder reintentar.
    if (approved) {
      database.prepare("DELETE FROM seat_holds WHERE showtime_id = ? AND session_id = ?").run(showtimeId, sessionId);
    }
  });
  audit("reserva_escrita", { funcion: showtimeId, codigo: code, estado: status, sesion: sessionTag(sessionId) });
  return { ok: true, code, status };
}

// RF-021, RF-026: solo la sesión que creó la reserva puede verla (RNF-004).
export function getReservation(code: string, sessionId = ""): ReservationDetail | undefined {
  return withDatabase((database) => {
    const reservation = database.prepare(
      `SELECT rv.id, rv.code, rv.status, rv.payment_method AS paymentMethod, rv.total_cents AS totalCents,
              s.id AS showtimeId, s.starts_at AS startsAt, s.format, m.title AS movieTitle, r.name AS roomName
       FROM reservations rv JOIN showtimes s ON s.id = rv.showtime_id
       JOIN movies m ON m.id = s.movie_id JOIN rooms r ON r.id = s.room_id
       WHERE rv.code = ? AND rv.session_id = ?`,
    ).get(code, sessionId) as (Omit<ReservationDetail, "seats" | "holdExpiresAt"> & { id: number }) | undefined;
    if (!reservation) return undefined;
    const { id: reservationId, ...detail } = reservation;

    const seats = database.prepare(
      `SELECT st.id, st.row_label AS row, st.number, st.type, rs.price_cents AS priceCents
       FROM reservation_seats rs JOIN seats st ON st.id = rs.seat_id
       WHERE rs.reservation_id = ? ORDER BY st.row_label, st.number`,
    ).all(reservationId) as unknown as PricedSeat[];
    const holdExpiresAt = detail.status === RESERVATION_STATUS.PAYMENT_REJECTED
      ? heldSeats(database, detail.showtimeId, sessionId).map((seat) => seat.expiresAt).sort()[0] ?? null
      : null;
    return { ...detail, seats: seats.map((seat) => ({ ...seat })), holdExpiresAt };
  });
}
