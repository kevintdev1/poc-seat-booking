# Requisitos No Funcionales

> **Laboratorio local, no producción; solo `feature/poc-mario`.** Los enunciados históricos se conservan con las excepciones autorizadas siguientes, no como promesas de integridad o tiempo real universales. Véanse [decisión](decisions/laboratorio-experimental.md) y [tutorial](scenarios/laboratorio-experimental.md).

| Requisito | Alcance experimental vigente |
| --- | --- |
| RNF-001/009 | Caso 3 muestra 10 o 50 tarjetas completas sin paginación/virtualización/scroll infinito. Medir datos/render/imágenes con método, equipo y caché explícitos. Sin retrasos, CPU falsa ni throttling; 50 no garantiza lentitud. No hay umbral cuantitativo aprobado. |
| RNF-006 | **Retirado deliberadamente en caso 2:** no SSE, polling ni refresco automático durante la compra, para conservar validación obsoleta. Fuera de carrera se mantiene SSE, sin promesa de latencia máxima. |
| RNF-007 | **Retirado deliberadamente en caso 2:** disponibilidad y confirmación separadas permiten dos éxitos del mismo asiento/función. Conservar dos recibos y contador; idempotencia del mismo envío permanece. Fuera de carrera no se permite doble asignación. Caso 1 enseña bloqueo abandonado persistente para A/B sin recuperación, no una reserva válida ni una solución de integridad. |
| RNF-004 | Solo datos ficticios A/B, sin login ni pago real. Precios servidor, validación de entradas y errores seguros permanecen. Base experimental propia y ruta confiable solo servidor, sin reset público; no equivale a auditoría de seguridad. |
| RNF-002/003/005/008/010 | Se mantienen objetivos de usabilidad/adaptación/compatibilidad/mantenibilidad; no se deduce cumplimiento ni escala de dos pestañas. Misma paleta, estados accesibles y modal previo. QA nueva y matriz/umbrales pendientes. |

La finalidad es observar fallos autorizados y sus consecuencias, no ofrecer garantías de producción. Evidencia histórica no valida estos casos; pruebas/QA/mediciones experimentales siguen pendientes.

- **RNF-001:** El aplicativo debe ser rápido y eficiente.
- **RNF-002:** La interfaz debe ser intuitiva, moderna y fácil de utilizar.
- **RNF-003:** El aplicativo debe adaptarse a diferentes dispositivos y tamaños de pantalla.
- **RNF-004:** El sistema debe garantizar la seguridad de la información de los usuarios.
- **RNF-005:** El sistema debe soportar múltiples usuarios de manera simultánea.
- **RNF-006:** La información sobre la disponibilidad de los asientos debe mantenerse actualizada en tiempo real.
- **RNF-007:** El sistema debe garantizar la integridad de las reservas.
- **RNF-008:** El aplicativo debe ser escalable y fácil de mantener.
- **RNF-009:** El sistema debe permitir consultar las películas disponibles en cartelera de manera rápida y fluida.
- **RNF-010:** El aplicativo debe funcionar correctamente en los principales navegadores web.
