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
  const { seats } = response.body;
  assert.deepEqual(Object.keys(response.body).sort(), ["seats", "seatsPerRow", "showtimeId"]);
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

test("RF-011 y RF-012: bloquear, ver como propio y quitar", async () => {
  const showtimeId = showtimeIds[0];
  const seat = await firstAvailable(showtimeId);
  const created = await hold(showtimeId, seat.id);
  assert.equal(created.status, 201);
  assert.match(created.setCookie, /cinemaseat_sesion=[0-9a-f-]{36}; Path=\/; HttpOnly; SameSite=lax/iu);
  assert.deepEqual(created.body, { seatId: seat.id }, "Sin hora de vencimiento: el bloqueo no caduca");

  const mine = await seatsOf(showtimeId, created.cookie);
  assert.equal(mine.seats.find((item) => item.id === seat.id).status, "seleccionado");
  assert.equal(await statusOf(showtimeId, seat.id), "ocupado", "Supuesto IA: otra sesión lo ve ocupado");

  const removed = await api(server, `/api/funciones/${showtimeId}/bloqueos?seatId=${seat.id}`, { method: "DELETE", cookie: created.cookie });
  assert.equal(removed.status, 204);
  assert.equal(await statusOf(showtimeId, seat.id), "disponible");

  const second = await firstAvailable(showtimeId, 1);
  await hold(showtimeId, second.id, created.cookie);
  await api(server, `/api/funciones/${showtimeId}/bloqueos`, { method: "DELETE", cookie: created.cookie });
  assert.equal(await statusOf(showtimeId, second.id), "disponible", "Quitar toda la selección");
});

test("ESCENARIO ACORDADO (EP-01, RF-014): un bloqueo abandonado no caduca nunca", async () => {
  const showtimeId = showtimeIds[0];
  const seat = await firstAvailable(showtimeId);
  const { cookie } = await hold(showtimeId, seat.id);
  const stored = () => withDatabase((database) => database.prepare("SELECT expires_at AS vence FROM seat_holds WHERE seat_id = ? AND showtime_id = ?")
    .get(seat.id, showtimeId).vence);
  assert.equal(stored(), "nunca");

  // Aunque el registro tuviera una fecha pasada, el tiempo no libera el asiento.
  withDatabase((database) => database.prepare("UPDATE seat_holds SET expires_at = ? WHERE seat_id = ?")
    .run("2000-01-01T00:00:00.000Z", seat.id));
  assert.equal(await statusOf(showtimeId, seat.id), "ocupado", "Otra persona sigue viéndolo ocupado");
  assert.equal(await statusOf(showtimeId, seat.id, cookie), "seleccionado", "Quien abandonó puede continuar");
  const resumed = await (await fetch(`${server.url}/funciones/${showtimeId}/compra`, { headers: { cookie } })).text();
  assert.ok(resumed.includes(`Fila ${seat.row}, asiento ${seat.number}`), "Mientras no salga del pago, el asiento sigue siendo suyo");
  const withoutCookie = await getHtml(server, `/funciones/${showtimeId}/compra`);
  assert.match(withoutCookie.html, /No tienes asientos seleccionados/u, "Sin su cookie (navegador cerrado) ya no los recupera");

  // Solo quitarlo lo libera; sin esto el bloqueo afectaría a las pruebas siguientes.
  await api(server, `/api/funciones/${showtimeId}/bloqueos`, { method: "DELETE", cookie });
  assert.equal(await statusOf(showtimeId, seat.id), "disponible");
});

test("ESCENARIO ACORDADO (EP-01): quien sale del pago y vuelve a entrar encuentra sus asientos bloqueados", async () => {
  const [showtimeId] = await futureShowtimeIds(server, 3, localDate(1));
  const seat = await firstAvailable(showtimeId);
  const { cookie } = await hold(showtimeId, seat.id);
  const visit = async (path) => (await fetch(`${server.url}${path}`, { headers: { cookie } })).text();

  assert.match(await visit(`/funciones/${showtimeId}/compra`), /Modalidad de pago/u, "La primera entrada al pago funciona");
  assert.equal(await statusOf(showtimeId, seat.id, cookie), "seleccionado");

  // Sale del proceso de compra (vuelve al mapa) sin pagar.
  assert.match(await visit(`/funciones/${showtimeId}`), /Saliste del proceso de compra/u);
  assert.equal(await statusOf(showtimeId, seat.id, cookie), "ocupado", "Su propio asiento ya no es suyo");
  assert.equal(await statusOf(showtimeId, seat.id), "ocupado", "Sigue bloqueado para los demás");

  await api(server, `/api/funciones/${showtimeId}/bloqueos?seatId=${seat.id}`, { method: "DELETE", cookie });
  assert.equal(await statusOf(showtimeId, seat.id), "ocupado", "No puede quitarlo");
  const paid = await api(server, "/api/reservas", { method: "POST", body: { showtimeId, paymentMethod: "digital" }, cookie });
  assert.equal(paid.status, 409);
  assert.deepEqual(paid.body, { error: "proceso_abandonado" });
  const again = await visit(`/funciones/${showtimeId}/compra`);
  assert.match(again, /Saliste del proceso de compra/u);
  assert.doesNotMatch(again, /Modalidad de pago/u, "No puede continuar la compra");
  assert.equal(withDatabase((database) => database.prepare("SELECT status FROM seat_holds WHERE seat_id = ? AND showtime_id = ?")
    .get(seat.id, showtimeId).status), "abandonado");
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
