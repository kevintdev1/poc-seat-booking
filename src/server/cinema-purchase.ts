import "server-only";

import { randomUUID } from "node:crypto";
import type { ConfirmedReservation, PurchaseRequest } from "@/app/api/cinema/contracts";
import { availabilityInTransaction, CINEMA_FAILURE, CinemaFailure } from "./cinema";
import { cinemaTransaction, withCinemaDatabase } from "./cinema-database";

const fields = ["requestId", "user", "functionId", "seatIds", "paymentMethod", "paymentResult"];
const nonempty = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validatePurchase(value: unknown): PurchaseRequest {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new CinemaFailure(CINEMA_FAILURE.invalid);
  }
  const input = value as Record<string, unknown>;
  if (Object.keys(input).length !== fields.length || fields.some((key) => !Object.hasOwn(input, key)) ||
      typeof input.requestId !== "string" || !uuid.test(input.requestId) ||
      (input.user !== "A" && input.user !== "B") || !nonempty(input.functionId) ||
      !Array.isArray(input.seatIds) || input.seatIds.length === 0 ||
      !input.seatIds.every(nonempty) || new Set(input.seatIds).size !== input.seatIds.length ||
      (input.paymentMethod !== "digital" && input.paymentMethod !== "cash") ||
      (input.paymentResult !== "success" && input.paymentResult !== "failure")) {
    throw new CinemaFailure(CINEMA_FAILURE.invalid);
  }
  return {
    requestId: input.requestId.toLowerCase(), user: input.user, functionId: input.functionId,
    seatIds: [...input.seatIds].sort(), paymentMethod: input.paymentMethod, paymentResult: input.paymentResult,
  };
}

export function purchase(input: PurchaseRequest): ConfirmedReservation {
  return withCinemaDatabase((database) => cinemaTransaction(database, true, () => {
    const normalized = JSON.stringify(input);
    const previous = database.prepare("SELECT normalized, payload FROM cinema_reservations WHERE requestId = ?").get(input.requestId);
    if (previous) {
      if (previous.normalized !== normalized) throw new CinemaFailure(CINEMA_FAILURE.conflict);
      return JSON.parse(String(previous.payload)) as ConfirmedReservation;
    }
    const availability = availabilityInTransaction(database, input.functionId);
    const selected = new Set(input.seatIds);
    const seats = availability.seats.filter((seat) => selected.has(seat.id));
    if (seats.length !== selected.size) throw new CinemaFailure(CINEMA_FAILURE.missing);
    if (seats.some((seat) => seat.occupied)) throw new CinemaFailure(CINEMA_FAILURE.conflict);
    if (input.paymentResult === "failure") throw new CinemaFailure(CINEMA_FAILURE.payment);
    const reservation: ConfirmedReservation = {
      id: randomUUID(), user: input.user, name: `Usuario ${input.user}`, functionId: input.functionId,
      seats: seats.map((seat) => ({ id: seat.id, row: seat.row, number: seat.number, kind: seat.kind, priceCents: seat.priceCents })),
      totalCents: seats.reduce((sum, seat) => sum + seat.priceCents, 0),
      currency: "USD", method: input.paymentMethod, status: "confirmed",
    };
    database.prepare("INSERT INTO cinema_reservations (requestId, id, normalized, payload) VALUES (?, ?, ?, ?)")
      .run(input.requestId, reservation.id, normalized, JSON.stringify(reservation));
    const occupy = database.prepare("UPDATE cinema_seats SET reservationId = ? WHERE functionId = ? AND id = ? AND reservationId IS NULL");
    for (const seat of seats) {
      if (occupy.run(reservation.id, input.functionId, seat.id).changes !== 1) {
        throw new CinemaFailure(CINEMA_FAILURE.conflict);
      }
    }
    database.prepare("UPDATE cinema_functions SET revision = revision + 1 WHERE id = ?").run(input.functionId);
    return reservation;
  }));
}
