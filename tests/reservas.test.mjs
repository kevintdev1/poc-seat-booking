import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { after, before, test } from "node:test";
import { localDate } from "./helpers/dates.mjs";
import { api, futureShowtimeIds, startIsolatedServer } from "./helpers/isolated-server.mjs";

let server;
let showtimeIds;
before(async () => {
  server = await startIsolatedServer();
  showtimeIds = [
    ...await futureShowtimeIds(server, 4, localDate(1)),
    ...await futureShowtimeIds(server, 5, localDate(2)),
    ...await futureShowtimeIds(server, 6, localDate(3)),
  ];
});
after(async () => { await server?.stop(); });

const seatsOf = async (showtimeId, cookie) => (await api(server, `/api/funciones/${showtimeId}/asientos`, { cookie })).body.seats;
const available = async (showtimeId, type) =>
  (await seatsOf(showtimeId)).filter((seat) => seat.status === "disponible" && (!type || seat.type === type));
const hold = (showtimeId, seatId, cookie) =>
  api(server, `/api/funciones/${showtimeId}/bloqueos`, { method: "POST", body: { seatId }, cookie });
const pay = (showtimeId, cookie, paymentMethod = "digital", simulatedResult = "aprobado") =>
  api(server, "/api/reservas", { method: "POST", body: { showtimeId, paymentMethod, simulatedResult }, cookie });
const page = async (path, cookie) => {
  const response = await fetch(`${server.url}${path}`, { headers: cookie ? { cookie } : {}, redirect: "manual" });
  return { status: response.status, html: await response.text() };
};

function withDatabase(work) {
  const database = new DatabaseSync(server.databasePath);
  try { return work(database); } finally { database.close(); }
}

const confirmedCount = (showtimeId, seatId) => withDatabase((database) => database.prepare(
  `SELECT count(*) AS n FROM reservation_seats rs JOIN reservations rv ON rv.id = rs.reservation_id
   WHERE rv.showtime_id = ? AND rs.seat_id = ? AND rv.status = 'confirmada'`,
).get(showtimeId, seatId).n);

const money = (cents) => `$${(cents / 100).toFixed(2).replace(".", ",")}`;

test("RF-015 a RF-017, RF-021, RN-004: resumen, pago digital aprobado y asientos ocupados", { timeout: 30_000 }, async () => {
  const showtimeId = showtimeIds[0];
  const [standard] = await available(showtimeId, "estandar");
  const [preferred] = await available(showtimeId, "preferencial");
  const { cookie } = await hold(showtimeId, standard.id);
  await hold(showtimeId, preferred.id, cookie);
  const totalCents = standard.priceCents + preferred.priceCents;

  const summary = await page(`/funciones/${showtimeId}/compra`, cookie);
  assert.equal(summary.status, 200);
  assert.ok(summary.html.includes(`Fila ${standard.row}, asiento ${standard.number}`));
  assert.ok(summary.html.includes(money(totalCents)), "RF-016: total con recargo preferencial");
  assert.match(summary.html, /Modalidad de pago/u);

  const paid = await pay(showtimeId, cookie);
  assert.equal(paid.status, 201);
  assert.match(paid.body.code, /^CS-[A-Z0-9]{6}$/u);
  assert.equal(paid.body.status, "confirmada");

  for (const seat of [standard, preferred]) {
    assert.equal((await seatsOf(showtimeId)).find((item) => item.id === seat.id).status, "ocupado");
  }
  const receipt = await page(`/reservas/${paid.body.code}`, cookie);
  assert.equal(receipt.status, 200);
  assert.match(receipt.html, /Compra confirmada/u);
  assert.ok(receipt.html.includes(paid.body.code));
  assert.ok(receipt.html.includes(money(totalCents)));
  assert.equal((await page(`/reservas/${paid.body.code}`)).status, 404, "RNF-004: otra sesión no ve la reserva");
  assert.match((await page(`/funciones/${showtimeId}/compra`, cookie)).html, /No tienes asientos seleccionados/u);
});

test("RF-026 y RF-027: un pago rechazado no ocupa asientos y permite reintentar", { timeout: 30_000 }, async () => {
  const showtimeId = showtimeIds[1];
  const [seat] = await available(showtimeId);
  const { cookie } = await hold(showtimeId, seat.id);
  assert.match((await page(`/funciones/${showtimeId}/compra`, cookie)).html, /Modalidad de pago/u);

  const rejected = await pay(showtimeId, cookie, "digital", "rechazado");
  assert.equal(rejected.status, 201);
  assert.equal(rejected.body.status, "pago_rechazado");
  assert.equal(confirmedCount(showtimeId, seat.id), 0);
  assert.equal((await seatsOf(showtimeId, cookie)).find((item) => item.id === seat.id).status, "seleccionado");
  const receipt = await page(`/reservas/${rejected.body.code}`, cookie);
  assert.match(receipt.html, /El pago fue rechazado/u);
  assert.match(receipt.html, /Intentar de nuevo/u);
  // "Intentar de nuevo" vuelve a abrir el pago: tras un intento de pago no cuenta como abandono.
  assert.match((await page(`/funciones/${showtimeId}/compra`, cookie)).html, /Modalidad de pago/u);

  const retried = await pay(showtimeId, cookie);
  assert.equal(retried.body.status, "confirmada");
  assert.equal(confirmedCount(showtimeId, seat.id), 1);
});

test("RF-024: el pago en caja confirma la reserva con pago pendiente", { timeout: 30_000 }, async () => {
  const showtimeId = showtimeIds[1];
  const [seat] = await available(showtimeId);
  const { cookie } = await hold(showtimeId, seat.id);
  const paid = await pay(showtimeId, cookie, "caja");
  assert.equal(paid.body.status, "confirmada");
  const receipt = await page(`/reservas/${paid.body.code}`, cookie);
  assert.match(receipt.html, /Reserva confirmada/u);
  assert.match(receipt.html, /en la caja del cine/u);
});

test("RF-022: entradas inválidas y selección vacía o quitada", { timeout: 30_000 }, async () => {
  const showtimeId = showtimeIds[2];
  assert.equal((await api(server, "/api/reservas", { method: "POST", body: { showtimeId } })).status, 400);
  assert.equal((await pay(showtimeId, undefined, "tarjeta")).status, 400);
  assert.deepEqual((await pay(showtimeId)).body, { error: "seleccion_vacia" });

  const [seat] = await available(showtimeId);
  const { cookie } = await hold(showtimeId, seat.id);
  assert.equal((await pay(999_999, cookie)).status, 404);

  // Los bloqueos no caducan: la única forma de vaciar la selección es quitarla.
  await api(server, `/api/funciones/${showtimeId}/bloqueos`, { method: "DELETE", cookie });
  const removed = await pay(showtimeId, cookie);
  assert.equal(removed.status, 409);
  assert.deepEqual(removed.body, { error: "seleccion_vacia" });
});

test("ESCENARIO ACORDADO (EP-02): quien paga después también compra el mismo asiento", { timeout: 30_000 }, async () => {
  const showtimeId = showtimeIds[2];
  const [seat] = await available(showtimeId);
  const first = await hold(showtimeId, seat.id);
  const second = await hold(showtimeId, seat.id);
  assert.equal((await pay(showtimeId, first.cookie)).body.status, "confirmada");

  // A ya compró. B sigue viendo el asiento en su resumen y paga: no se vuelve a comprobar.
  const summary = await page(`/funciones/${showtimeId}/compra`, second.cookie);
  assert.ok(summary.html.includes(`Fila ${seat.row}, asiento ${seat.number}`), "El resumen de B sigue ofreciendo el asiento vendido");
  const late = await pay(showtimeId, second.cookie);
  assert.equal(late.status, 201, "Vulnerabilidad acordada: al pagar no se vuelve a comprobar la disponibilidad");
  assert.equal(late.body.status, "confirmada");
  assert.equal(confirmedCount(showtimeId, seat.id), 2, "El mismo asiento queda vendido dos veces");
});

test("ESCENARIO ACORDADO (EP-02): dos pagos a la vez también venden el mismo asiento", { timeout: 30_000 }, async () => {
  const showtimeId = showtimeIds[2];
  const [seat] = await available(showtimeId);
  const first = await hold(showtimeId, seat.id);
  const second = await hold(showtimeId, seat.id);
  const [paidFirst, paidSecond] = await Promise.all([pay(showtimeId, first.cookie), pay(showtimeId, second.cookie)]);
  assert.equal(paidFirst.body.status, "confirmada");
  assert.equal(paidSecond.body.status, "confirmada", "Vulnerabilidad acordada: comprobar, esperar el pago y escribir");
  assert.equal(confirmedCount(showtimeId, seat.id), 2, "El mismo asiento queda vendido dos veces");
});
