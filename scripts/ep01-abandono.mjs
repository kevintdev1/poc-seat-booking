// EP-01 | Abandono del proceso de compra.
// La sesión A selecciona asientos, entra al pago y abandona. El script observa cada cierto tiempo
// cómo los ven A y otra sesión B (el bloqueo no caduca, así que nada debería cambiar). Después A
// vuelve a entrar: sus asientos quedan "abandonados" y ya no puede continuar ni quitarlos.
// Funciona contra un servidor en marcha y deja esos asientos bloqueados para siempre en su base.
//
// Uso: node scripts/ep01-abandono.mjs [--url http://localhost:3000] [--funcion ID]
//        [--asientos F7,F8] [--minutos 6] [--intervalo 30]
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

// Paso 2: A entra al pago sin confirmar. Paso 3: abandona (no vuelve a hacer peticiones).
const page = async (path) => (await fetch(`${server.url}${path}`, { headers: { cookie: cookieA } })).text();
const checkout = await page(`/funciones/${showtimeId}/compra`);
log(`A entra al pago (${checkout.includes("Modalidad de pago") ? "ve el formulario de pago" : "sin formulario"}) y abandona el flujo`);
console.log(`\nObservando durante ${values.minutos} min cada ${values.intervalo} s. Detén con Ctrl+C.\n`);

// Paso 4: observar cómo ven los asientos el usuario original (A) y otro usuario (B).
const labels = chosen.map(seatLabel).join(", ");
const describe = async () => {
  const seenByA = await seatMap(server, showtimeId, cookieA);
  const seenByB = await seatMap(server, showtimeId);
  return chosen.map((seat) => {
    const a = seenByA.find((item) => item.id === seat.id).status;
    const b = seenByB.find((item) => item.id === seat.id).status;
    return `${seatLabel(seat)} A=${a} B=${b}`;
  }).join(" · ");
};
let previous = "";
let changes = 0;
const deadline = Date.now() + durationMs;
while (true) {
  const state = await describe();
  const changed = previous !== "" && state !== previous;
  if (changed) changes += 1;
  log(`${state}${changed ? "  ← CAMBIO" : ""}`);
  previous = state;
  if (Date.now() >= deadline) break;
  await sleep(intervalMs);
}
log(`Cambios observados en ${values.minutos} min: ${changes}${changes === 0 ? " · los asientos siguen bloqueados: el bloqueo no caduca" : ""}`);

// Paso 5: A vuelve a entrar e intenta continuar o quitar sus asientos.
const resume = await page(`/funciones/${showtimeId}/compra`);
log(`A vuelve al pago: ${resume.includes("Saliste del proceso de compra")
  ? "ya no puede continuar: «Saliste del proceso de compra», sus asientos quedaron bloqueados"
  : "todavía puede pagar"}`);
await api(server, `/api/funciones/${showtimeId}/bloqueos`, { method: "DELETE", cookie: cookieA });
log(`A intenta quitar ${labels} y sigue así: ${await describe()}`);
const paid = await api(server, "/api/reservas", { method: "POST", body: { showtimeId, paymentMethod: "digital" }, cookie: cookieA });
log(`A intenta pagar por la API: HTTP ${paid.status} ${JSON.stringify(paid.body)}`);

const holdB = await api(server, `/api/funciones/${showtimeId}/bloqueos`, { method: "POST", body: { seatId: chosen[0].id } });
log(`B intenta seleccionar ${seatLabel(chosen[0])} por la API: HTTP ${holdB.status}${
  holdB.status === 201 ? " ← la API lo acepta aunque la interfaz lo muestre ocupado (ver EP-02)" : ""}`);
if (holdB.status === 201) {
  await api(server, `/api/funciones/${showtimeId}/bloqueos`, { method: "DELETE", cookie: holdB.cookie });
  log(`B quita su selección de ${seatLabel(chosen[0])}`);
}
log(`Los asientos ${labels} quedan bloqueados para siempre. Solo borrar la base los libera.`);
console.log(`\nAsientos observados: ${labels} · función ${showtimeId}`);
