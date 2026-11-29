import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startNextServer } from "./next-server.mjs";

// Servidor de producción con una base SQLite temporal propia; stop() limpia ambos.
export async function startIsolatedServer() {
  const directory = await mkdtemp(join(tmpdir(), "cinemaseat-"));
  const databasePath = join(directory, "test.sqlite");
  let server;
  try {
    server = await startNextServer({ env: { CINEMASEAT_DATABASE_PATH: databasePath } });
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
