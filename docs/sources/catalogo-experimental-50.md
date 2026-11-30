# Catálogo experimental: 50 películas reales, no cartelera vigente

El módulo [cinema-experimental-catalog.ts](../../src/server/cinema-experimental-catalog.ts) exporta una lista estática de **50 títulos distintos**: importa sin modificar los diez de REAL_MOVIES y añade cuarenta películas históricas. Sirve para comparar cargas de 10/50 registros en el laboratorio educativo. **No representa cincuenta estrenos ni disponibilidad comercial actual.** No introduce retrasos, llamadas de red en runtime, cambios SQL, UI ni contratos.

## Qué revisar primero

1. Comprobar los primeros diez contra [la procedencia anterior](cartelera-multicines.md): datos, orden, fechas y rutas permanecen intactos.
2. Contrastar los cuarenta históricos con sus fichas públicas de CineYa México y los hashes de sus carteles locales.
3. Ejecutar la validación estática indicada al final. La integración HTTP y la medición real de carga quedan a cargo de las tareas backend/UI; cincuenta entradas no garantizan lentitud.

## Fuentes, fechas y grado de evidencia

| Grupo | Fuente y condición | Qué se afirma |
| --- | --- | --- |
| Primeros ocho | Evidencia primaria previa del DOM de [Multicines](https://www.multicines.com.ec/) y secundaria de [CineYa CCI](https://cineya.lat/ec/cine/multicines-cci-inaquito/), 2026-11-29 | Se conserva esa observación histórica, incluidas las clasificaciones; no se ha vuelto a consultar la fuente primaria en esta tarea. |
| Originales nueve y diez | Solo fuente secundaria CineYa Ecuador, 2026-11-29 | Sin corroboración oficial; clasificación «No verificada». |
| Cuarenta incorporaciones | Fichas públicas de archivo de CineYa México, consultadas 2026-11-30 UTC | Películas históricas reales; metadatos secundarios, sin corroboración primaria nueva ni afirmación de exhibición actual en México o Ecuador. |

Las nuevas fichas se descubrieron mediante [sitemap.xml](https://cineya.lat/sitemap.xml) → [sitemap-mx.xml](https://cineya.lat/sitemap-mx.xml). Se eligieron cuarenta fichas canónicas de películas históricas, no páginas por ciudad ni copias numeradas. Se descartó la necesidad de completar el conjunto con estrenos futuros o eventos de concierto. Géneros y duración de las cuarenta entradas proceden literalmente del JSON-LD Movie (los géneros múltiples se unen con « / »). No se certifica el metraje de una edición concreta ni una clasificación oficial por país: todas las incorporaciones indican **«No verificada»**. Los resúmenes son redacción breve original en español, no textos promocionales copiados.

La fecha sourceCheckedAt de las incorporaciones es **2026-11-30**, según el reloj UTC observado en las respuestas de esta investigación; las diez fechas originales siguen en 2026-11-29. Las cuarenta fichas respondieron HTTP 200 entre 01:30:38 y 01:30:44 UTC. La fecha del sitemap (lastmod 2026-11-29) no se usa como fecha de estreno ni prueba de vigencia.

## Inventario y metadatos

P = corroboración primaria histórica anterior; S = fuente secundaria; H = incorporación histórica, sin comprobación de disponibilidad actual. Los números son solo índices de revisión, no títulos ni identificadores de películas.

| Nº | Película y ficha exacta | Género secundario | Duración secundaria | Clasificación | Estado / fecha de consulta |
| --- | --- | --- | --- | --- | --- |
| 1 | [Los Juegos Del Hambre: amanecer en la cosecha](https://cineya.lat/ec/pelicula/los-juegos-del-hambre-amanecer-en-la-cosecha/) | Aventura | 150 min | +12 años | P histórica + S / 2026-11-29 |
| 2 | [Hechizo: Bienvenidos a Hexe](https://cineya.lat/ec/pelicula/hechizo-bienvenidos-a-hexe/) | Animación | 109 min | Todo público | P histórica + S / 2026-11-29 |
| 3 | [La Nueva Focker](https://cineya.lat/ec/pelicula/la-nueva-focker/) | Comedia | 105 min | +12 años | P histórica + S / 2026-11-29 |
| 4 | [Ebenezer y los Fantasmas de Navidad](https://cineya.lat/ec/pelicula/ebenezer-y-los-fantasmas-de-navidad/) | Fantasía | 115 min | -12 bajo supervisión | P histórica + S / 2026-11-29 |
| 5 | [Yo Soy Rocky](https://cineya.lat/ec/pelicula/yo-soy-rocky/) | Drama | 128 min | -12 bajo supervisión | P histórica + S / 2026-11-29 |
| 6 | [Shrek: 25 Aniversario](https://cineya.lat/ec/pelicula/25-aniversario-shrek/) | Animación | 90 min | Todo público | P histórica + S / 2026-11-29 |
| 7 | [Ramayana: El Nacimiento de una Leyenda](https://cineya.lat/ec/pelicula/ramayana-el-nacimiento-de-una-leyenda/) | Aventura | 167 min | +12 años | P histórica + S / 2026-11-29 |
| 8 | [El Gato con Sombrero](https://cineya.lat/ec/pelicula/el-gato-con-sombrero/) | Animación | 107 min | Todo público | P histórica + S / 2026-11-29 |
| 9 | [Godzilla Minus Zero](https://cineya.lat/ec/pelicula/godzilla-minus-zero/) | Acción | 135 min | No verificada | S; primaria no corroborada / 2026-11-29 |
| 10 | [Quiero Tu Sexo](https://cineya.lat/ec/pelicula/quiero-tu-sexo/) | Comedia | 90 min | No verificada | S; primaria no corroborada / 2026-11-29 |
| 11 | [Amores perros](https://cineya.lat/mx/pelicula/amores-perros/) | Drama / Suspenso | 154 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 12 | [El secreto de sus ojos](https://cineya.lat/mx/pelicula/el-secreto-de-sus-ojos/) | Drama / Misterio | 124 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 13 | [Sicario: El día del soldado](https://cineya.lat/mx/pelicula/sicario-el-dia-del-soldado/) | Acción / Crimen | 122 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 14 | [Babel](https://cineya.lat/mx/pelicula/babel/) | Drama | 143 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 15 | [El hoyo](https://cineya.lat/mx/pelicula/el-hoyo/) | Ciencia Ficción / Misterio / Terror | 95 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 16 | [[•REC]](https://cineya.lat/mx/pelicula/rec/) | Misterio / Suspenso / Terror | 75 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 17 | [La sociedad de la nieve](https://cineya.lat/mx/pelicula/la-sociedad-de-la-nieve/) | Aventura / Drama | 145 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 18 | [Roma](https://cineya.lat/mx/pelicula/roma/) | Drama | 134 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 19 | [El mexicano](https://cineya.lat/mx/pelicula/el-mexicano/) | Acción / Crimen / Suspenso | 97 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 20 | [El orfanato](https://cineya.lat/mx/pelicula/el-orfanato/) | Drama / Misterio / Terror | 105 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 21 | [Cadena perpetua](https://cineya.lat/mx/pelicula/cadena-perpetua/) | Drama | 136 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 22 | [El caballero oscuro](https://cineya.lat/mx/pelicula/el-caballero-oscuro/) | Crimen / Suspenso | 152 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 23 | [Todo sobre mi madre](https://cineya.lat/mx/pelicula/todo-sobre-mi-madre/) | Comedia / Drama | 97 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 24 | [El infierno](https://cineya.lat/mx/pelicula/el-infierno/) | Comedia / Crimen / Drama | 148 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 25 | [Origen](https://cineya.lat/mx/pelicula/origen/) | Aventura / Ciencia Ficción / Suspenso | 148 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 26 | [El padrino](https://cineya.lat/mx/pelicula/el-padrino/) | Crimen / Drama | 175 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 27 | [El club de la lucha](https://cineya.lat/mx/pelicula/el-club-de-la-lucha/) | Crimen / Drama / Suspenso | 139 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 28 | [Forrest Gump](https://cineya.lat/mx/pelicula/forrest-gump/) | Drama / Romance | 142 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 29 | [Interstellar](https://cineya.lat/mx/pelicula/interstellar/) | Aventura / Ciencia Ficción | 168 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 30 | [El señor de los anillos: El retorno del rey](https://cineya.lat/mx/pelicula/el-senor-de-los-anillos-el-retorno-del-rey/) | Aventura / Fantasía | 200 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 31 | [El señor de los anillos: La comunidad del anillo](https://cineya.lat/mx/pelicula/el-senor-de-los-anillos-la-comunidad-del-anillo/) | Aventura / Fantasía | 178 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 32 | [Nueve reinas](https://cineya.lat/mx/pelicula/nueve-reinas/) | Crimen / Drama / Suspenso | 115 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 33 | [Celda 211](https://cineya.lat/mx/pelicula/celda-211/) | Acción / Crimen / Drama | 107 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 34 | [Licencia para matar](https://cineya.lat/mx/pelicula/licencia-para-matar/) | Acción / Aventura / Suspenso | 127 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 35 | [El señor de los anillos: Las dos torres](https://cineya.lat/mx/pelicula/el-senor-de-los-anillos-las-dos-torres/) | Aventura / Fantasía | 179 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 36 | [Seven](https://cineya.lat/mx/pelicula/seven/) | Crimen / Misterio | 126 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 37 | [Durante la tormenta](https://cineya.lat/mx/pelicula/durante-la-tormenta/) | Drama / Fantasía / Misterio | 129 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 38 | [La lista de Schindler](https://cineya.lat/mx/pelicula/la-lista-de-schindler/) | Drama / Historia | 196 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 39 | [La ley de Herodes](https://cineya.lat/mx/pelicula/la-ley-de-herodes/) | Comedia / Crimen / Drama | 122 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 40 | [El caballero oscuro: La leyenda renace](https://cineya.lat/mx/pelicula/el-caballero-oscuro-la-leyenda-renace/) | Crimen / Suspenso | 164 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 41 | [Django desencadenado](https://cineya.lat/mx/pelicula/django-desencadenado/) | Drama / Western | 165 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 42 | [El silencio de los corderos](https://cineya.lat/mx/pelicula/el-silencio-de-los-corderos/) | Crimen / Drama / Terror | 118 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 43 | [Salvar al soldado Ryan](https://cineya.lat/mx/pelicula/salvar-al-soldado-ryan/) | Drama / Guerra | 169 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 44 | [Malditos bastardos](https://cineya.lat/mx/pelicula/malditos-bastardos/) | Drama / Guerra | 146 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 45 | [El imperio contraataca](https://cineya.lat/mx/pelicula/el-imperio-contraataca/) | Aventura / Ciencia Ficción / Fantasía | 127 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 46 | [La guerra de las galaxias](https://cineya.lat/mx/pelicula/la-guerra-de-las-galaxias/) | Acción / Aventura / Fantasía | 125 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 47 | [La milla verde](https://cineya.lat/mx/pelicula/la-milla-verde/) | Crimen / Drama / Fantasía | 188 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 48 | [Infiltrados](https://cineya.lat/mx/pelicula/infiltrados/) | Crimen / Drama / Suspenso | 151 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 49 | [Joker](https://cineya.lat/mx/pelicula/joker/) | Drama | 121 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |
| 50 | [Uno de los nuestros](https://cineya.lat/mx/pelicula/uno-de-los-nuestros/) | Crimen / Drama | 145 min | No verificada | H / S; sin primaria nueva / 2026-11-30 |

## Carteles locales y lista de hashes de origen

Los cuarenta nuevos archivos están en public/posters/experimental/; los diez importados conservan public/posters/catalog/. Para cada descarga nueva se exigió HTTP 200, MIME image/webp, firma RIFF/WEBP y decodificación completa con Sharp instalado antes de escribir el archivo público. No se reencodificaron ni agrandaron los recursos; cada SHA-256 coincide con el nombre hash de la imagen original. Se revisaron visualmente dos láminas de veinte carteles: corresponden a las películas, con variantes de título regional/idioma como «Érase una vez en México» (El mexicano), «Inception» (Origen), «Rescatando al soldado Ryan» y «Goodfellas» (Uno de los nuestros). No son placeholders. No se añaden logos separados; se conserva el arte original del cartel.

Las descargas nuevas ocurrieron el **2026-11-30 entre 01:31:02 y 01:31:05 UTC**. Los orígenes de las diez anteriores se conservan del manifiesto del 2026-11-29, sin nueva descarga; los cincuenta archivos locales se volvieron a decodificar y verificar por hash el 2026-11-30.

Rutas de la tabla relativas a public/posters/. La URL es la imagen exacta del JSON-LD, no una página genérica.

| Archivo local | URL de imagen fuente | Dimensiones | Bytes | SHA-256 |
| --- | --- | --- | --- | --- |
| catalog/los-juegos-del-hambre-amanecer-en-la-cosecha.webp | [Origen](https://cineya.lat/posters/37/37893ed3dc5a118b40c144facf1a65d8085f7c746f1af2d93b92da7df069b887.webp) | 300 × 429 | 18676 | 37893ed3dc5a118b40c144facf1a65d8085f7c746f1af2d93b92da7df069b887 |
| catalog/hechizo-bienvenidos-a-hexe.webp | [Origen](https://cineya.lat/posters/c9/c9fb302e4a59985e0513c0753ee719072254e2e50c6e008415f10d332a918aed.webp) | 300 × 450 | 25368 | c9fb302e4a59985e0513c0753ee719072254e2e50c6e008415f10d332a918aed |
| catalog/la-nueva-focker.webp | [Origen](https://cineya.lat/posters/29/29270d60215f2a61462624e11c8e5a3202efb2bc6bacf10c5d3b8ae32a83dcf1.webp) | 300 × 447 | 17296 | 29270d60215f2a61462624e11c8e5a3202efb2bc6bacf10c5d3b8ae32a83dcf1 |
| catalog/ebenezer-y-los-fantasmas-de-navidad.webp | [Origen](https://cineya.lat/posters/8e/8e3e109af49f06d2b3a0534cce3ebb659dd51cca62e775a4a323bc6d1dc02fd0.webp) | 300 × 429 | 18424 | 8e3e109af49f06d2b3a0534cce3ebb659dd51cca62e775a4a323bc6d1dc02fd0 |
| catalog/yo-soy-rocky.webp | [Origen](https://cineya.lat/posters/0e/0edb50a7a6dc243870eb1e7970cd8ce44788aa5e0658d621792df75d449b0bd9.webp) | 300 × 429 | 11862 | 0edb50a7a6dc243870eb1e7970cd8ce44788aa5e0658d621792df75d449b0bd9 |
| catalog/25-aniversario-shrek.webp | [Origen](https://cineya.lat/posters/eb/eb5d9467be765e35427704e9ce588b0274a1a5d3bd0841a8613a8bc80ccf3934.webp) | 300 × 447 | 17312 | eb5d9467be765e35427704e9ce588b0274a1a5d3bd0841a8613a8bc80ccf3934 |
| catalog/ramayana-el-nacimiento-de-una-leyenda.webp | [Origen](https://cineya.lat/posters/9d/9dddddf82032d0375d36c91c0935d3d2aef8ee451e9de8db45746ce3782e6fc8.webp) | 300 × 447 | 27184 | 9dddddf82032d0375d36c91c0935d3d2aef8ee451e9de8db45746ce3782e6fc8 |
| catalog/el-gato-con-sombrero.webp | [Origen](https://cineya.lat/posters/54/5401c1c5d2f809087fbac403bc706eb98c79791e120d170ab9f3381ec4d92d05.webp) | 300 × 429 | 14976 | 5401c1c5d2f809087fbac403bc706eb98c79791e120d170ab9f3381ec4d92d05 |
| catalog/godzilla-minus-zero.webp | [Origen](https://cineya.lat/posters/cb/cb8479ee040f2f40075373f4ca9b238e1fec3395db33f33f580ea20e524db8e0.webp) | 300 × 429 | 29618 | cb8479ee040f2f40075373f4ca9b238e1fec3395db33f33f580ea20e524db8e0 |
| catalog/quiero-tu-sexo.webp | [Origen](https://cineya.lat/posters/28/28301dbe7dcd57aa43cd72f49090d222a9549edab7ac953b4c560d38d764779d.webp) | 300 × 447 | 15732 | 28301dbe7dcd57aa43cd72f49090d222a9549edab7ac953b4c560d38d764779d |
| experimental/amores-perros.webp | [Origen](https://cineya.lat/posters/40/40a2f82bf9eb85deaa376c28c6a4d5be1a5d16b40d950c323a3444f34ab66285.webp) | 240 × 320 | 9972 | 40a2f82bf9eb85deaa376c28c6a4d5be1a5d16b40d950c323a3444f34ab66285 |
| experimental/el-secreto-de-sus-ojos.webp | [Origen](https://cineya.lat/posters/a9/a999f435db66f4bd16c93b22d13f4cfbb0ccafebde273d4873e97de71e666949.webp) | 240 × 320 | 10744 | a999f435db66f4bd16c93b22d13f4cfbb0ccafebde273d4873e97de71e666949 |
| experimental/sicario-el-dia-del-soldado.webp | [Origen](https://cineya.lat/posters/0f/0f28f7230fb6e6c2d2a6288e2b07bf7baafc02420ac6668636eb5d1dfa3c03ec.webp) | 240 × 320 | 17712 | 0f28f7230fb6e6c2d2a6288e2b07bf7baafc02420ac6668636eb5d1dfa3c03ec |
| experimental/babel.webp | [Origen](https://cineya.lat/posters/14/14e9536fc9f1c3da2a3f1595865b7936c514bb4a4f5ee204cd8beea3fee41fa9.webp) | 240 × 320 | 11294 | 14e9536fc9f1c3da2a3f1595865b7936c514bb4a4f5ee204cd8beea3fee41fa9 |
| experimental/el-hoyo.webp | [Origen](https://cineya.lat/posters/ff/ff0bdd4c81dcf2a7b05032956aed010ccaf8fe61ba98fa22b08f80c88325db3b.webp) | 240 × 336 | 7486 | ff0bdd4c81dcf2a7b05032956aed010ccaf8fe61ba98fa22b08f80c88325db3b |
| experimental/rec.webp | [Origen](https://cineya.lat/posters/a2/a2706cdf80f0563b75aec7fb117384e7baa2a9ef803ce13c978aba812284a674.webp) | 240 × 320 | 7074 | a2706cdf80f0563b75aec7fb117384e7baa2a9ef803ce13c978aba812284a674 |
| experimental/la-sociedad-de-la-nieve.webp | [Origen](https://cineya.lat/posters/4d/4d08ed9a169142103bfa5e848f38b9398a1cda1b64e1699d61963542082995c0.webp) | 240 × 336 | 12770 | 4d08ed9a169142103bfa5e848f38b9398a1cda1b64e1699d61963542082995c0 |
| experimental/roma.webp | [Origen](https://cineya.lat/posters/2b/2b2ebc3c3de2ca989235faa8e87e75dd1d983ddb0310674dcc0877dddd4ab02c.webp) | 240 × 336 | 10862 | 2b2ebc3c3de2ca989235faa8e87e75dd1d983ddb0310674dcc0877dddd4ab02c |
| experimental/el-mexicano.webp | [Origen](https://cineya.lat/posters/d0/d0b153dc20981ee61501e071181384c16ebdecbeed1a5e1f1efc107bff7f4a2c.webp) | 240 × 320 | 20028 | d0b153dc20981ee61501e071181384c16ebdecbeed1a5e1f1efc107bff7f4a2c |
| experimental/el-orfanato.webp | [Origen](https://cineya.lat/posters/21/2138a2e5f43d8def87b921bd96ea10f924f1036c038f6679305b26af4043850b.webp) | 240 × 320 | 8240 | 2138a2e5f43d8def87b921bd96ea10f924f1036c038f6679305b26af4043850b |
| experimental/cadena-perpetua.webp | [Origen](https://cineya.lat/posters/6f/6fa13490c02334a3a00eac294889051e4c52648755256931871ab1a721e5ae07.webp) | 240 × 320 | 15810 | 6fa13490c02334a3a00eac294889051e4c52648755256931871ab1a721e5ae07 |
| experimental/el-caballero-oscuro.webp | [Origen](https://cineya.lat/posters/f2/f257b1854b2cbefc40c168147e3ca6755363bb0be889fdf1c230080bacbc63b1.webp) | 240 × 320 | 13324 | f257b1854b2cbefc40c168147e3ca6755363bb0be889fdf1c230080bacbc63b1 |
| experimental/todo-sobre-mi-madre.webp | [Origen](https://cineya.lat/posters/0f/0fa85c6f51b750cfff802e70bcd464cf658329658087e1171034bfd4708c1beb.webp) | 240 × 336 | 12470 | 0fa85c6f51b750cfff802e70bcd464cf658329658087e1171034bfd4708c1beb |
| experimental/el-infierno.webp | [Origen](https://cineya.lat/posters/df/df19df8899a493e002451a7a4e3fb1c35d26e9eb1616b6c599d73d62e5868dcb.webp) | 240 × 336 | 12892 | df19df8899a493e002451a7a4e3fb1c35d26e9eb1616b6c599d73d62e5868dcb |
| experimental/origen.webp | [Origen](https://cineya.lat/posters/f2/f2078bfbc15d1cc745f4a1e5e9c34ffcd93fede6da9eb8f6b147f77690dcd1d5.webp) | 240 × 360 | 18642 | f2078bfbc15d1cc745f4a1e5e9c34ffcd93fede6da9eb8f6b147f77690dcd1d5 |
| experimental/el-padrino.webp | [Origen](https://cineya.lat/posters/07/07c52c42e2c2b1006283a8dbe5dec649d046b1724aa14b8601a6fbeda4c5d8bc.webp) | 240 × 320 | 8752 | 07c52c42e2c2b1006283a8dbe5dec649d046b1724aa14b8601a6fbeda4c5d8bc |
| experimental/el-club-de-la-lucha.webp | [Origen](https://cineya.lat/posters/0e/0e11dbb134ace8c6dc70f02c2ee8db5fae37bcee88c74ba7e3c094a597356e52.webp) | 240 × 320 | 14626 | 0e11dbb134ace8c6dc70f02c2ee8db5fae37bcee88c74ba7e3c094a597356e52 |
| experimental/forrest-gump.webp | [Origen](https://cineya.lat/posters/6b/6b22301f7ab827716534df07044be7078aa94fc5084bda7f165197e7fee78658.webp) | 240 × 320 | 8630 | 6b22301f7ab827716534df07044be7078aa94fc5084bda7f165197e7fee78658 |
| experimental/interstellar.webp | [Origen](https://cineya.lat/posters/90/90289035df9dafd0d341d40240aa5c57d878e906edfd213f169a6f0a540a720e.webp) | 240 × 360 | 21186 | 90289035df9dafd0d341d40240aa5c57d878e906edfd213f169a6f0a540a720e |
| experimental/el-senor-de-los-anillos-el-retorno-del-rey.webp | [Origen](https://cineya.lat/posters/38/382f073ce33ea23cfd87c30ba4fe022cb9c6731cfef25aa568503cd0e0e61494.webp) | 240 × 360 | 14172 | 382f073ce33ea23cfd87c30ba4fe022cb9c6731cfef25aa568503cd0e0e61494 |
| experimental/el-senor-de-los-anillos-la-comunidad-del-anillo.webp | [Origen](https://cineya.lat/posters/6a/6a200264e0ddf6b42cc2d75ca377a490b8f9fdbae19d18a5e67a74fe3f43d4a4.webp) | 240 × 360 | 17120 | 6a200264e0ddf6b42cc2d75ca377a490b8f9fdbae19d18a5e67a74fe3f43d4a4 |
| experimental/nueve-reinas.webp | [Origen](https://cineya.lat/posters/5b/5bb7674b4298a0c04cb2a3069c915ce524d0e035a290964a8cb8cb235b3d966e.webp) | 240 × 320 | 12166 | 5bb7674b4298a0c04cb2a3069c915ce524d0e035a290964a8cb8cb235b3d966e |
| experimental/celda-211.webp | [Origen](https://cineya.lat/posters/b6/b612fda2189957be6993de8af23c1383dd4afce0bdd2446a47f27f001548e4c5.webp) | 240 × 320 | 6780 | b612fda2189957be6993de8af23c1383dd4afce0bdd2446a47f27f001548e4c5 |
| experimental/licencia-para-matar.webp | [Origen](https://cineya.lat/posters/7c/7ca71d9e222a30bb64e62b6e6b72b0ebcce7490c79a23833b0776ba42e442576.webp) | 240 × 320 | 11622 | 7ca71d9e222a30bb64e62b6e6b72b0ebcce7490c79a23833b0776ba42e442576 |
| experimental/el-senor-de-los-anillos-las-dos-torres.webp | [Origen](https://cineya.lat/posters/2c/2c3d3a35095ab9cf25e2608291aff4296a8986432d3a4a297bd63a0cf785381e.webp) | 240 × 360 | 12786 | 2c3d3a35095ab9cf25e2608291aff4296a8986432d3a4a297bd63a0cf785381e |
| experimental/seven.webp | [Origen](https://cineya.lat/posters/06/06bb5a08db8badef208d6900dd18d783602b10d8a76ec6be5a9995b37497b3b0.webp) | 240 × 336 | 10782 | 06bb5a08db8badef208d6900dd18d783602b10d8a76ec6be5a9995b37497b3b0 |
| experimental/durante-la-tormenta.webp | [Origen](https://cineya.lat/posters/95/95bec2ce841b1382858a24679c1a94c2b57bdad66275371f86fa0d0bf7eb69d0.webp) | 240 × 320 | 18244 | 95bec2ce841b1382858a24679c1a94c2b57bdad66275371f86fa0d0bf7eb69d0 |
| experimental/la-lista-de-schindler.webp | [Origen](https://cineya.lat/posters/ea/eaa34686dfa02f289fe49a137f2739aee1c19d44467799af6b1dbbf06bb93431.webp) | 240 × 320 | 13506 | eaa34686dfa02f289fe49a137f2739aee1c19d44467799af6b1dbbf06bb93431 |
| experimental/la-ley-de-herodes.webp | [Origen](https://cineya.lat/posters/fe/fe9c6fa8543ca0c3a5831762fcfd38d68d365071ac8b8f0776b285f7860f2766.webp) | 240 × 336 | 15986 | fe9c6fa8543ca0c3a5831762fcfd38d68d365071ac8b8f0776b285f7860f2766 |
| experimental/el-caballero-oscuro-la-leyenda-renace.webp | [Origen](https://cineya.lat/posters/7d/7d65cfb0b27b3b7591726bba6fc25e6eecf4f443514bca90d55f9772d71bbe9d.webp) | 240 × 360 | 13700 | 7d65cfb0b27b3b7591726bba6fc25e6eecf4f443514bca90d55f9772d71bbe9d |
| experimental/django-desencadenado.webp | [Origen](https://cineya.lat/posters/5b/5bd57490dcc3e8d790c6ecce2d506ecebe7b363974b5ad59b650c57003d87075.webp) | 240 × 320 | 15870 | 5bd57490dcc3e8d790c6ecce2d506ecebe7b363974b5ad59b650c57003d87075 |
| experimental/el-silencio-de-los-corderos.webp | [Origen](https://cineya.lat/posters/9c/9c91090e4f00d4c1738b95e952404f77b95c82454cdcf296de8eece1520fcaa9.webp) | 240 × 320 | 10722 | 9c91090e4f00d4c1738b95e952404f77b95c82454cdcf296de8eece1520fcaa9 |
| experimental/salvar-al-soldado-ryan.webp | [Origen](https://cineya.lat/posters/64/640f61d7059f02879de336e06b6d45af15b654b22fea2f60d97d1a0db9f0ad42.webp) | 240 × 320 | 9030 | 640f61d7059f02879de336e06b6d45af15b654b22fea2f60d97d1a0db9f0ad42 |
| experimental/malditos-bastardos.webp | [Origen](https://cineya.lat/posters/0e/0ea30955f5eebe95f7f88355e78101c9bc455762739f0bc14b6bdaa8a95e36fe.webp) | 240 × 320 | 13748 | 0ea30955f5eebe95f7f88355e78101c9bc455762739f0bc14b6bdaa8a95e36fe |
| experimental/el-imperio-contraataca.webp | [Origen](https://cineya.lat/posters/ca/ca0cfe03a3f8dc49e38022de8aa218db8a1b323357a7c231d300f30b366a84ec.webp) | 240 × 320 | 16560 | ca0cfe03a3f8dc49e38022de8aa218db8a1b323357a7c231d300f30b366a84ec |
| experimental/la-guerra-de-las-galaxias.webp | [Origen](https://cineya.lat/posters/ac/acf5dfa66dae11417abd0a77cf9e90dcd58f5bd7c2c7c7c5e9aef62ea605e827.webp) | 240 × 320 | 15294 | acf5dfa66dae11417abd0a77cf9e90dcd58f5bd7c2c7c7c5e9aef62ea605e827 |
| experimental/la-milla-verde.webp | [Origen](https://cineya.lat/posters/94/94b488f6997385307c450ed219cca8da6d8c55871f5eb8ce694fed7b0ec250ac.webp) | 240 × 320 | 9132 | 94b488f6997385307c450ed219cca8da6d8c55871f5eb8ce694fed7b0ec250ac |
| experimental/infiltrados.webp | [Origen](https://cineya.lat/posters/d1/d1c851e03402194dbf2fecf485850ffc34a28088f1be6640ed36bebe4628465a.webp) | 240 × 320 | 18184 | d1c851e03402194dbf2fecf485850ffc34a28088f1be6640ed36bebe4628465a |
| experimental/joker.webp | [Origen](https://cineya.lat/posters/d2/d2e58c7861437e608928c6f43977d5067e98d6c754166b81d2e11f9bf777334b.webp) | 240 × 360 | 14966 | d2e58c7861437e608928c6f43977d5067e98d6c754166b81d2e11f9bf777334b |
| experimental/uno-de-los-nuestros.webp | [Origen](https://cineya.lat/posters/6e/6e89589c66c0cf3050f72e18125ab1e638859d5cd6667457a53bb8cf9f0c6946.webp) | 240 × 336 | 11292 | 6e89589c66c0cf3050f72e18125ab1e638859d5cd6667457a53bb8cf9f0c6946 |

## Comprobaciones observadas

Validación focalizada: `node odd/research/experimental/validate.mjs` (helper local ignorado; requiere las dependencias ya instaladas del repositorio). Salida 0 el 2026-11-30T01:32:43.985Z. No escribe fuera de odd/research/experimental/.

- 50 registros, 50 IDs y 50 títulos normalizados únicos; ningún título ficticio ni clon numerado.
- Primeros diez idénticos en contenido y orden; referencias importadas directamente de REAL_MOVIES.
- TypeScript estricto focalizado sobre el módulo y sus imports, sin emitir archivos: cero diagnósticos. No sustituye el build integrado.
- 50 rutas locales existentes, 50 firmas WebP, 50 decodificaciones completas y 50 SHA-256 distintos coincidentes con los manifiestos.
- 40 fichas y sus 40 carteles nuevos: HTTP 200; MIME image/webp observado en todos los carteles. Fuentes y URLs de imagen HTTPS en las 50 entradas.
- Nuevos carteles: **524.176 bytes**. Total de los 50 carteles: **720.624 bytes** (solo archivos WebP, no transferencia medida ni coste de la página).
- No se ejecutaron suites amplias, build, navegador de producto, prueba HTTP ni evaluación de lentitud. Datos/assets estáticos: sin RED/GREEN significativo; la tarea backend probará públicamente el conteo del catálogo.

## Fallos y límites de la investigación

- Descubrimiento finito: 6 peticiones de sitemap (raíz, índice alternativo y ec/mx/ar/es), 40 fichas y 40 imágenes; sin reintentos, credenciales, API privada ni evasión de autenticación.
- [sitemap_index.xml](https://cineya.lat/sitemap_index.xml) respondió 404. La raíz sitemap.xml sí respondió 200. [sitemap-es.xml](https://cineya.lat/sitemap-es.xml) respondió 404: el índice raíz no anunciaba España y no se siguió esa vía. Los sitemaps ec, mx y ar respondieron 200. Solo se usaron fichas mexicanas para las incorporaciones.
- El 401 de la API oficial directa ya estaba documentado: no se repitió ni se intentó sortear. No se abrió ningún perfil de navegador. No hubo fallos entre las 40 fichas/40 carteles seleccionados.
- Evidencia local ignorada: odd/research/experimental/selection.json (JSON-LD y timestamps por ficha), poster-manifest.json (HTTP, MIME, firma, bytes, hash, timestamp por descarga), validation.json (50 archivos), HTML de las fichas y sheet-0.png / sheet-1.png. Los helpers son de investigación, no dependencias de la aplicación.
- No se verificó nuevamente la disponibilidad ni la fuente primaria de los diez originales. Las duraciones y géneros secundarios pueden diferir de otras ediciones o catálogos. No se presenta una clasificación de edad inferida.

## Uso autorizado y exclusiones

La persona responsable confirmó explícitamente que tiene autorización para incluir los 50 carteles en la publicación pública de esta rama educativa. Se conserva su procedencia; esa confirmación no incorpora al repositorio una licencia de los titulares ni convierte las fuentes públicas en una licencia de explotación comercial. Otros usos o redistribuciones requieren revisar sus permisos. La aplicación sigue siendo un laboratorio local, no un despliegue de producción. No se incorporan recursos adicionales de marca.

Las fechas, funciones, salas, tarifas y pagos de CinemaSeat siguen siendo datos de demostración y no ofertas de los sitios citados. Esta entrega únicamente aporta datos estáticos y assets; no inicializa ni modifica bases de datos. La comparación de 10/50 debe usar métricas reales sin timers artificiales, throttling ni promesas de lentitud.
