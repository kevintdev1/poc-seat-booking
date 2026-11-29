# Decisiones y supuestos de la IA

El recorrido de CinemaSeat se implementa **leyendo literalmente** los RF y RNF. Cada hueco que la IA rellenó queda registrado aquí como supuesto. Así, las inconsistencias son visibles y trazables, que es el objetivo didáctico del [README](../../README.md).

## Cómo leer este registro

1. **Decisiones del equipo:** las acordó una persona del equipo antes de implementar.
2. **Supuestos de la IA:** los eligió el asistente porque el requisito no los define. Cualquiera puede revisarse.
3. Cada supuesto indica el requisito ambiguo y el lugar del código donde se aplica.

## Decisiones del equipo

| Tema | Decisión acordada | Requisitos |
| --- | --- | --- |
| Ambigüedades | Implementar literalmente y documentar cada suposición | Todos |
| Selección temporal | Bloqueo con TTL fijo de 10 minutos y liberación automática | RF-014, RF-018 |
| Dos personas eligen el mismo asiento | **Vulnerable a propósito**: se comprueba y después se escribe, sin bloqueo ni restricción única | RNF-005, RNF-007 |
| Disponibilidad "en tiempo real" | Consulta periódica cada pocos segundos (*polling*) | RF-008, RNF-006 |

## Supuestos de la IA: datos de demostración

| Requisito ambiguo | Supuesto | Dónde |
| --- | --- | --- |
| PRD §3: "los datos se precargan" | Se crean solos en el primer acceso de negocio a SQLite, sin comando aparte ni interfaz de administración | `src/server/schema.ts` |
| RF-001: "películas disponibles" | 12 películas ficticias, siempre en cartelera; ninguna entra ni sale de cartelera | `src/server/demo-data.ts` |
| RF-005, RF-006: "horarios" y "fecha" | 3 salas con 5 horarios diarios (12:00 a 22:00) durante los próximos 7 días. Las funciones de días nuevos se generan al avanzar la fecha; las antiguas se conservan | `src/server/schema.ts` |
| RF-007: "información de la sala" | Una sala es un nombre y una cuadrícula de filas (A, B, C…) por número de asiento, sin pasillos ni asientos para movilidad reducida | `src/server/demo-data.ts` |
| RN-005: "características de la función y de los asientos" | Precio base por formato (2D $5,00; 3D $7,00) más $2,00 por asiento preferencial (las dos últimas filas). Sin días de descuento ni tarifas por edad | `src/server/domain.ts` |
| RF-009, RF-010: asientos ocupados | Cada función nueva nace con cerca del 10 % de asientos ocupados por una reserva de demostración pagada en caja, para que el mapa no esté vacío | `src/server/schema.ts` |
| Horas | Se usa la hora local del servidor, sin zona horaria explícita | `src/server/dates.ts` |
| Evolución del esquema | `PRAGMA user_version` (versión 1), sin sistema de migraciones | `src/server/schema.ts` |

## Supuestos de la IA: cartelera

| Requisito ambiguo | Supuesto | Dónde |
| --- | --- | --- |
| RF-001: "mostrar las películas" | Se muestran todas a la vez, ordenadas por título, sin paginación | `src/app/ui/cartelera.tsx` |
| RF-002: "información relevante" | Título, sinopsis, género, duración, clasificación e idioma. Sin reparto, tráiler ni carteles reales: el cartel es un dibujo generado | `src/app/ui/pelicula.tsx`, `src/app/ui/components/poster.tsx` |
| RF-003: "buscar y filtrar" (opcional) | Búsqueda por título con `LIKE` de SQLite y filtro por un solo género. `LIKE` solo ignora mayúsculas en letras ASCII: **buscar "orbita" no encuentra "Órbita cero"**. La prueba `tests/cartelera.test.mjs` deja constancia | `src/server/catalog.ts` |

## Supuestos de la IA: funciones y horarios

| Requisito ambiguo | Supuesto | Dónde |
| --- | --- | --- |
| RF-005: "horarios disponibles" | Solo se listan funciones que aún no empiezan; las de hoy desaparecen al llegar su hora | `src/server/showtimes.ts` |
| RF-006: "fecha de preferencia" | Se ofrecen los próximos 7 días. Una fecha inválida o fuera de rango muestra hoy sin avisar | `src/server/showtimes.ts` |
| RF-007: "información de la sala" | Nombre, filas, asientos por fila, formato, precio y disponibles, en `/funciones/[id]` | `src/app/ui/funcion.tsx` |
| RF-008: "mantener actualizada la disponibilidad" | El número de disponibles se calcula **al cargar la página**; no se refresca solo. Descuenta asientos de reservas confirmadas y **bloqueos vigentes**: si dos personas bloquean el mismo asiento, se descuenta dos veces | `src/server/showtimes.ts` |
| RN-001: "funciones disponibles" | Una función está disponible si no ha empezado. Si ya empezó, su página avisa y no admite reservas. Una función sin asientos libres aparece como "Agotada" | `src/app/ui/funcion.tsx`, `src/app/ui/pelicula.tsx` |

## Supuestos de la IA: sala y selección de asientos

| Requisito ambiguo | Supuesto | Dónde |
| --- | --- | --- |
| Identidad del usuario (no definida; autenticación excluida) | Cada navegador recibe una cookie anónima `cinemaseat_sesion` (`HttpOnly`, `SameSite=Lax`, sin `Secure` porque la POC corre en `http`). Solo identifica bloqueos y reservas | `src/server/session.ts` |
| RF-010: "disponibles, ocupados y seleccionados" | Solo existen esos tres estados. **Un asiento bloqueado por otra persona se muestra como "ocupado"**, aunque se libere a los 10 minutos | `src/server/seats.ts` |
| RF-011, RN-003: "uno o varios", "los que necesite" | No hay límite de asientos por persona ni por función | `src/server/seats.ts` |
| RF-014: "mantenerse disponibles mientras realiza su reserva" | Cada asiento se bloquea al pulsarlo, con su propio TTL de 10 minutos desde ese momento. Pulsar otro asiento no renueva los anteriores | `src/server/seats.ts` |
| RF-012: "modificar su selección" | Se quita un asiento volviéndolo a pulsar, o todos con "Quitar selección" | `src/app/ui/seat-map.tsx` |
| RF-008, RNF-006: "tiempo real" | El mapa se consulta cada 5 segundos mientras la página está abierta, también en pestañas en segundo plano | `src/app/ui/seat-map.tsx` |
| RNF-007: "integridad de las reservas" | **Escenario acordado:** al bloquear solo se comprueba que el asiento no esté en una reserva confirmada; los bloqueos ajenos no se vuelven a comprobar. Ver [reserva simultánea](../scenarios/reserva-simultanea.md) | `src/server/seats.ts` |
