# EP-03 · Rendimiento del catálogo sin paginación

**La cartelera envía y dibuja todas las películas a la vez.** Con 1.000 películas, la página pesa unas 47 veces más que con 10 y el navegador dibuja 1.000 carteles. Nada lo impide porque los requisitos no ponen límites medibles.

| Requisito | Qué dice | Qué le falta |
| --- | --- | --- |
| RF-001 | "Mostrar las películas disponibles en cartelera" | Cuántas, en qué orden, si se pagina |
| RNF-001 | "Rápido y eficiente" | Un umbral: tiempo, tamaño o dispositivo de referencia |
| RNF-009 | "Consultar la cartelera de manera rápida y fluida" | Volumen esperado y objetivo verificable |
| RNF-008 | "Escalable" | Hasta qué volumen y con qué degradación aceptable |

## Decisiones aplicadas

| Decisión | Valor | Dónde |
| --- | --- | --- |
| Volumen por defecto | **1.000 películas**: las 12 destacadas y 988 generadas con la misma estructura (título, sinopsis, género, duración, clasificación, idioma) | `src/server/demo-data.ts` |
| Volumen configurable | Variable de entorno `CINEMASEAT_CATALOG_SIZE` (de 1 a 50.000). Solo **añade** películas: para bajar el volumen usa otra base | `src/server/schema.ts` |
| Paginación | Ninguna: RF-001 leído literalmente | `src/app/ui/cartelera.tsx` |
| Funciones | Solo las 12 destacadas tienen funciones. **Las 988 generadas aparecen en cartelera, pero su ficha dice "No quedan funciones"** | `src/server/schema.ts` |

## Cómo reproducirlo

### A. Medición automática (recomendada para la evidencia)

```bash
npm run build
npm run ep03                                       # 10, 100, 500 y 1.000 películas, 3 repeticiones
npm run ep03 -- --volumenes 1000,5000 --repeticiones 5
```

El script arranca el servidor de producción una vez por volumen, cada uno con su propia base temporal. Imprime una tabla Markdown lista para el registro de resultados: fecha, commit, versión de Node, sistema, tiempo hasta el primer byte, tiempo total, tamaño del HTML y número de tarjetas.

### B. En el navegador (para el renderizado)

Cada volumen necesita su propia base, porque el volumen solo crece:

```bash
# Git Bash
CINEMASEAT_DATABASE_PATH=.data/catalogo-10.sqlite   CINEMASEAT_CATALOG_SIZE=10   npm start
CINEMASEAT_DATABASE_PATH=.data/catalogo-1000.sqlite CINEMASEAT_CATALOG_SIZE=1000 npm start
```

```powershell
# PowerShell
$env:CINEMASEAT_DATABASE_PATH = ".data/catalogo-1000.sqlite"; $env:CINEMASEAT_CATALOG_SIZE = "1000"; npm start
```

1. Abre `http://localhost:3000/cartelera` con DevTools abierto.
2. **Network:** marca *Disable cache*, recarga y anota el tamaño y el tiempo del documento `cartelera`. Repite con limitación de red *Fast 4G* y *Slow 4G*: en `localhost` la red no cuesta nada y oculta el problema.
3. **Performance:** graba una recarga y anota *Largest Contentful Paint* y la duración de *Rendering* y *Painting*.
4. Repite 3 veces por volumen, con el mismo navegador y sin otras pestañas.

## Línea base medida (referencia, no criterio de aceptación)

Ejecutado en este equipo el 29-11-2026, con el código de la rama `feature/catalogo-masivo`, Node 24.21.0, Windows 11, servidor y cliente en la misma máquina. Media de 3 ejecuciones:

| Películas | Primer byte | Total | HTML | Tarjetas |
| ---: | ---: | ---: | ---: | ---: |
| 10 | 9 ms | 9 ms | 36 KiB | 10 |
| 100 | 13 ms | 15 ms | 188 KiB | 100 |
| 500 | 38 ms | 43 ms | 866 KiB | 500 |
| 1.000 | 61 ms | 69 ms | 1.715 KiB | 1.000 |
| 5.000 | 248 ms | 279 ms | 8.524 KiB | 5.000 |

**Cómo leerlo:** el tiempo del servidor y el tamaño crecen de forma lineal con el catálogo. En `localhost` 70 ms parecen poco, pero 1,7 MB con *Slow 4G* tardan varios segundos, y el navegador dibuja 1.000 carteles SVG. No hay un umbral contra el que decir "falla", y eso es justo el hallazgo: RNF-001 y RNF-009 no son verificables tal como están escritos.

## Evidencia que hay que guardar

- La tabla del script, con fecha y commit.
- Capturas de Network (tamaño y tiempo del documento) y de Performance (LCP) por volumen, con y sin limitación de red.
- La ficha de una película generada (por ejemplo `/peliculas/500`) mostrando "No quedan funciones": la cartelera ofrece películas que no se pueden reservar.

## Refinamiento y repetición

Un requisito refinado podría ser: *"Con 1.000 películas y Fast 4G, la cartelera muestra las primeras 24 en menos de 2 s (LCP) y transfiere menos de 200 KiB; el resto se carga por páginas de 24"*. Con ese criterio se implementa la paginación y se repite **el mismo** script con los mismos volúmenes, sin presuponer la mejora.
