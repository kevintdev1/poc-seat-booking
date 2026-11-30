// Consultas de solo lectura sobre la base SQLite, para las evidencias de los escenarios.
// No requiere instalar SQLite: usa node:sqlite de Node.js 24.
//
// Uso: node scripts/consultar-base.mjs [resumen|duplicados|bloqueos|reservas] [--base .data/cinemaseat.sqlite]
import { existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { parseArgs } from "node:util";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { base: { type: "string", default: process.env.CINEMASEAT_DATABASE_PATH ?? ".data/cinemaseat.sqlite" } },
});

const QUERIES = {
  // Cuántos datos hay (EP-03).
  resumen: `SELECT
      (SELECT count(*) FROM movies) AS peliculas,
      (SELECT count(DISTINCT movie_id) FROM showtimes) AS peliculas_con_funciones,
      (SELECT count(*) FROM showtimes) AS funciones,
      (SELECT count(*) FROM seats) AS asientos,
      (SELECT count(*) FROM reservations WHERE session_id <> 'demo') AS reservas_de_usuarios,
      (SELECT count(*) FROM seat_holds) AS bloqueos,
      (SELECT count(*) FROM seat_holds WHERE status = 'abandonado') AS bloqueos_abandonados`,
  // Asientos vendidos más de una vez (EP-02).
  duplicados: `SELECT rv.showtime_id AS funcion, st.row_label || st.number AS asiento, count(*) AS ventas,
      group_concat(rv.code, ', ') AS codigos
    FROM reservation_seats rs JOIN reservations rv ON rv.id = rs.reservation_id JOIN seats st ON st.id = rs.seat_id
    WHERE rv.status = 'confirmada' GROUP BY rv.showtime_id, rs.seat_id HAVING count(*) > 1`,
  // Últimos bloqueos (EP-01). No caducan; "abandonado" = salió del pago y volvió: nadie los puede liberar.
  bloqueos: `SELECT h.showtime_id AS funcion, st.row_label || st.number AS asiento, substr(h.session_id, 1, 8) AS sesion,
      h.status AS estado, h.expires_at AS vence
    FROM seat_holds h JOIN seats st ON st.id = h.seat_id ORDER BY h.id DESC LIMIT 30`,
  // Últimas reservas hechas por personas, no por los datos de demostración.
  reservas: `SELECT code AS codigo, showtime_id AS funcion, status AS estado, payment_method AS metodo,
      total_cents / 100.0 AS total, created_at AS creada
    FROM reservations WHERE session_id <> 'demo' ORDER BY id DESC LIMIT 30`,
};

const name = positionals[0] ?? "resumen";
const sql = QUERIES[name];
if (!sql) throw new Error(`Consulta desconocida «${name}». Usa: ${Object.keys(QUERIES).join(", ")}.`);
if (!existsSync(values.base)) throw new Error(`No existe ${values.base}. Abre la cartelera una vez para crearla o indica --base.`);

const database = new DatabaseSync(values.base, { readOnly: true });
try {
  const rows = database.prepare(sql).all();
  console.log(`${name} · ${values.base}`);
  if (rows.length === 0) console.log(name === "duplicados" ? "Ningún asiento vendido dos veces." : "Sin resultados.");
  else console.table(rows.map((row) => ({ ...row })));
} finally {
  database.close();
}
