import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { after, before, test } from "node:test";
import { localDate } from "./helpers/dates.mjs";
import { getHtml, startIsolatedServer } from "./helpers/isolated-server.mjs";

let server;
before(async () => { server = await startIsolatedServer(); });
after(async () => { await server?.stop(); });

const showtimeLinks = (html) => [...html.matchAll(/href="\/funciones\/(\d+)"/gu)].map((match) => Number(match[1]));

test("RF-005 y RF-006: la ficha ofrece 7 fechas y los horarios del día elegido", async () => {
  const tomorrow = localDate(1);
  const { status, html } = await getHtml(server, `/peliculas/1?fecha=${tomorrow}`);
  assert.equal(status, 200);
  for (let day = 0; day < 7; day += 1) assert.ok(html.includes(`?fecha=${localDate(day)}`), localDate(day));
  assert.match(html, new RegExp(`aria-current="date"[^>]*href="/peliculas/1[?]fecha=${tomorrow}"`, "u"));
  assert.ok(showtimeLinks(html).length >= 1, "Debe haber al menos una función mañana");
  assert.match(html, /\d+ asientos disponibles/u);
});

test("Supuesto IA (RF-006): una fecha inválida o fuera de rango vuelve a hoy", async () => {
  for (const fecha of ["ayer", "2000-01-01", localDate(30)]) {
    const { html } = await getHtml(server, `/peliculas/1?fecha=${fecha}`);
    assert.match(html, new RegExp(`aria-current="date"[^>]*href="/peliculas/1[?]fecha=${localDate(0)}"`, "u"), fecha);
  }
});

test("RF-007 y RF-008: la función muestra sala, capacidad y disponibilidad", async () => {
  const [showtimeId] = showtimeLinks((await getHtml(server, `/peliculas/2?fecha=${localDate(1)}`)).html);
  const { status, html } = await getHtml(server, `/funciones/${showtimeId}`);
  assert.equal(status, 200);
  assert.match(html, /Sala \d · \d+ filas de \d+ asientos/u);
  assert.match(html, /\d+ de \d+/u);
  assert.ok(!html.includes("Esta función ya comenzó"));

  for (const path of ["/funciones/999999", "/funciones/abc"]) {
    assert.equal((await getHtml(server, path)).status, 404, path);
  }
});

test("RN-001: una función que ya comenzó se marca sin reservas", async () => {
  const [showtimeId] = showtimeLinks((await getHtml(server, `/peliculas/3?fecha=${localDate(1)}`)).html);
  const database = new DatabaseSync(server.databasePath);
  try {
    database.prepare("UPDATE showtimes SET starts_at = ? WHERE id = ?").run(`${localDate(-1)} 12:00`, showtimeId);
  } finally {
    database.close();
  }
  const { html } = await getHtml(server, `/funciones/${showtimeId}`);
  assert.match(html, /Esta función ya comenzó/u);
});
