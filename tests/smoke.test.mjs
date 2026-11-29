import assert from "node:assert/strict";
import test from "node:test";
import { startNextServer } from "./helpers/next-server.mjs";

// Contrato HTTP base, independiente del contenido visual del inicio.
test("GET / sirve el documento HTML de la aplicación", { timeout: 60_000 }, async (t) => {
  const server = await startNextServer();
  t.after(() => server.stop());

  try {
    const response = await fetch(`${server.url}/`, {
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    assert.equal(response.status, 200, "El inicio debe responder exactamente HTTP 200");
    assert.match(response.headers.get("content-type") ?? "", /text\/html/i);

    const html = await response.text();
    assert.match(html, /<!doctype html>/i);
    assert.match(html, /<html\b/i);
    assert.match(html, /<body\b/i);
  } catch (error) {
    throw new Error(`${error.message}\n${server.diagnostics()}`, { cause: error });
  }
});
