import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startNextServer } from "./next-server.mjs";

export async function cinemaFixture(t, unavailable = false) {
  const directory = await mkdtemp(join(tmpdir(), "cinemaseat-cinema-"));
  const databasePath = unavailable ? directory : join(directory, "cinema.sqlite");
  let server;
  t.after(async () => {
    if (server) await server.stop();
    await rm(directory, { recursive: true, force: true });
  });
  const start = async () => {
    server = await startNextServer({ env: {
      CINEMASEAT_EXPERIMENTAL_DATABASE_PATH: databasePath,
      // El build histórico también queda aislado durante RED; jamás usa .data.
      CINEMASEAT_DATABASE_PATH: databasePath,
    } });
  };
  await start();
  return {
    directory, databasePath,
    get server() { return server; },
    async restart() { await server.stop(); await start(); },
    async json(path, status = 200, body) {
      const response = await fetch(`${server.url}/api/cinema${path}`, {
        method: body === undefined ? "GET" : "POST",
        headers: body === undefined ? {} : { "Content-Type": "application/json" },
        body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
        signal: AbortSignal.timeout(10_000),
      });
      assert.equal(response.status, status, `${path}: ${await response.clone().text()}`);
      assert.equal(response.headers.get("content-type"), "application/json");
      assert.equal(response.headers.get("cache-control"), "no-store");
      const value = await response.json();
      if (status >= 400) {
        assert.deepEqual(Object.keys(value), ["error"]);
        assert.equal(typeof value.error, "string");
        assert.ok(value.error.length > 0);
        assert.ok(!/sqlite|SELECT|INSERT|Error:|stack|[A-Z]:\\/i.test(value.error));
        assert.ok(!value.error.includes(directory));
      }
      return value;
    },
  };
}

export async function availabilityStream(fixture, id, query = "") {
  const abort = new AbortController();
  const response = await fetch(`${fixture.server.url}/api/cinema/functions/${id}/events${query}`, {
    signal: AbortSignal.any([abort.signal, AbortSignal.timeout(15_000)]),
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /^text\/event-stream/);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = "";
  return {
    abort: () => abort.abort(),
    cancel: () => reader.cancel(),
    async next() {
      while (!pending.includes("\n\n")) {
        const chunk = await reader.read();
        if (chunk.done) return null;
        pending += decoder.decode(chunk.value, { stream: true });
      }
      const index = pending.indexOf("\n\n");
      const frame = pending.slice(0, index);
      pending = pending.slice(index + 2);
      return {
        event: frame.match(/^event: (.+)$/m)?.[1],
        data: JSON.parse(frame.match(/^data: (.+)$/m)[1]),
      };
    },
  };
}
