# Diez películas reales para la demostración local

Selección observada el **29 de noviembre de 2026**. Ocho títulos se corroboraron en la cartelera renderizada oficial de Multicines (complejo Scala); los diez tienen funciones fechadas ese día en la fuente secundaria CineYa para Multicines CCI. **Los dos últimos no se corroboraron directamente en el sitio oficial.** No se afirma disponibilidad en todos los complejos ni vigencia posterior.

## Fuentes y alcance

- Primaria: [cartelera oficial](https://www.multicines.com.ec/), cargada con Edge headless 158 y perfil nuevo. El HTML inicial solo contiene una envoltura JavaScript; el navegador mostró Scala, tarjetas y clasificaciones. Se excluyeron las tarjetas marcadas «Pre-venta».
- Secundaria: [Multicines CCI en CineYa](https://cineya.lat/ec/cine/multicines-cci-inaquito/). El JSON-LD MovieTheater contiene ScreeningEvent con startDate 2026-11-29 para los diez títulos seleccionados. La página declara actualización 2026-11-29T12:33:42Z. También incluye preventas futuras: no se usaron como evidencia de exhibición de hoy.
- Los enlaces de ficha en la tabla proporcionan duración, género y argumento en JSON-LD Movie; todas las duraciones proceden de CineYa, no de una comprobación independiente del metraje. Los resúmenes de CinemaSeat son breves y originales.
- Las clasificaciones de los ocho primeros proceden de las tarjetas oficiales. Para los dos restantes se muestra «No verificada», sin inventar una edad recomendada.
- La existencia de fichas oficiales indexadas con status INACTIVE (por ejemplo Scarlet y La empleada) **no** acredita cartelera actual y no motivó esta selección.

| Película y ficha de metadatos | Evidencia oficial hoy | Duración secundaria | Clasificación oficial |
| --- | --- | --- | --- |
| [Los Juegos Del Hambre: amanecer en la cosecha](https://cineya.lat/ec/pelicula/los-juegos-del-hambre-amanecer-en-la-cosecha/) | LOS JUEGOS DEL HAMBRE 6 | 150 min | +12 años |
| [Hechizo: Bienvenidos a Hexe](https://cineya.lat/ec/pelicula/hechizo-bienvenidos-a-hexe/) | HECHIZO | 109 min | Todo público |
| [La Nueva Focker](https://cineya.lat/ec/pelicula/la-nueva-focker/) | LA NUEVA FOCKER | 105 min | +12 años |
| [Ebenezer y los Fantasmas de Navidad](https://cineya.lat/ec/pelicula/ebenezer-y-los-fantasmas-de-navidad/) | EBENEZER | 115 min | -12 bajo supervisión |
| [Yo Soy Rocky](https://cineya.lat/ec/pelicula/yo-soy-rocky/) | YO SOY ROCKY | 128 min | -12 bajo supervisión |
| [Shrek: 25 Aniversario](https://cineya.lat/ec/pelicula/25-aniversario-shrek/) | SHREK ANIVERSARIO | 90 min | Todo público |
| [Ramayana: El Nacimiento de una Leyenda](https://cineya.lat/ec/pelicula/ramayana-el-nacimiento-de-una-leyenda/) | RAMAYANA | 167 min | +12 años |
| [El Gato con Sombrero](https://cineya.lat/ec/pelicula/el-gato-con-sombrero/) | EL GATO CON SOMBRERO | 107 min | Todo público |
| [Godzilla Minus Zero](https://cineya.lat/ec/pelicula/godzilla-minus-zero/) | No corroborada; solo CineYa CCI | 135 min | No verificada |
| [Quiero Tu Sexo](https://cineya.lat/ec/pelicula/quiero-tu-sexo/) | No corroborada; solo CineYa CCI | 90 min | No verificada |

## Carteles locales: procedencia por archivo

Los diez archivos se descargaron de las imágenes enlazadas por las fichas de CineYa, con HTTP 200, Content-Type de imagen y firma WebP. Se decodificaron con Sharp ya instalado y se inspeccionó visualmente una lámina conjunta: corresponden a los títulos y no son páginas HTML ni placeholders. No se reencodificaron los archivos entregados; el SHA-256 coincide con el nombre hash de origen. No hay dependencia de red al mostrar los carteles.

| Archivo bajo public/posters/catalog/ | Imagen original | Dimensiones reales | SHA-256 |
| --- | --- | --- | --- |
| los-juegos-del-hambre-amanecer-en-la-cosecha.webp | [CineYa](https://cineya.lat/posters/37/37893ed3dc5a118b40c144facf1a65d8085f7c746f1af2d93b92da7df069b887.webp) | 300 × 429 | 37893ed3dc5a118b40c144facf1a65d8085f7c746f1af2d93b92da7df069b887 |
| hechizo-bienvenidos-a-hexe.webp | [CineYa](https://cineya.lat/posters/c9/c9fb302e4a59985e0513c0753ee719072254e2e50c6e008415f10d332a918aed.webp) | 300 × 450 | c9fb302e4a59985e0513c0753ee719072254e2e50c6e008415f10d332a918aed |
| la-nueva-focker.webp | [CineYa](https://cineya.lat/posters/29/29270d60215f2a61462624e11c8e5a3202efb2bc6bacf10c5d3b8ae32a83dcf1.webp) | 300 × 447 | 29270d60215f2a61462624e11c8e5a3202efb2bc6bacf10c5d3b8ae32a83dcf1 |
| ebenezer-y-los-fantasmas-de-navidad.webp | [CineYa](https://cineya.lat/posters/8e/8e3e109af49f06d2b3a0534cce3ebb659dd51cca62e775a4a323bc6d1dc02fd0.webp) | 300 × 429 | 8e3e109af49f06d2b3a0534cce3ebb659dd51cca62e775a4a323bc6d1dc02fd0 |
| yo-soy-rocky.webp | [CineYa](https://cineya.lat/posters/0e/0edb50a7a6dc243870eb1e7970cd8ce44788aa5e0658d621792df75d449b0bd9.webp) | 300 × 429 | 0edb50a7a6dc243870eb1e7970cd8ce44788aa5e0658d621792df75d449b0bd9 |
| 25-aniversario-shrek.webp | [CineYa](https://cineya.lat/posters/eb/eb5d9467be765e35427704e9ce588b0274a1a5d3bd0841a8613a8bc80ccf3934.webp) | 300 × 447 | eb5d9467be765e35427704e9ce588b0274a1a5d3bd0841a8613a8bc80ccf3934 |
| ramayana-el-nacimiento-de-una-leyenda.webp | [CineYa](https://cineya.lat/posters/9d/9dddddf82032d0375d36c91c0935d3d2aef8ee451e9de8db45746ce3782e6fc8.webp) | 300 × 447 | 9dddddf82032d0375d36c91c0935d3d2aef8ee451e9de8db45746ce3782e6fc8 |
| el-gato-con-sombrero.webp | [CineYa](https://cineya.lat/posters/54/5401c1c5d2f809087fbac403bc706eb98c79791e120d170ab9f3381ec4d92d05.webp) | 300 × 429 | 5401c1c5d2f809087fbac403bc706eb98c79791e120d170ab9f3381ec4d92d05 |
| godzilla-minus-zero.webp | [CineYa](https://cineya.lat/posters/cb/cb8479ee040f2f40075373f4ca9b238e1fec3395db33f33f580ea20e524db8e0.webp) | 300 × 429 | cb8479ee040f2f40075373f4ca9b238e1fec3395db33f33f580ea20e524db8e0 |
| quiero-tu-sexo.webp | [CineYa](https://cineya.lat/posters/28/28301dbe7dcd57aa43cd72f49090d222a9549edab7ac953b4c560d38d764779d.webp) | 300 × 447 | 28301dbe7dcd57aa43cd72f49090d222a9549edab7ac953b4c560d38d764779d |

## Límites y permiso de uso

La autorización humana se limita a referencias y carteles reales para esta POC local. No se incorporan logos ni textos promocionales de Multicines a la interfaz; los propios carteles conservan su arte y créditos originales. La fuente pública **no acredita licencia de redistribución** ni permiso de explotación comercial. Antes de publicar la demo o redistribuir los recursos debe revisarse su autorización o sustituirse por material con derechos suficientes.

Las funciones, salas, asientos, fechas, importes y pagos de CinemaSeat son de demostración: no representan horarios, disponibilidad ni tarifas comerciales de estas fuentes. Este módulo solo exporta datos; no modifica registros, reservas ni bases existentes.

## Verificación y fallos de las fuentes

- La lectura sin JavaScript de la portada oficial no basta; la carga nativa sí mostró la cartelera.
- Se observaron endpoints movies y movies/sessions/now con status=ACTIVE en la red pública de la portada. La consulta directa sin sesión respondió **401 Unauthenticated**; no se añadieron credenciales ni se intentó eludir la restricción. Se usó el DOM visible como evidencia primaria.
- CineYa aporta 12 títulos con eventos del día y tres entradas adicionales de fechas futuras; se seleccionaron diez del día, no las quince entradas indiscriminadamente.
- La inspección de la galería local por navegador mostró una página de error de archivo; no se tomó como validación de imágenes. La decodificación posterior y revisión visual de la lámina con Sharp sí verificaron los diez WebP.
- Evidencia privada reproducible retenida en odd/research: official-dom.json, official-network.json (solo URLs públicas de cartelera y estados), cineya.html, selection.json, poster-manifest.json, poster-dimensions.json y posters-verified.png. Los perfiles de investigación son propios, sin reutilizar perfiles personales, y los procesos se cierran en finally. No deben publicarse esos perfiles.
