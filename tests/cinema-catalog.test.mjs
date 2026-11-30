import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { cinemaFixture } from "./helpers/cinema-server.mjs";

// El laboratorio reemplaza el contrato anterior de 13 películas/52 funciones.
test("S2/S5/S6: 10/50 reales únicas, todas las funciones, escenarios separados y sin paginación", { timeout: 120_000 }, async (t) => {
  const fixture = await cinemaFixture(t);
  const idsByScenario = [];
  for (const scenario of ["stuck", "race", "catalog"]) {
    let small;
    for (const size of [10, 50]) {
      const query = `?scenario=${scenario}&catalogSize=${size}`;
      const catalog = await fixture.json(query);
      assert.deepEqual(Object.keys(catalog).sort(), ["catalogSize", "functions", "movies", "scenario"]);
      assert.equal(catalog.scenario, scenario);
      assert.equal(catalog.catalogSize, size);
      assert.equal(catalog.movies.length, size);
      assert.equal(new Set(catalog.movies.map((m) => m.id)).size, size);
      assert.equal(new Set(catalog.movies.map((m) => m.title)).size, size);
      assert.ok(!catalog.movies.some((m) => ["orbita-de-papel", "el-faro-azul", "ultimo-tranvia"].includes(m.id)));
      assert.equal(new Set(catalog.functions.map((f) => f.id)).size, catalog.functions.length);
      assert.ok(catalog.functions.every((f) => f.scenario === scenario && catalog.movies.some((m) => m.id === f.movieId)));
      for (const movie of catalog.movies) {
        assert.ok(catalog.functions.some((f) => f.movieId === movie.id));
        assert.ok(movie.title.trim().length > 0);
        assert.ok(Number.isInteger(movie.durationMinutes) && movie.durationMinutes > 0);
        assert.equal(new URL(movie.sourceUrl).protocol, "https:");
      }
      for (const f of catalog.functions) {
        assert.match(f.date, /^2030-06-(15|16)$/);
        assert.match(f.time, /^(?:[01]\d|2[0-3]):[0-5]\d$/);
        assert.equal(f.currency, "USD");
        const detail = await fixture.json(`/functions/${f.id}`);
        assert.deepEqual(detail.function, f);
        assert.equal(detail.seats.length, 36);
        assert.equal(new Set(detail.seats.map((s) => s.id)).size, 36);
        assert.deepEqual(new Set(detail.seats.map((s) => s.kind)), new Set(["standard", "premium"]));
        for (const seat of detail.seats) {
          assert.equal(seat.priceCents, f.basePriceCents + (seat.kind === "premium" ? 300 : 0));
          assert.equal(seat.confirmationCount, 0);
          assert.equal(seat.selected, false);
          assert.equal(seat.blocked, false);
          assert.equal(seat.ownedByCurrentFlow, false);
          assert.equal(seat.selectedBy, null);
        }
      }
      assert.deepEqual(await fixture.json(query), catalog);
      if (size === 10) small = catalog;
      else {
        assert.deepEqual(catalog.movies.slice(0, 10), small.movies);
        for (const f of small.functions) assert.ok(catalog.functions.some((other) => other.id === f.id));
        idsByScenario.push(new Set(catalog.functions.map((f) => f.id)));
      }
    }
  }
  for (let i = 0; i < idsByScenario.length; i++) for (let j = i + 1; j < idsByScenario.length; j++) {
    assert.ok([...idsByScenario[i]].every((id) => !idsByScenario[j].has(id)));
  }
  const catalog = await fixture.json("?scenario=catalog&catalogSize=50");
  const id = catalog.functions[0].id;
  const path = `/functions/${id}`;
  const detail = await fixture.json(path);
  const body = { requestId: randomUUID(), flowId: randomUUID(), user: "B", functionId: id, seatIds: detail.seats.map((s) => s.id), paymentMethod: "cash", paymentResult: "success" };
  const receipt = await fixture.json("/purchases", 201, body);
  assert.equal(receipt.seats.length, 36);
  const after = await fixture.json(path);
  assert.equal(after.function.availableSeats, 0);
  const beforeRestart = await fixture.json("?scenario=catalog&catalogSize=50");
  await fixture.restart();
  assert.deepEqual(await fixture.json("?scenario=catalog&catalogSize=50"), beforeRestart);
  assert.deepEqual(await fixture.json(path), after);
  assert.deepEqual(await fixture.json("/purchases", 201, body), receipt);
});
