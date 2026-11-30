import "server-only";
import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import type { Movie, ReservationSeat } from "@/app/api/cinema/contracts";
import type { ExperimentalAvailability, ExperimentalCatalog, ExperimentalFunction, ExperimentalPurchaseRequest, ExperimentalReservation, ExperimentalSelectionRequest, ExperimentalValidation } from "@/app/api/cinema/experimental-contracts";
import { transaction, withExperimentalDatabase } from "./experimental-database";
import { fail, type CatalogQuery, type FlowContext } from "./experimental-input";

function snapshot(database: DatabaseSync, id: string, context: FlowContext = {}): ExperimentalAvailability {
  const show = database.prepare("SELECT payload,revision FROM experimental_functions WHERE id = ?").get(id);
  if (!show) fail("missing");
  const seats = database.prepare(`SELECT s.*, (SELECT COUNT(*) FROM experimental_confirmations c
    WHERE c.functionId = s.functionId AND c.seatId = s.id) AS confirmationCount
    FROM experimental_seats s WHERE s.functionId = ? ORDER BY s.row,s.number`).all(id).map((seat) => {
    const selected = seat.holdFlow !== null;
    const ownedByCurrentFlow = selected && seat.holdFlow === context.flowId && seat.holdUser === context.user;
    return { id: String(seat.id), row: String(seat.row), number: Number(seat.number), kind: seat.kind as ReservationSeat["kind"],
      priceCents: Number(seat.priceCents), occupied: Number(seat.confirmationCount) > 0,
      selected, blocked: selected && !ownedByCurrentFlow, selectedBy: selected ? seat.holdUser as ExperimentalSelectionRequest["user"] : null,
      ownedByCurrentFlow, confirmationCount: Number(seat.confirmationCount) };
  });
  const showData = JSON.parse(String(show.payload)) as ExperimentalFunction;
  return { function: { ...showData, availableSeats: seats.filter((seat) => !seat.occupied && !seat.selected).length },
    seats, revision: Number(show.revision) };
}
export function readExperimentalAvailability(id: string, context: FlowContext = {}): ExperimentalAvailability {
  return withExperimentalDatabase((database) => transaction(database, false, () => snapshot(database, id, context)));
}
export function readExperimentalCatalog(query: CatalogQuery): ExperimentalCatalog {
  return withExperimentalDatabase((database) => transaction(database, false, () => {
    const movies = database.prepare("SELECT payload FROM experimental_movies ORDER BY position LIMIT ?").all(query.catalogSize)
      .map((row) => JSON.parse(String(row.payload)) as Movie);
    const rows = database.prepare(`SELECT f.id FROM experimental_functions f JOIN experimental_movies m ON m.id = f.movieId
      WHERE f.scenario = ? AND m.position < ? ORDER BY m.position`).all(query.scenario, query.catalogSize);
    return { ...query, movies, functions: rows.map((row) => snapshot(database, String(row.id)).function) };
  }));
}
function requestedSeats(availability: ExperimentalAvailability, input: ExperimentalSelectionRequest): ReservationSeat[] {
  const selected = new Set(input.seatIds);
  const seats = availability.seats.filter((seat) => selected.has(seat.id));
  if (seats.length !== selected.size) fail("missing");
  return seats.map(({ id, row, number, kind, priceCents }) => ({ id, row, number, kind, priceCents }));
}
export function selectExperimentalSeats(input: ExperimentalSelectionRequest): ExperimentalAvailability {
  return withExperimentalDatabase((database) => transaction(database, true, () => {
    const before = snapshot(database, input.functionId, input);
    if (before.function.scenario !== "stuck") fail("conflict");
    requestedSeats(before, input);
    const selected = new Set(input.seatIds);
    if (before.seats.some((seat) => selected.has(seat.id) && (seat.occupied || seat.blocked))) fail("conflict");
    const current = before.seats.filter((seat) => seat.ownedByCurrentFlow).map((seat) => seat.id).sort();
    if (JSON.stringify(current) === JSON.stringify(input.seatIds)) return before;
    // Solo este recorrido puede modificar sus bloqueos; jamás se limpian otros.
    database.prepare("UPDATE experimental_seats SET holdUser = NULL, holdFlow = NULL WHERE functionId = ? AND holdUser = ? AND holdFlow = ?")
      .run(input.functionId, input.user, input.flowId);
    const hold = database.prepare("UPDATE experimental_seats SET holdUser = ?, holdFlow = ? WHERE functionId = ? AND id = ?");
    for (const seatId of input.seatIds) hold.run(input.user, input.flowId, input.functionId, seatId);
    database.prepare("UPDATE experimental_functions SET revision = revision + 1 WHERE id = ?").run(input.functionId);
    return snapshot(database, input.functionId, input);
  }));
}
interface ValidationTicket extends ExperimentalSelectionRequest {
  validationId: string;
  seats: ReservationSeat[];
  totalCents: number;
}
export function validateExperimentalSeats(input: ExperimentalSelectionRequest): ExperimentalValidation {
  return withExperimentalDatabase((database) => transaction(database, true, () => {
    const availability = snapshot(database, input.functionId, input);
    if (availability.function.scenario !== "race") fail("conflict");
    const seats = requestedSeats(availability, input);
    if (availability.seats.some((seat) => input.seatIds.includes(seat.id) && (seat.occupied || seat.selected))) fail("conflict");
    const ticket: ValidationTicket = { ...input, validationId: randomUUID(), seats, totalCents: seats.reduce((sum, seat) => sum + seat.priceCents, 0) };
    // Persistir el ticket no selecciona ni bloquea ningún asiento. La escritura corta
    // de SQLite no prolonga exclusividad hasta la confirmación de la segunda fase.
    database.prepare("INSERT INTO experimental_validations (id,payload) VALUES (?,?)").run(ticket.validationId, JSON.stringify(ticket));
    return { validationId: ticket.validationId, user: input.user, functionId: input.functionId,
      seatIds: input.seatIds, totalCents: ticket.totalCents, currency: "USD" };
  }));
}
function validatedSeats(database: DatabaseSync, input: ExperimentalPurchaseRequest): ReservationSeat[] {
  if (!input.validationId) fail("conflict");
  const row = database.prepare("SELECT payload FROM experimental_validations WHERE id = ?").get(input.validationId);
  if (!row) fail("conflict");
  const ticket = JSON.parse(String(row.payload)) as ValidationTicket;
  if (ticket.user !== input.user || ticket.flowId !== input.flowId || ticket.functionId !== input.functionId ||
    JSON.stringify(ticket.seatIds) !== JSON.stringify(input.seatIds)) fail("conflict");
  if (database.prepare("SELECT id FROM experimental_reservations WHERE validationId = ?").get(input.validationId)) fail("conflict");
  return ticket.seats;
}
export function purchaseExperimental(input: ExperimentalPurchaseRequest): ExperimentalReservation {
  return withExperimentalDatabase((database) => transaction(database, true, () => {
    const normalized = JSON.stringify(input);
    const previous = database.prepare("SELECT normalized,payload FROM experimental_reservations WHERE requestId = ?").get(input.requestId);
    if (previous) {
      if (previous.normalized !== normalized) fail("conflict");
      return JSON.parse(String(previous.payload)) as ExperimentalReservation;
    }
    const availability = snapshot(database, input.functionId, input);
    let seats: ReservationSeat[];
    if (availability.function.scenario === "race") {
      // DEFECTO EDUCATIVO ACOTADO: usa el ticket previo sin volver a comprobar
      // ocupación/exclusividad. Cada confirmación se inserta, nunca sustituye otra.
      seats = validatedSeats(database, input);
    } else {
      if (input.validationId !== undefined) fail("conflict");
      seats = requestedSeats(availability, input);
      const selected = availability.seats.filter((seat) => input.seatIds.includes(seat.id));
      if (selected.some((seat) => seat.occupied || seat.blocked ||
        (availability.function.scenario === "stuck" && !seat.ownedByCurrentFlow))) fail("conflict");
    }
    if (input.paymentResult === "failure") fail("payment");
    const reservation: ExperimentalReservation = {
      id: randomUUID(), user: input.user, name: `Usuario ${input.user}`, functionId: input.functionId,
      scenario: availability.function.scenario, seats, totalCents: seats.reduce((sum, seat) => sum + seat.priceCents, 0),
      currency: "USD", method: input.paymentMethod, status: "confirmed",
    };
    database.prepare("INSERT INTO experimental_reservations (requestId,id,normalized,validationId,payload) VALUES (?,?,?,?,?)")
      .run(input.requestId, reservation.id, normalized, input.validationId ?? null, JSON.stringify(reservation));
    const confirm = database.prepare("INSERT INTO experimental_confirmations (reservationId,functionId,seatId) VALUES (?,?,?)");
    const clearOwn = database.prepare("UPDATE experimental_seats SET holdUser = NULL, holdFlow = NULL WHERE functionId = ? AND id = ? AND holdUser = ? AND holdFlow = ?");
    for (const seat of seats) {
      confirm.run(reservation.id, input.functionId, seat.id);
      clearOwn.run(input.functionId, seat.id, input.user, input.flowId);
    }
    database.prepare("UPDATE experimental_functions SET revision = revision + 1 WHERE id = ?").run(input.functionId);
    return reservation;
  }));
}
