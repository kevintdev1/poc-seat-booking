# Laboratorio CinemaSeat: reproducir y observar

> **NO PRODUCCIÓN. Solo rama `feature/poc-mario`, defectos intencionales.** Sigue la [decisión vigente](../decisions/laboratorio-experimental.md). Esta guía especifica resultados esperados, no afirma que ya se hayan ejecutado.

## Preparación común

1. Integración debe confirmar base experimental propia nueva (`.data/cinemaseat-experimental.sqlite` o ruta confiable del servidor). No tocar la base normal. Inicialización/reinicio y verificación del aislamiento siguen pendientes; no hay reset público.
2. Iniciar con los [comandos existentes](../../README.md#base-técnica-inicio-rápido). Usar dos pestañas del mismo servidor local. Confirmar banner inequívoco «laboratorio experimental — no producción».
3. Antes de elegir Usuario A/B, seleccionar escenario 1/2/3 y 10/50 películas. Solo catálogo real, sin sección histórica. Registrar los IDs de función y asiento usados; cada caso tiene funciones distintas aunque comparta película.
4. Mantener perfil ficticio precargado y pago digital/caja simulado; nunca introducir datos personales, bancarios ni autenticación real.

## Caso 1 — selección abandonada (`stuck`)

1. Elegir A, una función de caso 1 y un asiento libre; seleccionarlo. Registrar función/asiento. Antes de abandonar, comprobar que el dueño del recorrido activo puede quitarlo o avanzar a pago; dejarlo seleccionado, sin comprar.
2. Volver al inicio **o** cerrar la pestaña. Abrir una nueva visita, elegir el mismo escenario/tamaño y A, misma función/asiento.
3. El asiento sigue «seleccionado/bloqueado», pero A no puede seleccionarlo, quitarlo, retomar ni pagar la selección anterior. Abrir B y comprobar el mismo bloqueo en esa función/asiento.
4. Repetir la variante de abandono que faltó (inicio/cierre), con otro asiento inicialmente libre. No esperar expiración ni intentar recuperar compras pendientes.

Observable: bloqueo persistido en servidor incluso si no llega unload/beacon; la visita nueva tiene otro flowId UUID solo en memoria. No hay TTL ni liberación automática. No confundir bloqueo con compra confirmada. Se incumple deliberadamente RF-014 para el dueño que abandonó; RF-012/018 solo aplican al recorrido activo.

## Caso 2 — doble asignación por carrera (`race`)

1. A y B eligen escenario 2, mismo tamaño, **idéntico ID de función y de asiento libre**; no reutilizar la función del caso 1.
2. Ambos seleccionan ese asiento y abren el modal previo **antes de que cualquiera pague**. Ambos deben completar validación de disponibilidad mientras sigue libre: cada uno obtiene su validationId, sin bloqueo.
3. Mantener ambos diálogos abiertos y ejecutar el botón final de pago exitoso en A y B con sus UUID de solicitud distintos. No hace falta simultaneidad exacta del clic: importa que ambas validaciones precedan a ambas confirmaciones.
4. Esperado: **201 y 201**, dos confirmaciones/recibos distintos conservados para el mismo asiento/función y confirmationCount de 2. Registrar ambos recibos y contador público; no sobrescribir el primero.

No SSE, polling ni refresco automático durante esta compra; el endpoint de eventos de carrera responde 409 JSON. Después de las dos respuestas consultar explícitamente el estado para reunir evidencia. La finalización confía en validación anterior solo aquí: se retiran RNF-006/007 y se exceptúa RN-002. No es una demostración de doble clic.

## Caso 3 — coste de catálogo completo (`catalog`)

1. Elegir escenario 3, tamaño 10 y después A/B. Sin filtros activos, contar 10 tarjetas montadas; repetir con 50 y contar 50, sin paginación, virtualización ni scroll infinito.
2. En el mismo equipo/navegador/viewport, registrar versión, condiciones de caché, tamaño, número de tarjetas y método. Medir desde inicio de petición a respuesta, montaje/render y finalización de imágenes por separado (Network/Performance del navegador); anotar bytes transferidos y duración observada. Desplazarse por todo el listado para comprobar imágenes diferidas si las hay.
3. Comparar varias ejecuciones 10/50 bajo condiciones equivalentes, separando caché fría/caliente y el coste real de datos, render e imágenes. Guardar valores y variación, no una sensación como prueba de incumplimiento.

Sin retrasos artificiales, temporizadores de carga, throttling de red/CPU ni carga CPU inventada. **50 no garantiza lentitud**; si resulta rápido, documentarlo. RNF-001/009 se evalúan sin umbrales inventados. Las [fuentes estáticas de 50](../sources/catalogo-experimental-50.md) están entregadas: diez previos más cuarenta históricos secundarios, estos con clasificación «No verificada». Son 50 carteles locales y 720.624 bytes de archivos, no coste de página medido. Correspondencia integrada pendiente, no cartelera actual.

## Controles que no deben fallar y evidencia pendiente

- Fuera de funciones de carrera, dos compras incompatibles no producen doble asignación; conservar conflicto sin reserva parcial.
- Repetir mismo requestId y cuerpo devuelve el mismo recibo, sin otro incremento; misma clave con contenido diferente da conflicto. No aceptar entradas adicionales, precios cliente ni rutas de base por HTTP.
- Fallo de pago no confirma/ocupa. Abrir el modal del caso 2 valida sin bloquear; cancelarlo no envía compra ni inicia otra validación y mantiene la selección activa. El perfil dummy nunca se envía. En caso 1 cancelar no libera el bloqueo ya persistido.
- Verificar SSE/desconexión fuera de carrera, errores sanitizados, teclado/foco, móvil/escritorio/texto ampliado y ausencia de películas ficticias.
- **PENDIENTE:** aislamiento/inicialización real, correspondencia integrada de fuentes y 10/50 tarjetas, pruebas HTTP nuevas, QA, recibos/contador, métricas y revisión independiente. Registrar comando/pasos, resultado, fecha y límites al observarlos. Los 30/30 históricos no validan estos escenarios.

El reinicio no es un paso público del tutorial: solo el responsable, con autorización local y propiedad verificada, puede preparar otro conjunto experimental. Nunca borrar/reiniciar la base normal ni prometer que esta entrega ya lo hizo.
