// Utilidades compartidas por los scripts de escenarios EP-01 y EP-02 (contra un servidor en marcha).
import { localDate } from "../tests/helpers/dates.mjs";
import { api, futureShowtimeIds } from "../tests/helpers/isolated-server.mjs";

export { api };

// Función indicada o la primera función de mañana de una película destacada.
export async function findShowtime(server, requested) {
  if (requested) return Number(requested);
  const [showtimeId] = await futureShowtimeIds(server, 1, localDate(1));
  if (!showtimeId) throw new Error("No se encontró una función para mañana. Indica una con --funcion.");
  return showtimeId;
}

export async function seatMap(server, showtimeId, cookie) {
  const response = await api(server, `/api/funciones/${showtimeId}/asientos`, { cookie });
  if (response.status !== 200) throw new Error(`No se pudo leer la función ${showtimeId} (HTTP ${response.status}).`);
  return response.body.seats;
}

export const seatLabel = (seat) => `${seat.row}${seat.number}`;

// Reloj relativo al inicio del escenario, con la hora absoluta para cruzarlo con el registro del servidor.
export function clock() {
  const start = Date.now();
  return () => {
    const elapsed = Date.now() - start;
    const minutes = String(Math.floor(elapsed / 60_000)).padStart(2, "0");
    const seconds = ((elapsed % 60_000) / 1000).toFixed(3).padStart(6, "0");
    return `${new Date().toISOString()} (+${minutes}:${seconds})`;
  };
}
