// EP-01 | Abandono del proceso de compra.
// La sesión A selecciona asientos, llega al pago y abandona. El script observa cada cierto tiempo
// cómo los ven A y otra sesión B, y registra cuándo cambia cada estado. Como el bloqueo no caduca
// (decisión del equipo), lo esperado es que nada cambie. Funciona contra un servidor en marcha.
//
// Uso: node scripts/ep01-abandono.mjs [--url http://localhost:3000] [--funcion ID]
//        [--asientos F7,F8] [--minutos 6] [--intervalo 30] [--liberar]
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";
import { api, clock, findShowtime, seatLabel, seatMap } from "./helpers.mjs";

const { values } = parseArgs({
  options: {
    url: { type: "string", default: "http://localhost:3000" },
    funcion: { type: "string" },
    asientos: { type: "string", default: "F7,F8" },
    minutos: { type: "string", default: "6" },
    intervalo: { type: "string", default: "30" },
    liberar: { type: "boolean", default: false },
  },
});
const server = { url: values.url.replace(/\/$/u, "") };
const showtimeId = await findShowtime(server, values.funcion);
const durationMs = Number(values.minutos) * 60_000;
const intervalMs = Number(values.intervalo) * 1000;
const now = clock();
const log = (message) => console.log(`${now()} ${message}`);

// Paso 1: A selecciona los asientos pedidos, o los primeros disponibles si no lo están.
const wanted = values.asientos.split(",");
const available = (await seatMap(server, showtimeId)).filter((seat) => seat.status === "disponible");
const chosen = [];
for (const label of wanted) {
  const free = available.filter((seat) => !chosen.includes(seat));
  // El pedido, si está libre; si no, otro de la misma fila; si no, el primero libre.
  chosen.push(free.find((seat) => seatLabel(seat) === label) ?? free.find((seat) => seat.row === label[0]) ?? free[0]);
}
if (chosen.some((seat) => !seat)) throw new Error("No hay suficientes asientos disponibles. Indica otra función con --funcion.");

let cookieA;
for (const seat of chosen) {
  const response = await api(server, `/api/funciones/${showtimeId}/bloqueos`, { method: "POST", body: { seatId: seat.id }, cookie: cookieA });
  cookieA = response.cookie;
  log(`A selecciona ${seatLabel(seat)}: HTTP ${response.status} ${JSON.stringify(response.body)} (sin hora de vencimiento)`);
}

// Paso 2: A llega a la pantalla de pago sin confirmar. Paso 3: abandona (no vuelve a hacer peticiones).
const checkout = await fetch(`${server.url}/funciones/${showtimeId}/compra`, { headers: { cookie: cookieA } });
log(`A abre ${server.url}/funciones/${showtimeId}/compra (HTTP ${checkout.status}) y abandona el flujo`);
console.log(`\nObservando durante ${values.minutos} min cada ${values.intervalo} s. Detén con Ctrl+C.\n`);

// Pasos 4 y 5: observar cómo ven los asientos el usuario original (A) y otro usuario (B).
const labels = chosen.map(seatLabel).join(", ");
let previous = "";
let changes = 0;
const deadline = Date.now() + durationMs;
while (true) {
  const seenByA = await seatMap(server, showtimeId, cookieA);
  const seenByB = await seatMap(server, showtimeId);
  const state = chosen.map((seat) => {
    const a = seenByA.find((item) => item.id === seat.id).status;
    const b = seenByB.find((item) => item.id === seat.id).status;
    return `${seatLabel(seat)} A=${a} B=${b}`;
  }).join(" · ");
  const changed = previous !== "" && state !== previous;
  if (changed) changes += 1;
  log(`${state}${changed ? "  ← CAMBIO" : ""}`);
  previous = state;
  if (Date.now() >= deadline) break;
  await sleep(intervalMs);
}

log(`Cambios observados en ${values.minutos} min: ${changes}${changes === 0 ? " · los asientos siguen bloqueados: el bloqueo no caduca" : ""}`);

// ¿Puede A continuar? ¿Puede B quedarse con los asientos?
const resume = await (await fetch(`${server.url}/funciones/${showtimeId}/compra`, { headers: { cookie: cookieA } })).text();
log(`A vuelve al pago: ${resume.includes("No tienes asientos seleccionados") ? "ya no tiene asientos" : "todavía puede pagar: sus asientos siguen apartados"}`);
const holdB = await api(server, `/api/funciones/${showtimeId}/bloqueos`, { method: "POST", body: { seatId: chosen[0].id } });
const stillHeld = (await seatMap(server, showtimeId, cookieA)).find((item) => item.id === chosen[0].id).status === "seleccionado";
log(`B intenta seleccionar ${seatLabel(chosen[0])} por la API: HTTP ${holdB.status} ${JSON.stringify(holdB.body)}${
  holdB.status === 201 && stillHeld ? " ← la API lo acepta aunque la interfaz de B lo muestre ocupado (ver EP-02)" : ""}`);
if (holdB.status === 201) {
  await api(server, `/api/funciones/${showtimeId}/bloqueos`, { method: "DELETE", cookie: holdB.cookie });
  log(`B libera ${seatLabel(chosen[0])} para dejar la función como estaba`);
}
if (values.liberar) {
  await api(server, `/api/funciones/${showtimeId}/bloqueos`, { method: "DELETE", cookie: cookieA });
  log(`A quita ${labels}: es la única forma de liberarlos`);
} else {
  log(`Los asientos de A (${labels}) quedan bloqueados para siempre. Usa --liberar para quitarlos al terminar.`);
}
console.log(`\nAsientos observados: ${labels} · función ${showtimeId}`);
