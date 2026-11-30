import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, rename } from "node:fs/promises";
import test from "node:test";
import { availabilityStream, cinemaFixture } from "./helpers/cinema-server.mjs";

const request = (functionId, seatIds, overrides = {}) => ({
  requestId: randomUUID(), user: "A", functionId, seatIds,
  paymentMethod: "digital", paymentResult: "success", ...overrides,
});
const keys = (value, expected) => assert.deepEqual(Object.keys(value).sort(), expected.split(" ").sort());

test("CinemaSeat: catálogo, integridad, pagos, repetición, SSE y persistencia por HTTP", { timeout: 120_000 }, async (t) => {
  const fixture = await cinemaFixture(t);
  const catalog = await fixture.json("");
  keys(catalog, "movies functions");
  assert.equal(catalog.movies.length, 13);
  assert.equal(new Set(catalog.movies.map((movie) => movie.id)).size, 13);
  assert.equal(catalog.functions.length, 52);
  assert.equal(new Set(catalog.functions.map((f) => f.id)).size, 52);
  const originalIds = ["orbita-de-papel", "el-faro-azul", "ultimo-tranvia"];
  assert.equal(catalog.movies.filter((movie) => originalIds.includes(movie.id)).length, 3);
  assert.equal(catalog.movies.filter((movie) => !originalIds.includes(movie.id)).length, 10);
  assert.equal(new Set(catalog.functions.map((f) => f.date)).size, 2);
  assert.deepEqual(new Set(catalog.functions.map((f) => f.format)), new Set(["2D", "3D"]));
  for (const movie of catalog.movies) {
    if (originalIds.includes(movie.id)) {
      keys(movie, "id title synopsis genre durationMinutes classification");
    } else {
      keys(movie, "id title synopsis genre durationMinutes classification posterUrl sourceUrl sourceCheckedAt");
      assert.match(movie.posterUrl, /^\/(?!\/)[^?#]+\.(?:jpg|jpeg|png|webp)$/i);
      assert.ok(!movie.posterUrl.split("/").includes(".."));
      assert.equal(new URL(movie.sourceUrl).protocol, "https:");
      assert.match(movie.sourceCheckedAt, /^\d{4}-\d{2}-\d{2}(?:T.*)?$/);
      assert.ok(Number.isFinite(Date.parse(movie.sourceCheckedAt)));
    }
    assert.ok(Number.isInteger(movie.durationMinutes) && movie.durationMinutes > 0);
    assert.ok(catalog.functions.some((f) => f.movieId === movie.id));
  }
  for (const f of catalog.functions) {
    keys(f, "id movieId date time roomName format basePriceCents currency availableSeats");
    assert.match(f.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(new Date(`${f.date}T00:00:00Z`).toISOString().slice(0, 10), f.date);
    assert.match(f.time, /^(?:[01]\d|2[0-3]):[0-5]\d$/);
    assert.equal(f.currency, "USD");
    assert.equal(f.availableSeats, 36);
    const detail = await fixture.json(`/functions/${f.id}`);
    keys(detail, "function seats revision");
    assert.deepEqual(detail.function, f);
    assert.equal(detail.revision, 0);
    assert.equal(detail.seats.length, 36);
    assert.equal(new Set(detail.seats.map((s) => s.id)).size, 36);
    assert.deepEqual([...new Set(detail.seats.map((s) => s.row))], ["A", "B", "C", "D", "E", "F"]);
    for (const seat of detail.seats) {
      keys(seat, "id row number kind priceCents occupied");
      assert.ok(seat.number >= 1 && seat.number <= 6);
      assert.equal(seat.occupied, false);
      assert.ok(["standard", "premium"].includes(seat.kind));
      assert.equal(f.basePriceCents, f.format === "2D" ? 800 : 1000);
      assert.equal(seat.priceCents, f.basePriceCents + (seat.kind === "premium" ? 300 : 0));
    }
    assert.equal(new Set(detail.seats.map((s) => s.kind)).size, 2);
  }
  const id = catalog.functions[0].id;
  const detailPath = `/functions/${id}`;
  const initial = await fixture.json(detailPath);
  const [s1, s2, s3, s4, s5, s6] = initial.seats.map((s) => s.id);
  const premium = initial.seats.find((s) => s.kind === "premium").id;
  await t.test("400: JSON, claves exactas, tipos, UUID y selección", async () => {
    const valid = request(id, [s1]);
    const invalid = ["{", null, [], {}, { ...valid, priceCents: 1 },
      { ...valid, requestId: "no-uuid" }, { ...valid, user: "C" },
      { ...valid, functionId: " " }, { ...valid, functionId: 2 },
      { ...valid, seatIds: [] }, { ...valid, seatIds: [s1, s1] },
      { ...valid, seatIds: [1] }, { ...valid, seatIds: [" "] },
      { ...valid, seatIds: s1 }, { ...valid, paymentMethod: "card" },
      { ...valid, paymentResult: true }];
    for (const key of Object.keys(valid)) {
      const missing = { ...valid }; delete missing[key]; invalid.push(missing);
    }
    for (const body of invalid) {
      await fixture.json("/purchases", 400, body === null ? "null" : body);
      assert.deepEqual(await fixture.json(detailPath), initial);
    }
  });
  await t.test("404: función/asiento ajeno; fallo no modifica revisión ni selección", async () => {
    await fixture.json("/functions/inexistente", 404);
    await fixture.json("/functions/inexistente/events", 404);
    await fixture.json("/purchases", 404, request("inexistente", [s1]));
    await fixture.json("/purchases", 404, request(id, [s1, "ajeno"]));
    const other = await fixture.json(`/functions/${catalog.functions[1].id}`);
    await fixture.json("/purchases", 404, request(id, [other.seats[0].id]));
    for (const paymentMethod of ["digital", "cash"]) {
      await fixture.json("/purchases", 422, request(id, [s1, premium], { paymentMethod, paymentResult: "failure" }));
      assert.deepEqual(await fixture.json(detailPath), initial);
    }
  });
  let confirmed;
  let confirmedRequest;
  await t.test("201: total del servidor, instantánea y repetición normalizada sin nueva revisión", async () => {
    confirmedRequest = request(id, [premium, s1]);
    confirmed = await fixture.json("/purchases", 201, confirmedRequest);
    keys(confirmed, "id user name functionId seats totalCents currency method status");
    assert.equal(confirmed.user, "A"); assert.equal(confirmed.name, "Usuario A");
    assert.equal(confirmed.functionId, id); assert.equal(confirmed.status, "confirmed");
    assert.equal(confirmed.method, "digital"); assert.equal(confirmed.currency, "USD");
    assert.equal(confirmed.totalCents, initial.seats.filter((s) => [premium, s1].includes(s.id)).reduce((sum, s) => sum + s.priceCents, 0));
    for (const seat of confirmed.seats) keys(seat, "id row number kind priceCents");
    const after = await fixture.json(detailPath);
    assert.equal(after.revision, 1); assert.equal(after.function.availableSeats, 34);
    const repeats = await Promise.all([1, 2].map(() => fixture.json("/purchases", 201, { ...confirmedRequest, seatIds: [s1, premium] })));
    for (const repeat of repeats) assert.deepEqual(repeat, confirmed);
    assert.deepEqual(await fixture.json(detailPath), after);
    for (const change of [{ user: "B" }, { seatIds: [s2] }, { functionId: "otra" }, { paymentMethod: "cash" }, { paymentResult: "failure" }]) {
      await fixture.json("/purchases", 409, { ...confirmedRequest, ...change });
      assert.deepEqual(await fixture.json(detailPath), after);
    }
    await fixture.json("/purchases", 409, request(id, [s1, s2], { paymentResult: "failure" }));
    assert.deepEqual(await fixture.json(detailPath), after);
  });
  await t.test("SSE: instantánea inicial, revisión persistida y cierre por cancelación/abort", async () => {
    const stream = await availabilityStream(fixture, id);
    try {
      assert.deepEqual(await stream.next(), { event: "availability", data: await fixture.json(detailPath) });
      const cashRequest = request(id, [s2], { user: "B", paymentMethod: "cash" });
      const [cash, duplicate] = await Promise.all([1, 2].map(() => fixture.json("/purchases", 201, cashRequest)));
      assert.deepEqual(duplicate, cash);
      assert.equal(cash.name, "Usuario B"); assert.equal(cash.method, "cash");
      assert.deepEqual(await stream.next(), { event: "availability", data: await fixture.json(detailPath) });
    } finally { await stream.cancel(); stream.abort(); }
    const reconnect = await availabilityStream(fixture, id);
    assert.equal((await reconnect.next()).data.revision, 2);
    reconnect.abort();
    await assert.rejects(reconnect.next());
    assert.equal((await fixture.json(detailPath)).revision, 2);
  });
  await t.test("A/B concurrentes: un ganador, sin asientos parciales", async () => {
    const before = await fixture.json(detailPath);
    const bodies = [request(id, [s3, s4]), request(id, [s3, s5], { user: "B" })];
    const responses = await Promise.all(bodies.map((body) => fetch(`${fixture.server.url}/api/cinema/purchases`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10_000),
    })));
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
    for (const response of responses) {
      assert.equal(response.headers.get("content-type"), "application/json");
      assert.equal(response.headers.get("cache-control"), "no-store");
      const value = await response.json();
      if (response.status === 409) keys(value, "error");
    }
    const winner = responses.findIndex((r) => r.status === 201);
    const after = await fixture.json(detailPath);
    assert.equal(after.revision, before.revision + 1);
    assert.equal(after.function.availableSeats, before.function.availableSeats - 2);
    for (const seatId of bodies[winner].seatIds) assert.equal(after.seats.find((s) => s.id === seatId).occupied, true);
    const loserOnly = winner === 0 ? s5 : s4;
    assert.equal(after.seats.find((s) => s.id === loserOnly).occupied, false);
    await fixture.json("/purchases", 201, request(id, [loserOnly, s6]));
    assert.equal((await fixture.json("")).functions.find((f) => f.id === id).availableSeats, 29);
  });
  await t.test("sin máximo comercial: toda la sala y función agotada aún consultable", async () => {
    const otherId = catalog.functions.find((f) => f.format === "3D" && f.id !== id).id;
    const before = await fixture.json(`/functions/${otherId}`);
    const reservation = await fixture.json("/purchases", 201, request(otherId, before.seats.map((s) => s.id), { paymentMethod: "cash" }));
    assert.equal(reservation.seats.length, 36);
    assert.equal(reservation.totalCents, before.seats.reduce((sum, s) => sum + s.priceCents, 0));
    const after = await fixture.json(`/functions/${otherId}`);
    assert.equal(after.function.availableSeats, 0);
    assert.equal(after.revision, 1);
    assert.ok(after.seats.every((s) => s.occupied));
    assert.equal((await fixture.json("")).functions.find((f) => f.id === otherId).availableSeats, 0);
    await fixture.json("/purchases", 409, request(otherId, [before.seats[0].id]));
    assert.deepEqual(await fixture.json(`/functions/${otherId}`), after);
  });
  await t.test("reinicio: conserva IDs, ocupación, revisión y clave de repetición", async () => {
    const before = await fixture.json(detailPath);
    const catalogBefore = await fixture.json("");
    await fixture.restart();
    assert.deepEqual(await fixture.json(detailPath), before);
    assert.deepEqual(await fixture.json(""), catalogBefore);
    assert.deepEqual(await fixture.json("/purchases", 201, confirmedRequest), confirmed);
    assert.deepEqual(await fixture.json(detailPath), before);
  });
  await t.test("SSE: avería posterior emite unavailable y cierra", async () => {
    const stream = await availabilityStream(fixture, id);
    try {
      await stream.next();
      await rename(fixture.databasePath, `${fixture.databasePath}.saved`);
      await mkdir(fixture.databasePath);
      assert.deepEqual(await stream.next(), { event: "unavailable", data: { error: "Disponibilidad no disponible" } });
      assert.equal(await stream.next(), null);
    } finally { await stream.cancel(); stream.abort(); }
  });
});

test("CinemaSeat: infraestructura no disponible usa 503 sanitizado en todas las rutas", { timeout: 60_000 }, async (t) => {
  const fixture = await cinemaFixture(t, true);
  for (const path of ["", "/functions/demo", "/functions/demo/events"]) await fixture.json(path, 503);
  await fixture.json("/purchases", 503, request("demo", ["asiento"]));
  await fixture.json("/purchases", 400, { precio: 0 });
});
