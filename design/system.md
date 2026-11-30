# CinemaSeat · guía visual

**Referencia visual del proyecto.** La paleta y tipografía ya se aplican al inicio de la aplicación. Los tableros de componentes son demostraciones visuales, no reservas ni pagos reales.

## Ruta de revisión

1. Abre [el tablero de tokens](system.html).
2. Recorre [la guía interactiva](visual-guide/01-componentes.html): búsqueda, función, asientos y diálogo de muestra.
3. Revisa teclado, zoom al 200 % y pantallas de 375, 390 y 1440 px antes de adoptar.

## Referencia y decisiones

Referencia de inspiración: [Multicines Ecuador](https://www.multicines.com.ec). Se reutilizan patrones generales de interfaz de cine; la regla por defecto prohíbe logotipos, carteles, capturas y activos de terceros. La [actualización local de catálogo](../docs/decisions/catalogo-real-ux.md) tiene una única excepción humana: diez archivos locales de carteles reales con fuente identificada, sin marcas/logotipos ni afirmación de licencia de redistribución. La [fuente documentada](../docs/sources/cartelera-multicines.md) distingue ocho títulos corroborados en Scala oficial y diez en CineYa CCI al 29 de noviembre de 2026; no prueba vigencia posterior ni cartelera oficial completa, y no se autoriza publicar la demo. Los ejemplos de funciones, asientos y pagos son demostraciones locales, no evidencia de funcionalidad del producto.

El CSS observado aporta `hsla(41,97%,54%,1)` → `#FBB318` y `hsla(220,15%,7%,1)` → `#0F1115`. Un token legado `primary-hex` púrpura no se toma como identidad principal. Las referencias a Montserrat e Inter no son consistentes; esta propuesta usa exclusivamente fuentes del sistema. Los radios de búsqueda de 8 px y modal de 16 px inspiran la escala, no prueban todos los controles del sitio.

Las fechas y horarios de la guía adaptan esas capturas: día activo ámbar, horarios sin seleccionar con borde ámbar y texto blanco. Las insignias se adaptan a `--info` (muestra), sin incorporar el rosa comercial ni funciones de preventa. No se reproduce el fondo de cartel, el resplandor ni la navegación multicine. Todo lo no observado es una decisión local propuesta: paleta auxiliar, tipografía, estados y componentes. En el tablero original no se copian logotipos, carteles, textos comerciales ni activos: sus carteles SVG y títulos ficticios son originales de demostración. Esa referencia histórica no representa el catálogo ampliado de la aplicación; la excepción de carteles reales no exige reescribir el tablero ni sincronizar automáticamente la guía con el CSS. La firma visual es una franja de pantalla y un mapa de butacas inequívoco; el ámbar señala la acción, no decora toda la página.

## Tokens de color

| Variable | Valor | Uso / procedencia |
| --- | --- | --- |
| `--background` | `#0F1115` | Fondo; inspirado en CSS observado |
| `--surface` | `#181B22` | Panel; propuesta local |
| `--elevated` | `#222630` | Campo y superficies elevadas; local |
| `--foreground` | `#F5F6FA` | Texto principal; local |
| `--muted` | `#ADB5C6` | Texto secundario; local |
| `--primary` | `#FBB318` | Acción y selección; CSS observado |
| `--primary-foreground` | `#171300` | Texto oscuro sobre ámbar; local |
| `--border` | `#768196` | Límites reconocibles; local |
| `--success` | `#86D7AE` | Éxito con texto; local |
| `--danger` | `#FF9C99` | Error con texto; local |
| `--info` | `#9BBEFF` | Información con texto; local |
| `--focus` | `#C4B5FD` | Foco, nunca selección; local |

## Tipografía y medidas

Todas las medidas siguientes son propuestas locales. Los tableros comparten estos tokens; porcentajes, fracciones de grid, `auto`, `min-content`, `minmax`, `100%`, `0` y `none` son reglas de composición, no nuevos tokens de marca. Los SVG usan coordenadas geométricas propias, no una escala de espaciado adicional.

| Variable | Valor | Uso |
| --- | --- | --- |
| `--font-display` | `'Arial Black', 'Segoe UI', sans-serif` | Titulares cinematográficos, con moderación |
| `--font-body` | `'Segoe UI', Arial, sans-serif` | Lectura y controles |
| `--font-mono` | `ui-monospace, Consolas, monospace` | Valores y etiquetas técnicas |
| `--text-xs` | `0.75rem` | Etiquetas técnicas |
| `--text-sm` | `0.875rem` | Ayudas |
| `--text-base` | `1rem` | Cuerpo, campos y botones |
| `--text-lg` | `1.25rem` | Subtítulos |
| `--text-xl` | `2rem` | Títulos de sección |
| `--text-hero-mobile` | `2.5rem` | Titular móvil |
| `--text-hero` | `4rem` | Titular escritorio |
| `--leading-tight` | `1.1` | Titulares |
| `--leading-body` | `1.5` | Texto y controles |
| `--weight-normal` | `400` | Lectura |
| `--weight-strong` | `700` | Énfasis |
| `--space-1` | `4px` | Separación mínima |
| `--space-2` | `8px` | Icono y etiqueta |
| `--space-3` | `12px` | Interior de controles |
| `--space-4` | `16px` | Interior compacto |
| `--space-6` | `24px` | Paneles y gutters |
| `--space-8` | `32px` | Separación de bloques |
| `--space-12` | `48px` | Secciones |
| `--radius-sm` | `8px` | Controles |
| `--radius-md` | `12px` | Tarjetas |
| `--radius-lg` | `16px` | Diálogo y panel principal |
| `--line` | `1px` | Borde |
| `--focus-line` | `3px` | Contorno de foco |
| `--focus-offset` | `3px` | Separación del foco |
| `--target` | `44px` | Objetivo mínimo para controles y butacas |
| `--target-scaled` | `max(var(--target), 2.75rem)` | Butaca: ancho y alto mínimo que crecen con el texto |
| `--tile-min` | `9rem` | Mínimo adaptable de columnas móviles de catálogo y muestras de color |
| `--page-max` | `1280px` | Ancho de lectura del tablero de 1440 px |
| `--poster-width` | `160px` | Cartel junto a ficha |
| `--poster-height` | `240px` | Alto del cartel, proporción 2:3 |
| `--dialog-max` | `480px` | Ancho máximo del diálogo |
| `--screen-width` | `340px` | Franja de pantalla |
| `--screen-height` | `8px` | Grosor de pantalla |
| `--swatch-height` | `72px` | Muestras de color |
| `--breakpoint` | `760px` | Apilar columnas; media query literal equivalente |
| `--shadow` | `0 8px 24px #0F1115` | Sombra sólida discreta; sin otro color |

## Reglas de componentes

En la aplicación, disponible usa verde (`--success`), seleccionado ámbar (`--primary`) y ocupado peligro (`--danger`), coherentes en mapa, leyenda, resumen y mensajes de estado. Siempre acompañar el color de texto, icono o semántica ARIA; ocupado no se puede seleccionar y una selección en conflicto debe poder retirarse. Se conservan los valores exactos de paleta, fuentes y tokens anteriores; no se recolorea automáticamente el tablero original.

| Componente / futuro shadcn | Contrato visual y de interacción |
| --- | --- |
| Button | Primario ámbar con texto oscuro; secundario con borde. Deshabilitado con etiqueta y atributo `disabled`, fondo elevado, texto atenuado y borde discontinuo; esta variante prevalece sobre el primario ámbar, no solo cambia el cursor. Foco púrpura separado de selección. |
| Card | Paneles con superficie, borde y radio mediano. En el tablero, cartel original 2:3 con título y metadatos debajo sobre el fondo, sin tarjeta pesada; SVG decorativo junto a título equivalente. En la aplicación ampliada, cartel real solo bajo la excepción local y con alternativa accesible si falla. |
| Tabs | Reservar el patrón ARIA de pestañas para paneles con navegación de flechas. La muestra usa botones `aria-pressed` para fechas y funciones, no pestañas falsas. |
| Input / Select | Etiqueta persistente, ayuda visible y objetivo de 44 px. Error textual asociado al campo al implementar. |
| Dialog | Título y descripción; foco al abrir, Escape para cerrar, devolver foco al disparador. No confirmar reservas reales. |
| Alert / Skeleton | Éxito, error, vacío y carga con palabras y acción útil; esqueleto decorativo oculto a lectores. No anunciar alertas estáticas como errores nuevos. |
| Butaca personalizada / grupo | Botón con fila y número, estado y `aria-pressed`; ocupado deshabilitado y marcado ×; seleccionado con ✓; disponible con número. Leyenda visible, conteo en región viva. Sin cronómetros ni exclusividad inferida. |

Orden de teclado natural. No eliminar contornos. Los controles que parecen activos funcionan dentro de la muestra; no hay navegación hacia pantallas inexistentes. No se requiere movimiento; respetar `prefers-reduced-motion` si se añade. El foco no mueve ni modifica una selección.

### Contraste calculado, no certificación

| Par concreto | Relación calculada |
| --- | --- |
| foreground / background | 17.50:1 |
| muted / surface | 8.37:1 |
| primary-foreground / primary | 10.24:1 |
| success / surface | 10.13:1 |
| danger / surface | 8.59:1 |
| info / surface | 9.19:1 |
| focus / elevated | 8.20:1 |
| border / elevated | 3.86:1 |

Objetivos WCAG AA: 4.5:1 en texto normal y 3:1 en componentes relevantes. No son una afirmación de conformidad de pantallas completas; revisar todas las combinaciones, foco, zoom y estados en navegador.

## Adaptación y adopción

Escritorio: cabecera horizontal, dos columnas para muestra y sala; móvil hasta 760 px: apilar, titular de 2.5 rem, controles envolventes y cartel sobre ficha. Mapa de seis columnas con ancho y alto mínimo `--target-scaled`: 44 px con texto normal y crecimiento relativo al ampliar texto, sin altura fija que corte las etiquetas. El contenedor local del mapa es enfocable, tiene nombre e instrucciones de desplazamiento horizontal y espacio para el contorno de foco; conserva las filas sin trasladar el desbordamiento a la página. A 200 % de texto, permitir crecimiento vertical y salto de palabras incluso en titulares, botones y nombres técnicos. Grids y elementos flex admiten `min-width: 0`; los controles se limitan al ancho disponible sin ocultar etiquetas. En móvil, catálogo y muestras de color usan columnas automáticas de mínimo `--tile-min`, limitado al 100 % disponible: se apilan al ampliar texto sin detectores JavaScript. No recortar texto ni fijar el tamaño raíz para evitar la ampliación.

En la aplicación, mapear los colores a variables semánticas shadcn (`background`, `card` ← surface, `popover` ← elevated, `foreground`, `muted-foreground` ← muted, `primary`, `primary-foreground`, `border`, `ring` ← focus, `destructive` ← danger). Para Tailwind 4, exponer alias con `@theme inline`, por ejemplo `--color-background: var(--background)` y `--font-sans: var(--font-body)`. Revisar contraste de cada variante antes de incorporarla. Los ejemplos del tablero siguen siendo referencia de diseño, no funcionalidades de negocio implementadas.

## Límites y siguiente paso

El tablero de referencia no define tarifas, duración de bloqueos (TTL), límite de selección, exclusividad, conservación de selección, transición a ocupado, modalidades definitivas de pago ni actualización en tiempo real. Para la aplicación rigen el [PRD](../docs/PRD.md), la [primera POC](../docs/decisions/primera-poc.md) y la actualización acordada: selección sin bloqueo/TTL, confirmación atómica y disponibilidad SSE. La actualización añade modal anterior al POST con perfil ficticio solo frontend, función/asientos/total; cancelar no envía ni escribe, el botón final envía y solo el servidor confirma. Su verificación integrada sigue pendiente. Fecha, horario y asientos son datos locales ficticios; cambiar la función no demuestra disponibilidad de servidor. El diálogo explica el siguiente paso, no ejecuta el pago ni emite entradas.

- [ ] Validar dirección visual, legibilidad y nombres con el equipo.
- [ ] Revisar los componentes que se incorporen en móvil/escritorio, teclado y texto ampliado, registrando evidencia del equipo.
- [ ] Validar con lector de pantalla y revisar accesibilidad completa antes de adoptar; las comprobaciones anteriores no certifican conformidad WCAG.
- [ ] Acordar requisitos pendientes antes de adoptar componentes en la aplicación.
