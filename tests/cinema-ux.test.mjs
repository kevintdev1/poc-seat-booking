import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
const read = (name) => readFile(new URL(`../src/app/ui/${name}`, import.meta.url), "utf8");

test("S5: perfiles A/B contienen únicamente datos ficticios precargados", async () => {
  const { DEMO_PROFILES } = await import("../src/app/ui/demo-profile.ts");
  assert.deepEqual(DEMO_PROFILES, {
    A: { name: "Ana Demo", email: "ana.demo@example.test" },
    B: { name: "Bruno Demo", email: "bruno.demo@example.test" },
  });
});

// Contratos fuente/contenido: no acreditan interacción, foco ni comportamiento HTTP.
// S2 experimental sustituye la sección histórica «Primera POC», sin retirar las
// guardas aplicables de fuentes, fallback, diálogo y semántica accesible.
test("S2/S7: catálogo solo real con fuentes y fallback de cartel", async () => {
  const source = await read("demo-catalog.tsx");
  assert.doesNotMatch(source, /Primera POC/u);
  assert.match(source, /Catálogo real de demostración/u);
  assert.match(source, /movie\.sourceUrl/u);
  assert.match(source, /movie\.sourceCheckedAt/u);
  assert.match(source, /movie\.posterUrl/u);
  assert.match(source, /onError=/u);
  assert.match(source, /Cartel no disponible/u);
  assert.match(source, /Funciones y precios de demostración/u);
});
test("S4: estado compacto automático con actualización secundaria", async () => {
  const source = await read("demo.tsx");
  assert.match(source, /demo-availability/u);
  assert.match(source, /Se actualiza automáticamente/u);
  assert.match(source, />Actualizar<\/Button>/u);
  assert.doesNotMatch(source, /Volver a consultar disponibilidad/u);
});
test("S5: perfil ficticio frontend y diálogo previo al envío", async () => {
  const source = await read("demo-checkout.tsx");
  const profile = await read("demo-profile.ts");
  for (const text of ["Ana Demo", "ana.demo@example.test", "Bruno Demo", "bruno.demo@example.test"]) assert.ok(profile.includes(text));
  assert.match(source, /DialogTrigger asChild/u);
  assert.match(source, /DialogTitle>Revisa antes de pagar/u);
  assert.match(source, /readOnly/u);
  assert.match(source, /Pagar y confirmar/u);
  assert.match(source, /DialogClose asChild/u);
  assert.match(source, /onEscapeKeyDown/u);
  assert.match(source, /onPointerDownOutside/u);
  assert.match(source, /disabled=\{busy \|\| !canSubmit\}/u);
  assert.match(source, /Volver a los asientos/u);
  assert.match(source, /uncertain \? <Button/u);
  const demo = await read("demo.tsx");
  assert.match(demo, /<Payment\b[^>]*\buser=\{user\}/u);
  // Los perfiles son presentación: no alteran el cuerpo idempotente existente.
  const payload = demo.match(/const payload = request\.current \?\? \{([^}]+)\}/u)?.[1];
  assert.ok(payload);
  assert.doesNotMatch(payload, /(?:name|email|profile)/iu);
  assert.match(payload, /requestId: crypto\.randomUUID\(\)/u);
  assert.match(demo, /body: JSON\.stringify\(payload\)/u);
});
test("S6: estados semánticos consistentes sin ocultar ocupado tras disabled global", async () => {
  const source = await read("demo-seats.tsx");
  const css = await read("globals.css");
  for (const state of ["available", "selected", "occupied", "conflict"]) {
    assert.ok(source.includes(`demo-state-${state}`));
    assert.ok(css.includes(`.demo-state-${state}`));
  }
  assert.match(css, /\.cinema-demo \.demo-seat-occupied:disabled/u);
  assert.match(source, /disabled=\{pending \|\| abandoned \|\| \(seat\.occupied && !pressed\)\}/u);
  assert.match(source, /aria-pressed=\{pressed \|\| abandoned\}/u);
  assert.match(source, /seat\.selected && seat\.blocked && !seat\.ownedByCurrentFlow/u);
});
