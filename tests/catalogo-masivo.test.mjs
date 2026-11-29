import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { localDate } from "./helpers/dates.mjs";
import { getHtml, startIsolatedServer } from "./helpers/isolated-server.mjs";

let server;
before(async () => { server = await startIsolatedServer({ catalogSize: 100 }); });
after(async () => { await server?.stop(); });

test("EP-03: la cartelera muestra todo el catálogo configurado, sin paginación", async () => {
  const { status, html } = await getHtml(server, "/cartelera");
  assert.equal(status, 200);
  assert.match(html, /100 películas/u);
  assert.equal([...html.matchAll(/href="\/peliculas\/\d+"/gu)].length, 100);
  assert.ok(html.includes("Marea alta"), "Incluye las destacadas");
  assert.ok(html.includes("Sombra del norte"), "Incluye las generadas");
});

test("Supuesto IA (EP-03): las películas generadas están en cartelera pero no tienen funciones", async () => {
  const generated = await getHtml(server, `/peliculas/50?fecha=${localDate(1)}`);
  assert.equal(generated.status, 200);
  assert.match(generated.html, /No quedan funciones para este día/u);
  const featured = await getHtml(server, `/peliculas/1?fecha=${localDate(1)}`);
  assert.match(featured.html, /href="\/funciones\/\d+"/u);
});
