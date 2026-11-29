import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { after, before, test } from "node:test";
import { localDate } from "./helpers/dates.mjs";
import { api, futureShowtimeIds, getHtml, startIsolatedServer } from "./helpers/isolated-server.mjs";

let server;
let showtimeIds;
before(async () => {
  server = await startIsolatedServer();
  showtimeIds = await futureShowtimeIds(server, 1, localDate(1));
});
after(async () => { await server?.stop(); });

const seatsOf = async (showtimeId, cookie) => (await api(server, `/api/funciones/${showtimeId}/asientos`, { cookie })).body;
const statusOf = async (showtimeId, seatId, cookie) =>
  (await seatsOf(showtimeId, cookie)).seats.find((seat) => seat.id === seatId).status;
const firstAvailable = async (showtimeId, skip = 0) =>
  (await seatsOf(showtimeId)).seats.filter((seat) => seat.status === "disponible")[skip];
const hold = (showtimeId, seatId, cookie) =>
  api(server, `/api/funciones/${showtimeId}/bloqueos`, { method: "POST", body: { seatId }, cookie });

function withDatabase(work) {
  const database = new DatabaseSync(server.databasePath);
  try { return work(database); } finally { database.close(); }
}

test("RF-009 y RF-010: el mapa lista cada asiento con precio y estado, sin caché", async () => {
  const response = await api(server, `/api/funciones/${showtimeIds[0]}/asientos`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const { seats, holdExpiresAt } = response.body;
  assert.equal(holdExpiresAt, null);
  assert.ok(seats.length >= 48);
  assert.ok(seats.some((seat) => seat.status === "ocupado"), "Hay ocupados de demostración");
  assert.ok(seats.some((seat) => seat.status === "disponible"));
  const standard = seats.find((seat) => seat.type === "estandar");
  const preferred = seats.find((seat) => seat.type === "preferencial");
  assert.equal(preferred.priceCents - standard.priceCents, 200, "RN-005: recargo preferencial");

  const page = await getHtml(server, `/funciones/${showtimeIds[0]}`);
  assert.match(page.html, /Elige tus asientos/u);
  assert.match(page.html, /aria-label="Fila A, asiento 1, /u);
});

test("RF-011, RF-012 y RF-014: bloquear, ver como propio, quitar y liberar", async () => {
  const showtimeId = showtimeIds[0];
  const seat = await firstAvailable(showtimeId);
  const created = await hold(showtimeId, seat.id);
  assert.equal(created.status, 201);
  assert.match(created.setCookie, /cinemaseat_sesion=[0-9a-f-]{36}; Path=\/; HttpOnly; SameSite=lax/iu);
  const minutes = (Date.parse(created.body.expiresAt) - Date.now()) / 60_000;
  assert.ok(minutes > 9 && minutes <= 10, `TTL de 10 minutos (${minutes})`);

  const mine = await seatsOf(showtimeId, created.cookie);
  assert.equal(mine.seats.find((item) => item.id === seat.id).status, "seleccionado");
  assert.equal(mine.holdExpiresAt, created.body.expiresAt);
  assert.equal(await statusOf(showtimeId, seat.id), "ocupado", "Supuesto IA: otra sesión lo ve ocupado");

  const removed = await api(server, `/api/funciones/${showtimeId}/bloqueos?seatId=${seat.id}`, { method: "DELETE", cookie: created.cookie });
  assert.equal(removed.status, 204);
  assert.equal(await statusOf(showtimeId, seat.id), "disponible");

  const second = await firstAvailable(showtimeId, 1);
  await hold(showtimeId, second.id, created.cookie);
  await api(server, `/api/funciones/${showtimeId}/bloqueos`, { method: "DELETE", cookie: created.cookie });
  assert.equal(await statusOf(showtimeId, second.id), "disponible", "Quitar toda la selección");
});

test("RF-014: el bloqueo vencido se libera automáticamente", async () => {
  const showtimeId = showtimeIds[0];
  const seat = await firstAvailable(showtimeId);
  const { cookie } = await hold(showtimeId, seat.id);
  withDatabase((database) => database.prepare("UPDATE seat_holds SET expires_at = ? WHERE seat_id = ?")
    .run(new Date(Date.now() - 1000).toISOString(), seat.id));
  assert.equal(await statusOf(showtimeId, seat.id), "disponible");
  assert.equal((await seatsOf(showtimeId, cookie)).holdExpiresAt, null);
});

test("RN-001 y RN-002: no se bloquean asientos ocupados, ajenos a la sala ni de funciones iniciadas", async () => {
  const showtimeId = showtimeIds[0];
  const { seats } = await seatsOf(showtimeId);
  const occupied = seats.find((seat) => seat.status === "ocupado");
  assert.deepEqual((await hold(showtimeId, occupied.id)).body, { error: "asiento_ocupado" });
  assert.equal((await hold(showtimeId, occupied.id)).status, 409);
  assert.equal((await hold(showtimeId, "abc")).status, 400);
  assert.equal((await hold(999_999, seats[0].id)).status, 404);
  assert.equal((await api(server, "/api/funciones/999999/asientos")).status, 404);

  const otherRoomSeat = withDatabase((database) => database.prepare(
    "SELECT st.id FROM seats st JOIN showtimes s ON s.id = ? WHERE st.room_id <> s.room_id LIMIT 1",
  ).get(showtimeId)).id;
  assert.deepEqual((await hold(showtimeId, otherRoomSeat)).body, { error: "asiento_no_encontrado" });

  const [started] = await futureShowtimeIds(server, 2, localDate(1));
  withDatabase((database) => database.prepare("UPDATE showtimes SET starts_at = ? WHERE id = ?")
    .run(`${localDate(-1)} 12:00`, started));
  const late = await hold(started, (await seatsOf(started)).seats[0].id);
  assert.equal(late.status, 409);
  assert.deepEqual(late.body, { error: "funcion_no_disponible" });
});

test("ESCENARIO ACORDADO (reserva simultánea): dos sesiones pueden bloquear el mismo asiento", async () => {
  const showtimeId = showtimeIds[0];
  const seat = await firstAvailable(showtimeId);
  const first = await hold(showtimeId, seat.id);
  // La segunda sesión no ha refrescado su mapa: lo sigue viendo disponible y lo pide.
  const second = await hold(showtimeId, seat.id);
  assert.equal(first.status, 201);
  assert.equal(second.status, 201, "Vulnerabilidad acordada: no se comprueban bloqueos ajenos al escribir");
  assert.notEqual(first.cookie, second.cookie);
  assert.equal(await statusOf(showtimeId, seat.id, first.cookie), "seleccionado");
  assert.equal(await statusOf(showtimeId, seat.id, second.cookie), "seleccionado");
});
