import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
const read = (name) => readFile(new URL(`../src/app/ui/${name}`, import.meta.url), "utf8");
// Evidencia de contenido fuente únicamente; el padre verifica interacción en navegador.
test("S1/S2/S6: laboratorio, escenarios y tamaños antes de identidad; sin catálogo ficticio", async () => {
  const home = await read("home.tsx");
  for (const text of ["Laboratorio experimental", "Bloqueo abandonado", "Doble compra", "Catálogo sin paginar", "catalogSize", "10", "50"]) assert.ok(home.includes(text), text);
  assert.doesNotMatch(home + await read("demo-catalog.tsx"), /Primera POC|PRIMERA POC|historias ficticias|120 películas/u);
});
test("S3: recorrido efímero y selección persistida con lista completa", async () => {
  const home = await read("home.tsx");
  const demo = await read("demo.tsx");
  assert.match(home, /crypto\.randomUUID\(\)/u);
  assert.match(demo, /\/api\/cinema\/selections/u);
  assert.match(demo, /flowId/u);
  assert.match(demo, /seat\.selected && seat\.ownedByCurrentFlow/u);
  assert.match(demo, /JSON\.stringify\(\{ user, flowId, functionId, seatIds \}\)/u);
  assert.match(demo, /selecting\.current = true/u);
  assert.match(demo, /selected\.includes\(id\) \? selected\.filter/u);
  const seats = await read("demo-seats.tsx");
  assert.match(seats, /seleccionado, bloqueado por abandono/u);
  assert.match(seats, /seat\.selected && seat\.blocked && !seat\.ownedByCurrentFlow/u);
  assert.match(seats, /disabled=\{pending \|\| abandoned/u);
});
test("S4/S5: validación previa sin suscripción ni refresco en carrera", async () => {
  const demo = await read("demo.tsx");
  assert.match(demo, /\/api\/cinema\/validate/u);
  assert.match(demo, /validationId/u);
  const hook = await read("demo-availability.ts");
  assert.match(hook, /if \(scenario !== SCENARIO\.RACE\) \{/u);
  assert.match(hook, /context\.current !== key/u);
  assert.match(hook, /\[functionId, scenario, user, flowId\]/u);
  assert.match(hook, /params\.set\("flowId", flowId\)/u);
  assert.match(demo, /if \(!race && \(response\.status === 409/u);
  assert.doesNotMatch(hook, /setInterval|setTimeout/u);
  assert.match(hook, /events\?\.close\(\)/u);
  assert.match(await read("demo-checkout.tsx"), /Validación exitosa/u);
});
test("S4: reenvío conserva objeto exacto; perfiles nunca enviados", async () => {
  const demo = await read("demo.tsx");
  assert.match(demo, /request\.current \?\?/u);
  assert.match(demo, /JSON\.stringify\(payload\)/u);
  assert.doesNotMatch(demo, /(?:email|profile\.name|profile\.email)\s*[:,]/u);
  const checkout = await read("demo-checkout.tsx");
  assert.match(checkout, /Cancelar no envía el pago/u);
  assert.match(checkout, /race && !validation/u);
  assert.match(checkout, /onEscapeKeyDown/u);
  assert.match(checkout, /cancel\.current\?\.focus/u);
  assert.match(checkout, /confirmationCount/u);
});
test("S6/S7: todas las tarjetas y medición real, sin lentitud fabricada", async () => {
  const catalog = await read("demo-catalog.tsx");
  assert.match(catalog, /movies\.map/u);
  assert.match(catalog, /performance\.now\(\)/u);
  assert.match(catalog, /sin paginación/u);
  assert.match(catalog, /No se garantiza lentitud/u);
  assert.match(catalog, /Catálogo real de demostración/u);
  assert.match(catalog, /onLoad=\{onImage\}/u);
  assert.match(catalog, /onCommit\(performance\.now\(\)\)/u);
  assert.doesNotMatch(catalog, /visible\.slice|movies\.slice|IntersectionObserver|loading="eager"/u);
  for (const name of ["home.tsx", "demo.tsx", "demo-catalog.tsx", "demo-availability.ts"]) {
    assert.doesNotMatch(await read(name), /setTimeout|setInterval|localStorage|sessionStorage|sendBeacon|beforeunload/u, name);
  }
});
test("S3/S8: navegación explícita, bloqueo pendiente y explicación educativa", async () => {
  const demo = await read("demo.tsx");
  assert.match(demo, /Volver al inicio/u);
  assert.match(demo, /selectionPending/u);
  assert.match(demo, /sin expiración/u);
  assert.match(demo, /sin volver a comprobar/u);
});
