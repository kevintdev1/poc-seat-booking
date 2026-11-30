// EP-02 | Selección concurrente del mismo asiento.
// Dos sesiones independientes (A y B) bloquean el mismo asiento y pagan. Funciona contra un
// servidor en marcha y crea reservas reales en su base: úsalo con datos de demostración.
//
// Uso: node scripts/ep02-concurrencia.mjs [--url http://localhost:3000] [--funcion ID]
//        [--asiento F7] [--modo simultaneo|secuencial] [--repeticiones 3]
import { parseArgs } from "node:util";
import { api, clock, findShowtime, seatLabel, seatMap } from "./helpers.mjs";

const { values } = parseArgs({
  options: {
    url: { type: "string", default: "http://localhost:3000" },
    funcion: { type: "string" },
    asiento: { type: "string", default: "F7" },
    modo: { type: "string", default: "simultaneo" },
    repeticiones: { type: "string", default: "3" },
  },
});
if (!["simultaneo", "secuencial"].includes(values.modo)) throw new Error("--modo debe ser simultaneo o secuencial.");
const server = { url: values.url.replace(/\/$/u, "") };
const repetitions = Number(values.repeticiones);
const showtimeId = await findShowtime(server, values.funcion);
const now = clock();
const log = (message) => console.log(`${now()} ${message}`);
const describe = (response) => `HTTP ${response.status} ${JSON.stringify(response.body)}`;

const hold = (seatId, cookie) =>
  api(server, `/api/funciones/${showtimeId}/bloqueos`, { method: "POST", body: { seatId }, cookie });
const pay = (cookie) =>
  api(server, "/api/reservas", { method: "POST", body: { showtimeId, paymentMethod: "digital", simulatedResult: "aprobado" }, cookie });

console.log(`EP-02 · función ${showtimeId} · modo ${values.modo} · ${repetitions} repeticiones · ${server.url}\n`);
const summary = [];
for (let run = 1; run <= repetitions; run += 1) {
  const available = (await seatMap(server, showtimeId)).filter((seat) => seat.status === "disponible");
  const seat = available.find((item) => seatLabel(item) === values.asiento) ?? available[0];
  if (!seat) throw new Error("La función no tiene asientos disponibles. Indica otra con --funcion.");
  log(`Repetición ${run}: asiento ${seatLabel(seat)}${seatLabel(seat) === values.asiento ? "" : ` (${values.asiento} no estaba disponible)`}`);

  // Paso 2: las dos sesiones piden el asiento casi a la vez, antes de que su mapa se actualice.
  const holdA = await hold(seat.id);
  log(`  A bloquea ${seatLabel(seat)}: ${describe(holdA)}`);
  const holdB = await hold(seat.id);
  log(`  B bloquea ${seatLabel(seat)}: ${describe(holdB)}`);

  // Pasos 3 y 4: avanzar al pago y confirmar las dos compras.
  let payA;
  let payB;
  if (values.modo === "simultaneo") {
    log("  A y B pagan a la vez…");
    [payA, payB] = await Promise.all([pay(holdA.cookie), pay(holdB.cookie)]);
  } else {
    log("  A paga…");
    payA = await pay(holdA.cookie);
    log("  B paga después…");
    payB = await pay(holdB.cookie);
  }
  log(`  Pago A: ${describe(payA)}`);
  log(`  Pago B: ${describe(payB)}`);

  // Paso 5: estado final del asiento y confirmaciones emitidas.
  const finalStatus = (await seatMap(server, showtimeId)).find((item) => item.id === seat.id).status;
  const confirmations = [payA, payB].filter((response) => response.body?.status === "confirmada");
  const verdict = confirmations.length === 2 ? "DOBLE VENTA" : confirmations.length === 1 ? "una venta y un conflicto" : "sin venta";
  log(`  Estado final de ${seatLabel(seat)}: ${finalStatus} · confirmaciones: ${confirmations.map((response) => response.body.code).join(", ") || "ninguna"} · ${verdict}\n`);
  summary.push({ run, seat: seatLabel(seat), holds: `${holdA.status}/${holdB.status}`, pays: `${payA.status}/${payB.status}`, confirmations: confirmations.length, verdict });
}

console.log("| Repetición | Asiento | Bloqueos A/B | Pagos A/B | Confirmaciones | Resultado |");
console.log("| ---: | --- | --- | --- | ---: | --- |");
for (const row of summary) {
  console.log(`| ${row.run} | ${row.seat} | ${row.holds} | ${row.pays} | ${row.confirmations} | ${row.verdict} |`);
}
console.log(`\nAbre ${server.url}/funciones/${showtimeId} para ver los asientos marcados como ocupados.`);
