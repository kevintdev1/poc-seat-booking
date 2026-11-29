import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { resolve } from "node:path";

async function freePort() {
  const server = createServer();
  return new Promise((resolvePort, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close((error) => error ? reject(error) : resolvePort(port));
    });
  });
}

// Solo se inicia un proceso propio, sin shell ni intermediarios npm.
// env permite aislar la futura persistencia de T2 sin cambiar el comando de test.
export async function startNextServer({ env = {}, readyTimeoutMs = 30_000 } = {}) {
  const port = await freePort();
  const child = spawn(process.execPath, [
    resolve("node_modules/next/dist/bin/next"),
    "start", "--hostname", "127.0.0.1", "--port", String(port),
  ], {
    cwd: process.cwd(),
    env: { ...process.env, ...env },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });

  let stdout = "";
  let stderr = "";
  let spawnError;
  const logLimit = 64 * 1024;
  const diagnostics = () => `Next stdout (últimos ${logLimit} caracteres):\n${stdout}\nNext stderr:\n${stderr}`;
  const closed = new Promise((resolveClosed) => {
    child.once("close", (code, signal) => resolveClosed({ code, signal }));
  });
  // Mantener el listener también después de Ready evita errores sin manejar.
  child.on("error", (error) => { spawnError = error; });
  child.stdout.setEncoding("utf8");
  child.stderr.setEncoding("utf8");
  child.stdout.on("data", (chunk) => { stdout = (stdout + chunk).slice(-logLimit); });
  child.stderr.on("data", (chunk) => { stderr = (stderr + chunk).slice(-logLimit); });

  let stopping;
  function stop() {
    stopping ??= (async () => {
      if (child.exitCode !== null || child.signalCode !== null || !child.pid) return;
      const waitForClose = async (timeoutMs) => {
        let timer;
        try {
          return await Promise.race([
            closed.then(() => true),
            new Promise((resolveTimeout) => {
              timer = setTimeout(() => resolveTimeout(false), timeoutMs);
            }),
          ]);
        } finally {
          clearTimeout(timer);
        }
      };
      child.kill("SIGTERM");
      if (await waitForClose(5_000)) return;
      child.kill("SIGKILL");
      if (!await waitForClose(5_000)) {
        throw new Error(`No se pudo detener el proceso Next propio.\n${diagnostics()}`);
      }
    })();
    return stopping;
  }

  try {
    await new Promise((resolveReady, reject) => {
      const timer = setTimeout(() => fail(new Error("Next no anunció Ready dentro del plazo")), readyTimeoutMs);
      function cleanup() {
        clearTimeout(timer);
        child.stdout.off("data", onData);
        child.off("error", fail);
        child.off("exit", onExit);
      }
      function fail(error) {
        cleanup();
        reject(error);
      }
      function onExit(code, signal) {
        fail(new Error(`Next terminó antes de Ready (code=${code}, signal=${signal})`));
      }
      function onData() {
        const plain = stdout.replace(/\u001b\[[0-9;]*m/g, "");
        if (/\bReady in\b/.test(plain)) {
          cleanup();
          resolveReady();
        }
      }
      child.stdout.on("data", onData);
      child.once("error", fail);
      child.once("exit", onExit);
    });
  } catch (error) {
    try {
      await stop();
    } catch (stopError) {
      throw new AggregateError([error, stopError], diagnostics());
    }
    throw new Error(`${error.message}\n${diagnostics()}`, { cause: error });
  }

  return {
    url: `http://127.0.0.1:${port}`,
    stop,
    diagnostics: () => `${spawnError ? `Error de proceso: ${spawnError.message}\n` : ""}${diagnostics()}`,
  };
}
