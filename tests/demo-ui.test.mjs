import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

// Contratos de contenido/arquitectura, no sustituyen el recorrido en navegador.
test("el título de asientos usa el texto breve acordado", async () => {
  assert.match(await read("src/app/ui/demo-utils.ts"), /\bseats:\s*"Tu lugar"/u);
});

test("el título de pago usa el texto breve acordado", async () => {
  assert.match(await read("src/app/ui/demo-utils.ts"), /\bpayment:\s*"Pago de prueba"/u);
});

test("la entrada declara el inicio de demostración y las dos identidades ficticias", async () => {
  const home = await read("src/app/ui/home.tsx");
  assert.match(home, /Comenzar demostración/u);
  assert.match(home, /Usuario A/u);
  assert.match(home, /Usuario B/u);
});

test("las entradas del router siguen delegando en los módulos UI", async () => {
  assert.match(await read("src/app/page.tsx"), /ui\/home/u);
  assert.match(await read("src/app/layout.tsx"), /ui\/document/u);
});

test("la frontera UI no importa persistencia ni comparte la identidad mediante almacenamiento", async () => {
  const files = ["home.tsx", "demo.tsx", "demo-availability.ts", "demo-utils.ts", "demo-catalog.tsx", "demo-seats.tsx", "demo-checkout.tsx", "demo-experimental-catalog.ts"];
  for (const file of files) {
    const source = await read(`src/app/ui/${file}`);
    assert.doesNotMatch(source, /(?:localStorage|sessionStorage|BroadcastChannel|document\.cookie)/u, file);
    assert.doesNotMatch(source, /(?:from\s+["'][^"']*(?:server\/|node:sqlite)|require\(["']node:)/u, file);
    for (const match of source.matchAll(/^import[^;]+from\s+["']@\/app\/api\/cinema\/contracts["'];/gmu)) {
      assert.match(match[0], /^import type\b/u, file);
    }
  }
});
