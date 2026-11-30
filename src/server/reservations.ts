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
  HOLD_STATUS,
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
  // Tras un pago rechazado: si la sesión conserva sus bloqueos (no caducan) para reintentar.
  seatsStillHeld: boolean;
}

export const CHECKOUT_ERROR = {
  SHOWTIME_NOT_FOUND: "funcion_no_encontrada",
  SHOWTIME_UNAVAILABLE: "funcion_no_disponible",
  EMPTY_SELECTION: "seleccion_vacia",
  ABANDONED: "proceso_abandonado",
} as const;
export type CheckoutError = (typeof CHECKOUT_ERROR)[keyof typeof CHECKOUT_ERROR];

export type CheckoutResult =
  | { ok: true; code: string; status: ReservationStatus }
  | { ok: false; error: CheckoutError };

interface HeldSeatRow extends Omit<PricedSeat, "priceCents"> {
  basePriceCents: number;
  occupied: number;
}

// Asientos bloqueados por esta sesión y no abandonados (los bloqueos no caducan), con precio (RN-005). "occupied" indica si ya
// están vendidos a otra sesión; solo se usa para el registro, nunca para decidir (escenario EP-02).
function heldSeats(database: DatabaseSync, showtimeId: number, sessionId: string): HeldSeatRow[] {
  return database.prepare(
    `SELECT st.id, st.row_label AS row, st.number, st.type, s.base_price_cents AS basePriceCents,
       EXISTS (SELECT 1 FROM reservation_seats rs JOIN reservations rv ON rv.id = rs.reservation_id
               WHERE rs.seat_id = st.id AND rv.showtime_id = s.id AND rv.status = :confirmed) AS occupied
     FROM seat_holds h JOIN seats st ON st.id = h.seat_id JOIN showtimes s ON s.id = h.showtime_id
     WHERE h.showtime_id = :showtimeId AND h.session_id = :sessionId AND h.status <> :abandoned
     GROUP BY st.id ORDER BY st.row_label, st.number`,
  ).all({
    showtimeId, sessionId, abandoned: HOLD_STATUS.ABANDONED, confirmed: RESERVATION_STATUS.CONFIRMED,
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
    const seats = priced(heldSeats(database, showtimeId, sessionId));
    return { showtimeId, seats, totalCents: total(seats) };
  });
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function reservationCode(): string {
  return `CS-${Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("")}`;
}

// RF-015, RF-025, RF-027, RN-004, RN-006: paga la selección vigente y registra la reserva.
//
// ESCENARIO ACORDADO (EP-02): la disponibilidad se COMPRUEBA solo al seleccionar (RN-002) y al pagar
// se ESCRIBE sin volver a comprobarla, sin transacción ni restricción única. Como los bloqueos pueden
// duplicarse y no caducan, dos sesiones con el mismo asiento lo compran las dos, a la vez o con horas de diferencia.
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
      const abandoned = database.prepare("SELECT 1 FROM seat_holds WHERE showtime_id = ? AND session_id = ? AND status = ? LIMIT 1")
        .get(showtimeId, sessionId, HOLD_STATUS.ABANDONED);
      const error = abandoned ? CHECKOUT_ERROR.ABANDONED : CHECKOUT_ERROR.EMPTY_SELECTION;
      audit("pago_rechazado_en_comprobacion", { ...label, motivo: error });
      return { ok: false, error };
    }
    const soldToOthers = rows.filter((seat) => seat.occupied).map((seat) => `${seat.row}${seat.number}`).join(",");
    audit("pago_iniciado", { ...label, ya_vendidos: soldToOthers || "ninguno", recomprobado: "no", metodo: paymentMethod });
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
    if (approved) {
      database.prepare("DELETE FROM seat_holds WHERE showtime_id = ? AND session_id = ? AND status <> ?")
        .run(showtimeId, sessionId, HOLD_STATUS.ABANDONED);
    } else {
      // Rechazado: los bloqueos se conservan (no caducan) y vuelven a "seleccionado", así que
      // "Intentar de nuevo" abre el pago como una entrada nueva y no como un abandono.
      database.prepare("UPDATE seat_holds SET status = ? WHERE showtime_id = ? AND session_id = ? AND status = ?")
        .run(HOLD_STATUS.SELECTED, showtimeId, sessionId, HOLD_STATUS.IN_CHECKOUT);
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
    ).get(code, sessionId) as (Omit<ReservationDetail, "seats" | "seatsStillHeld"> & { id: number }) | undefined;
    if (!reservation) return undefined;
    const { id: reservationId, ...detail } = reservation;

    const seats = database.prepare(
      `SELECT st.id, st.row_label AS row, st.number, st.type, rs.price_cents AS priceCents
       FROM reservation_seats rs JOIN seats st ON st.id = rs.seat_id
       WHERE rs.reservation_id = ? ORDER BY st.row_label, st.number`,
    ).all(reservationId) as unknown as PricedSeat[];
    const seatsStillHeld = detail.status === RESERVATION_STATUS.PAYMENT_REJECTED
      && heldSeats(database, detail.showtimeId, sessionId).length > 0;
    return { ...detail, seats: seats.map((seat) => ({ ...seat })), seatsStillHeld };
  });
}
