import assert from "node:assert/strict";
import test from "node:test";

const showing = (scenario, id = "show") => ({ id, scenario, movieId: "movie", date: "2030-06-15", time: "17:30", roomName: "Sala demo", format: "2D", basePriceCents: 800, currency: "USD", availableSeats: 36 });
// Contrato público de proyección UI; la interacción real se comprueba en navegador.
for (const scenario of ["stuck", "catalog"]) {
  test(`S5: contador vivo de ${scenario} se proyecta sin mutar el catálogo`, async () => {
    const { catalogWithLiveAvailability } = await import("../src/app/ui/demo-experimental-catalog.ts");
    const catalog = { scenario, catalogSize: 10, movies: [], functions: [showing(scenario), showing(scenario, "other")] };
    const before = structuredClone(catalog);
    const snapshot = { function: { ...showing(scenario), availableSeats: 35 }, seats: [], revision: 1 };
    const result = catalogWithLiveAvailability(catalog, snapshot);
    assert.equal(result.functions[0].availableSeats, 35);
    assert.deepEqual(result.functions[0], snapshot.function);
    assert.equal(result.functions[1], catalog.functions[1]);
    assert.equal(result.movies, catalog.movies);
    assert.deepEqual(catalog, before);
    assert.equal(catalogWithLiveAvailability(catalog, null), catalog);
    assert.equal(catalogWithLiveAvailability(null, snapshot), null);
    assert.equal(catalogWithLiveAvailability(catalog, { ...snapshot, function: showing("race") }), catalog);
  });
}

test("S4/S5: carrera conserva el contador inicial aunque se aporte otra instantánea", async () => {
  const { catalogWithLiveAvailability } = await import("../src/app/ui/demo-experimental-catalog.ts");
  const catalog = { scenario: "race", catalogSize: 10, movies: [], functions: [showing("race")] };
  const snapshot = { function: { ...showing("race"), availableSeats: 35 }, seats: [], revision: 1 };
  assert.equal(catalogWithLiveAvailability(catalog, snapshot), catalog);
  assert.equal(catalog.functions[0].availableSeats, 36);
});
