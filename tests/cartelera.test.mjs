import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { getHtml, startIsolatedServer } from "./helpers/isolated-server.mjs";

const TITLES = [
  "La última función", "Marea alta", "Pequeños gigantes", "Órbita cero", "Risas en el ático",
  "Sombras del páramo", "El cartógrafo", "Ruido blanco", "Velocidad terminal", "Cartas a Quito",
  "Volcanes", "El robo del siglo pasado",
];

let server;
before(async () => { server = await startIsolatedServer(); });
after(async () => { await server?.stop(); });

test("RF-001: /cartelera muestra las 12 películas de demostración", async () => {
  const { status, html } = await getHtml(server, "/cartelera");
  assert.equal(status, 200);
  assert.match(html, /<title>CinemaSeat \| Cartelera<\/title>/u);
  for (const title of TITLES) assert.ok(html.includes(title), title);
  assert.match(html, /12 películas/u);
});

test("RF-003: la búsqueda por título y el filtro por género reducen la cartelera", async () => {
  const byTitle = await getHtml(server, "/cartelera?q=marea");
  assert.ok(byTitle.html.includes("Marea alta"));
  assert.ok(!byTitle.html.includes("Volcanes"));
  assert.match(byTitle.html, /1 película encontrada/u);

  const byGenre = await getHtml(server, "/cartelera?genero=Comedia");
  assert.ok(byGenre.html.includes("Risas en el ático"));
  assert.ok(byGenre.html.includes("El robo del siglo pasado"));
  assert.match(byGenre.html, /2 películas encontradas/u);
});

test("Supuesto IA (RF-003): buscar sin tilde no encuentra títulos con tilde", async () => {
  const { html } = await getHtml(server, "/cartelera?q=orbita");
  assert.match(html, /0 películas encontradas/u);
  assert.match(html, /No encontramos películas/u);
});

test("RF-002 y RF-004: cada película tiene su ficha y los ids inválidos devuelven 404", async () => {
  const movie = await getHtml(server, "/peliculas/1");
  assert.equal(movie.status, 200);
  assert.match(movie.html, /<title>CinemaSeat \| La última función<\/title>/u);
  assert.ok(movie.html.includes("cine itinerante"));

  for (const path of ["/peliculas/999", "/peliculas/abc", "/peliculas/0"]) {
    assert.equal((await getHtml(server, path)).status, 404, path);
  }
});
