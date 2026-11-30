// EP-03 | Rendimiento del catálogo sin paginación.
// Arranca el build de producción una vez por volumen, con una base SQLite temporal propia,
// y mide /cartelera varias veces. Requiere `npm run build` previo.
//
// Uso: node scripts/ep03-catalogo.mjs [--volumenes 10,100,500,1000,5000] [--repeticiones 3]
import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir, type as osType, release } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { startNextServer } from "../tests/helpers/next-server.mjs";

const { values } = parseArgs({
  options: {
    volumenes: { type: "string", default: "10,100,500,1000,5000" },
    repeticiones: { type: "string", default: "3" },
  },
});
const sizes = values.volumenes.split(",").map(Number);
const runs = Number(values.repeticiones);
if (sizes.some((size) => !Number.isInteger(size) || size < 1) || !Number.isInteger(runs) || runs < 1) {
  throw new Error("--volumenes debe ser una lista de enteros positivos y --repeticiones un entero positivo.");
}

async function measure(url) {
  const start = performance.now();
  const response = await fetch(url, { signal: AbortSignal.timeout(120_000) });
  const headers = performance.now();
  const html = await response.text();
  const end = performance.now();
  return {
    status: response.status,
    ttfbMs: headers - start,
    totalMs: end - start,
    kib: Buffer.byteLength(html) / 1024,
    shown: [...html.matchAll(/href="\/peliculas\/\d+"/gu)].length,
  };
}

const format = (value) => value.toFixed(0);
const rows = [];
for (const size of sizes) {
  const directory = await mkdtemp(join(tmpdir(), "cinemaseat-ep03-"));
  const server = await startNextServer({
    env: { CINEMASEAT_DATABASE_PATH: join(directory, "catalogo.sqlite"), CINEMASEAT_CATALOG_SIZE: String(size) },
  });
  try {
    // La primera petición crea la base y los datos: se informa aparte, no entra en la media.
    const warmup = await measure(`${server.url}/cartelera`);
    process.stdout.write(`Volumen ${size}: preparación ${format(warmup.totalMs)} ms`);
    for (let run = 1; run <= runs; run += 1) {
      const result = await measure(`${server.url}/cartelera`);
      rows.push({ size, run, ...result });
      process.stdout.write(` · ejecución ${run}: ${format(result.totalMs)} ms`);
    }
    process.stdout.write("\n");
  } finally {
    await server.stop();
    await rm(directory, { recursive: true, force: true });
  }
}

let commit = "desconocido";
try {
  commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
} catch { /* sin Git disponible */ }

console.log(`\n## EP-03 · ${new Date().toISOString()}`);
console.log(`Commit ${commit} · Node ${process.version} · ${osType()} ${release()} · ${runs} repeticiones por volumen\n`);
console.log("| Películas | Ejecución | HTTP | Primer byte (ms) | Total servidor + transferencia (ms) | HTML (KiB) | Tarjetas en el HTML |");
console.log("| ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
for (const row of rows) {
  console.log(`| ${row.size} | ${row.run} | ${row.status} | ${format(row.ttfbMs)} | ${format(row.totalMs)} | ${format(row.kib)} | ${row.shown} |`);
}
console.log("\nEl tiempo de renderizado en el navegador se mide aparte, con DevTools > Performance.");
