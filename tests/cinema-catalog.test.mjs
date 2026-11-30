import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { cinemaFixture } from "./helpers/cinema-server.mjs";

const originalIds = new Set(["orbita-de-papel", "el-faro-azul", "ultimo-tranvia"]);

test("CinemaSeat: cargas de catálogo repetidas y reinicio no duplican ni reinician ocupación nueva", { timeout: 60_000 }, async (t) => {
  const fixture = await cinemaFixture(t);
  const catalogs = await Promise.all([1, 2, 3].map(() => fixture.json("")));
  for (const catalog of catalogs) {
    assert.deepEqual(catalog, catalogs[0]);
    assert.equal(catalog.movies.length, 13);
    assert.equal(new Set(catalog.movies.map((movie) => movie.id)).size, 13);
    assert.equal(catalog.functions.length, 52);
    assert.equal(new Set(catalog.functions.map((f) => f.id)).size, 52);
  }
  const newFunction = catalogs[0].functions.find((f) => !originalIds.has(f.movieId));
  assert.ok(newFunction);
  const path = `/functions/${newFunction.id}`;
  const initial = await fixture.json(path);
  assert.equal(initial.revision, 0);
  assert.equal(initial.seats.length, 36);
  const request = {
    requestId: randomUUID(), user: "B", functionId: newFunction.id,
    seatIds: [initial.seats[0].id], paymentMethod: "cash", paymentResult: "success",
  };
  const purchase = await fixture.json("/purchases", 201, request);
  const after = await fixture.json(path);
  assert.equal(after.revision, 1);
  assert.equal(after.function.availableSeats, 35);
  assert.equal(after.seats.filter((seat) => seat.occupied).length, 1);
  const expected = await fixture.json("");
  for (let repeat = 0; repeat < 3; repeat += 1) assert.deepEqual(await fixture.json(""), expected);
  await fixture.restart();
  assert.deepEqual(await fixture.json(""), expected);
  assert.deepEqual(await fixture.json(path), after);
  assert.deepEqual(await fixture.json("/purchases", 201, request), purchase);
  assert.deepEqual(await fixture.json(path), after);
});
