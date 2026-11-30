import assert from "node:assert/strict";
import { mkdtemp, readdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { startNextServer } from "./helpers/next-server.mjs";

async function isolatedServer(t, directoryAsDatabase = false) {
  const directory = await mkdtemp(join(tmpdir(), "cinemaseat-health-"));
  const databasePath = directoryAsDatabase
    ? directory
    : join(directory, "data", "test.sqlite");
  let server;
  // El helper detiene el proceso si falla el arranque; después se limpia la fixture.
  // Si stop falla, no se elimina un archivo que aún podría estar en uso.
  t.after(async () => {
    if (server) await server.stop();
    await rm(directory, { recursive: true, force: true });
  });
  server = await startNextServer({
    env: {
      CINEMASEAT_EXPERIMENTAL_DATABASE_PATH: databasePath,
      CINEMASEAT_DATABASE_PATH: databasePath,
    },
  });
  return { server, directory, databasePath };
}

async function expectHealth(server, status, body, privatePath) {
  const response = await fetch(`${server.url}/api/health`, {
    redirect: "manual",
    signal: AbortSignal.timeout(10_000),
  });
  assert.equal(response.status, status);
  assert.equal(response.headers.get("content-type"), "application/json");
  assert.equal(response.headers.get("cache-control"), "no-store");
  const text = await response.text();
  assert.equal(text.includes(privatePath), false, "No debe exponerse la ruta interna");
  assert.deepEqual(JSON.parse(text), body);
}

test("GET /api/health conecta SQLite en la ruta configurada y admite consultas repetidas", {
  timeout: 60_000,
}, async (t) => {
  const { server, databasePath } = await isolatedServer(t);
  for (let request = 0; request < 2; request += 1) {
    await expectHealth(server, 200, { status: "ok", database: "sqlite" }, databasePath);
    assert.equal((await stat(databasePath)).isFile(), true,
      "La conexión debe crear el archivo SQLite experimental configurado");
  }
});

test("GET /api/health devuelve 503 sin detalles ni artefactos si SQLite no está disponible", {
  timeout: 60_000,
}, async (t) => {
  const { server, directory } = await isolatedServer(t, true);
  assert.deepEqual(await readdir(directory), []);
  await expectHealth(server, 503, { status: "error", database: "unavailable" }, directory);
  assert.deepEqual(await readdir(directory), [], "El fallo no debe crear artefactos");
});
