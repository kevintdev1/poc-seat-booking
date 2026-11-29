import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startNextServer } from "./next-server.mjs";

// Servidor de producción con una base SQLite temporal propia; stop() limpia ambos.
// Por defecto usa solo las 12 películas destacadas para que las pruebas sean deterministas.
export async function startIsolatedServer({ catalogSize = 12 } = {}) {
  const directory = await mkdtemp(join(tmpdir(), "cinemaseat-"));
  const databasePath = join(directory, "test.sqlite");
  let server;
  try {
    server = await startNextServer({
      env: { CINEMASEAT_DATABASE_PATH: databasePath, CINEMASEAT_CATALOG_SIZE: String(catalogSize) },
    });
  } catch (error) {
    await rm(directory, { recursive: true, force: true });
    throw error;
  }
  return {
    url: server.url,
    databasePath,
    diagnostics: server.diagnostics,
    async stop() {
      await server.stop();
      await rm(directory, { recursive: true, force: true });
    },
  };
}

export async function getHtml(server, path) {
  const response = await fetch(`${server.url}${path}`, { redirect: "manual", signal: AbortSignal.timeout(10_000) });
  return { status: response.status, html: await response.text() };
}

// Petición JSON a la API. cookie identifica la sesión; la respuesta devuelve la nueva si se creó.
export async function api(server, path, { method = "GET", body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (cookie) headers.cookie = cookie;
  const response = await fetch(`${server.url}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual",
    signal: AbortSignal.timeout(15_000),
  });
  const text = await response.text();
  const setCookie = response.headers.get("set-cookie");
  return {
    status: response.status,
    headers: response.headers,
    body: text ? JSON.parse(text) : null,
    setCookie,
    cookie: setCookie?.split(";")[0] ?? cookie,
  };
}

// Ids de funciones futuras de una película para mañana, leídos de su ficha pública.
export async function futureShowtimeIds(server, movieId, tomorrow) {
  const { html } = await getHtml(server, `/peliculas/${movieId}?fecha=${tomorrow}`);
  return [...html.matchAll(/href="\/funciones\/(\d+)"/gu)].map((match) => Number(match[1]));
}
