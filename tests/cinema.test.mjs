import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { availabilityStream, cinemaFixture } from "./helpers/cinema-server.mjs";

// Sustituye explícitamente las expectativas históricas de 13 películas y exclusividad
// universal: S3/S4 autorizan bloqueo abandonado y doble confirmación SOLO en race.
const selection = (functionId, seatIds, overrides = {}) => ({ user: "A", flowId: randomUUID(), functionId, seatIds, ...overrides });
const purchase = (input, overrides = {}) => ({ ...input, requestId: randomUUID(), paymentMethod: "digital", paymentResult: "success", ...overrides });
const context = (input) => `?user=${input.user}&flowId=${input.flowId}`;
async function setup(t, scenario) {
  const fixture = await cinemaFixture(t);
  const catalog = await fixture.json(`?scenario=${scenario}&catalogSize=10`);
  assert.equal(catalog.scenario, scenario);
  const id = catalog.functions[0].id;
  const detail = await fixture.json(`/functions/${id}`);
  return { fixture, id, detail, seat: detail.seats[0].id };
}

test("S3: selección persistente, modificable solo por su recorrido; abandono sin recuperación A/B", { timeout: 120_000 }, async (t) => {
  const { fixture, id, detail, seat } = await setup(t, "stuck");
  const input = selection(id, [seat]);
  const path = `/functions/${id}`;
  let held = await fixture.json("/selections", 200, input);
  assert.equal(held.seats[0].selected, true);
  assert.equal(held.seats[0].ownedByCurrentFlow, true);
  assert.equal(held.seats[0].occupied, false);
  assert.equal(held.seats[0].selectedBy, "A");
  assert.equal(held.seats[0].blocked, false);
  assert.equal(held.function.availableSeats, 35);
  const stream = await availabilityStream(fixture, id, context(input));
  try {
    const first = (await stream.next()).data;
    assert.deepEqual(first, held);
    assert.ok(!JSON.stringify(first).includes(input.flowId), "SSE no expone tokens");
  } finally { await stream.cancel(); stream.abort(); }
  await fixture.json("/selections", 200, { ...input, seatIds: [detail.seats[1].id] });
  held = await fixture.json("/selections", 200, input);
  assert.equal(held.seats[1].selected, false);
  // Lista vacía permite quitar la selección del recorrido actual, no recuperar otra.
  await fixture.json("/selections", 200, { ...input, seatIds: [] });
  await fixture.json("/selections", 200, input);
  await fixture.restart();
  for (const user of ["A", "B"]) {
    const abandoned = { ...input, user, flowId: randomUUID() };
    const before = await fixture.json(path + context(abandoned));
    assert.equal(before.seats[0].selected, true);
    assert.equal(before.seats[0].blocked, true);
    assert.equal(before.seats[0].occupied, false);
    assert.equal(before.seats[0].ownedByCurrentFlow, false);
    assert.ok(!JSON.stringify(before).includes(input.flowId));
    await fixture.json("/selections", 409, abandoned);
    await fixture.json("/purchases", 409, purchase(abandoned));
    // Quitar el propio conjunto vacío no libera el asiento abandonado.
    await fixture.json("/selections", 200, { ...abandoned, seatIds: [] });
    assert.deepEqual(await fixture.json(path + context(abandoned)), before);
  }
  // Ninguna selección parcial al intentar combinar libre y bloqueado.
  const other = selection(id, [seat, detail.seats[2].id], { user: "B" });
  const before = await fixture.json(path);
  await fixture.json("/selections", 409, other);
  assert.deepEqual(await fixture.json(path), before);
  const active = selection(id, [detail.seats[1].id], { user: "B" });
  await fixture.json("/selections", 200, active);
  const activePurchase = purchase(active);
  for (const paymentMethod of ["digital", "cash"]) {
    const beforePayment = await fixture.json(path);
    await fixture.json("/purchases", 422, { ...activePurchase, paymentMethod, paymentResult: "failure" });
    assert.deepEqual(await fixture.json(path), beforePayment);
  }
  const receipt = await fixture.json("/purchases", 201, activePurchase);
  assert.deepEqual(await fixture.json("/purchases", 201, activePurchase), receipt);
  await fixture.json("/purchases", 409, purchase(active));
  assert.equal(receipt.scenario, "stuck");
  const after = await fixture.json(path);
  assert.equal(after.seats[0].selected, true);
  assert.equal(after.seats[0].occupied, false);
  assert.equal(after.seats[1].occupied, true);
  assert.equal(after.seats[1].confirmationCount, 1);
});

test("S4/S5: validación paralela sin bloqueo, dos confirmaciones persistentes y race sin SSE", { timeout: 120_000 }, async (t) => {
  const { fixture, id, seat } = await setup(t, "race");
  const path = `/functions/${id}`;
  const inputs = [selection(id, [seat]), selection(id, [seat], { user: "B" })];
  const before = await fixture.json(path);
  const tickets = await Promise.all(inputs.map((input) => fixture.json("/validate", 200, input)));
  assert.deepEqual(await fixture.json(path), before, "Validar no selecciona ni bloquea");
  for (let i = 0; i < tickets.length; i++) {
    assert.equal(tickets[i].user, inputs[i].user);
    assert.equal(tickets[i].totalCents, before.seats[0].priceCents);
    assert.equal(tickets[i].currency, "USD");
    assert.deepEqual(tickets[i].seatIds, [seat]);
  }
  const requests = inputs.map((input, i) => purchase(input, { validationId: tickets[i].validationId, paymentMethod: i ? "cash" : "digital" }));
  const otherRace = (await fixture.json("?scenario=race&catalogSize=10")).functions[1].id;
  for (const bad of [purchase(inputs[0]), { ...requests[0], validationId: randomUUID() }, { ...requests[0], flowId: randomUUID() }, { ...requests[0], user: "B" },
    { ...requests[0], functionId: otherRace }, { ...requests[0], seatIds: [before.seats[1].id] }]) {
    await fixture.json("/purchases", 409, bad);
    assert.deepEqual(await fixture.json(path), before);
  }
  for (const paymentMethod of ["digital", "cash"]) {
    await fixture.json("/purchases", 422, { ...requests[0], paymentMethod, paymentResult: "failure" });
    assert.deepEqual(await fixture.json(path), before);
  }
  const receipts = await Promise.all(requests.map((body) => fixture.json("/purchases", 201, body)));
  assert.notEqual(receipts[0].id, receipts[1].id);
  assert.deepEqual(receipts.map((r) => r.user).sort(), ["A", "B"]);
  assert.ok(receipts.every((r) => r.functionId === id && r.seats[0].id === seat && r.scenario === "race"));
  const after = await fixture.json(path);
  assert.equal(after.seats[0].confirmationCount, 2);
  assert.equal(after.seats[0].occupied, true);
  assert.equal(after.function.availableSeats, 35);
  assert.equal(after.revision, 2);
  await fixture.json(`/functions/${id}/events`, 409);
  await fixture.json("/validate", 409, selection(id, [seat]));
  await fixture.restart();
  assert.deepEqual(await fixture.json(path), after);
  for (let i = 0; i < requests.length; i++) assert.deepEqual(await fixture.json("/purchases", 201, requests[i]), receipts[i]);
  await fixture.json("/purchases", 409, { ...requests[0], paymentMethod: "cash" });
  await fixture.json("/purchases", 409, { ...requests[0], requestId: randomUUID() });
  assert.deepEqual(await fixture.json(path), after);
});

test("S5: catálogo conserva exclusividad, atomicidad, pagos, replay y SSE contextual", { timeout: 120_000 }, async (t) => {
  const { fixture, id, detail, seat } = await setup(t, "catalog");
  const path = `/functions/${id}`;
  await fixture.json("/validate", 409, selection(id, [seat]));
  await fixture.json("/purchases", 409, purchase(selection(id, [seat]), { validationId: randomUUID() }));
  for (const paymentMethod of ["digital", "cash"]) {
    await fixture.json("/purchases", 422, purchase(selection(id, [seat]), { paymentMethod, paymentResult: "failure" }));
    assert.deepEqual(await fixture.json(path), detail);
  }
  const inputs = [selection(id, [seat, detail.seats[1].id]), selection(id, [seat, detail.seats[2].id], { user: "B" })];
  const bodies = inputs.map((input) => purchase(input));
  const stream = await availabilityStream(fixture, id);
  try {
    assert.deepEqual((await stream.next()).data, detail);
    const responses = await Promise.all(bodies.map((body) => fetch(`${fixture.server.url}/api/cinema/purchases`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10_000),
    })));
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
    const winner = responses.findIndex((r) => r.status === 201);
    const receipt = await responses[winner].json();
    assert.equal(receipt.totalCents, detail.seats.filter((s) => bodies[winner].seatIds.includes(s.id)).reduce((sum, s) => sum + s.priceCents, 0));
    const after = await fixture.json(path);
    assert.equal(after.function.availableSeats, 34);
    assert.equal(after.seats.filter((s) => s.occupied).length, 2);
    assert.ok(after.seats.every((s) => s.confirmationCount <= 1));
    assert.deepEqual((await stream.next()).data, after);
    assert.deepEqual(await fixture.json("/purchases", 201, { ...bodies[winner], seatIds: [...bodies[winner].seatIds].reverse() }), receipt);
    await fixture.json("/purchases", 409, { ...bodies[winner], user: winner ? "A" : "B" });
  } finally { await stream.cancel(); stream.abort(); }
  const after = await fixture.json(path);
  await fixture.restart();
  assert.deepEqual(await fixture.json(path), after);
});

test("Entrada estricta: tipos/claves/precios/perfiles y errores sin cambios públicos", { timeout: 120_000 }, async (t) => {
  const { fixture, id, detail, seat } = await setup(t, "catalog");
  const valid = purchase(selection(id, [seat]));
  const invalid = ["{", "null", [], {}, { ...valid, totalCents: 1 }, { ...valid, profile: { name: "otro" } },
    { ...valid, requestId: "x" }, { ...valid, flowId: "x" }, { ...valid, user: "C" }, { ...valid, functionId: 2 },
    { ...valid, seatIds: [] }, { ...valid, seatIds: [seat, seat] }, { ...valid, seatIds: [1] }, { ...valid, seatIds: [" "] },
    { ...valid, paymentMethod: "card" }, { ...valid, paymentResult: true }, { ...valid, validationId: 3 }];
  for (const key of Object.keys(valid)) { const body = { ...valid }; delete body[key]; invalid.push(body); }
  for (const body of invalid) {
    await fixture.json("/purchases", 400, body);
    assert.deepEqual(await fixture.json(`/functions/${id}`), detail);
  }
  for (const endpoint of ["/selections", "/validate"]) {
    for (const body of [{ ...selection(id, [seat]), priceCents: 1 }, selection(id, [seat], { flowId: 1 }), selection(id, [seat, seat])]) {
      await fixture.json(endpoint, 400, body);
      assert.deepEqual(await fixture.json(`/functions/${id}`), detail);
    }
  }
  await fixture.json("/functions/inexistente", 404);
  await fixture.json("/functions/inexistente/events", 404);
  await fixture.json("/purchases", 404, { ...valid, functionId: "inexistente" });
  await fixture.json("/purchases", 404, { ...valid, seatIds: ["ajeno"] });
  await fixture.json(`/functions/${id}?user=C&flowId=${randomUUID()}`, 400);
  for (const query of ["?scenario=otro", "?catalogSize=120", "?scenario=race&scenario=stuck", "?databasePath=otro", "?page=1"]) await fixture.json(query, 400);
  assert.deepEqual(await fixture.json(`/functions/${id}`), detail);
});

test("Infraestructura experimental no disponible: 503 sanitizado", { timeout: 60_000 }, async (t) => {
  const fixture = await cinemaFixture(t, true);
  for (const path of ["", "/functions/demo", "/functions/demo/events"]) await fixture.json(path, 503);
  const input = selection("demo", ["asiento"]);
  for (const endpoint of ["/selections", "/validate"]) await fixture.json(endpoint, 503, input);
  await fixture.json("/purchases", 503, purchase(input));
  await fixture.json("/purchases", 400, { precio: 0 });
});
