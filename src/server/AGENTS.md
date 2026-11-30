# CinemaSeat servidor — reglas para agentes

> **Referencia de skills**: patrones aplicables al backend no HTTP.
>
> - [CinemaSeat SQLite](../../skills/cinemaseat-sqlite/SKILL.md): conexión y persistencia.
> - [TypeScript](../../skills/typescript/SKILL.md): funciones y contratos.
> - [Next.js 16](../../skills/nextjs-16/SKILL.md): fronteras servidor y runtime.
>
> **Revisión**: [REVIEW.md](../../REVIEW.md). Aplica también la [guía raíz](../../AGENTS.md).

## Auto-invoke Skills

Lee la skill completa ANTES de la acción.

| Acción | Skill |
| --- | --- |
| Modificar conexiones, configuración o consultas | `cinemaseat-sqlite` |
| Modificar código TypeScript | `typescript` |
| Cambiar consumidores o fronteras Next.js | `nextjs-16` |

## REGLAS CRÍTICAS — NO NEGOCIABLES

### Frontera de persistencia
- Conserva `import "server-only"` en el módulo de datos. No importes SQLite desde UI, componentes cliente ni utilidades compartidas.
- Usa `node:sqlite` con Node.js 24.21 de la rama 24; no instales un driver u ORM sin una tarea autorizada.
- Mantén archivos persistentes fuera de `public/` y de Git. La conexión recibe configuración confiable del proceso, nunca de HTTP.

### Ciclo de conexión
- Resuelve la configuración al invocar la función, no al importar ni durante el build.
- Rechaza configuración vacía. Abre bajo demanda y cierra en `finally`, también si falla la consulta.
- La salud ejecuta `SELECT 1`; no debe confundirse con validación del dominio. El [laboratorio vigente](../../docs/decisions/laboratorio-experimental.md) autoriza esquema propio y catálogo solo real bajo demanda, nunca durante imports/build; no cargar semillas ficticias ni trasladar reservas históricas.
- La ruta SQLite es dato runtime, no asset: conserva la anotación de trazado de Turbopack mientras corresponda a esa llamada. No amplíes exclusiones para ocultar errores.

### Datos, errores y cambios
- **Solo laboratorio local `feature/poc-mario`, no producción:** caso 1 persiste selección/bloqueo; dueño activo opera, nueva visita con otro flowId no recupera selección y bloquea A/B incluido dueño anterior. Sin TTL, limpieza, unload/beacon obligatorio ni recuperación pendiente.
- Caso 2 valida disponibilidad sin bloqueo y finaliza confiando en validación anterior sin revalidar exclusividad, únicamente funciones race; conservar ambos recibos y contador. Derivar caso desde función con IDs aislados. Fuera de carrera mantener exclusividad/conflicto sin reserva parcial. Preservar clave UUID idempotente, entradas exactas, pertenencia de validación a usuario/recorrido/función y pago fallido sin confirmación. Sin migraciones/borrados/WAL implícitos.
- Parametriza los valores SQL; no interpolar entradas externas. Calcula precios/totales desde datos del servidor, no desde importes del cliente.
- No conviertas excepciones en respuestas HTTP aquí: el [adaptador API](../app/api/AGENTS.md) decide estado y cuerpo genérico.
- No registres secretos, rutas privadas o datos personales en mensajes públicos. No añadas archivos de entorno por eludir una denegación de permisos.

## ÁRBOLES DE DECISIÓN

| Necesidad | Decisión |
| --- | --- |
| Comprobar infraestructura actual | [checkDatabaseConnection en db.ts](db.ts), sin parámetros HTTP |
| Estado, cabeceras o serialización pública | [src/app/api](../app/api/AGENTS.md) |
| Vista o componente | [src/app/ui](../app/ui/AGENTS.md) |
| Datos/transacciones experimentales | Aplicar decisión vigente: persistencia abandonada, carrera aislada y controles de integridad fuera de carrera |
| Cambiar motor, despliegue o concurrencia | Explicitar impacto y decisiones; no asumirlas por la guía |

## DÓNDE VA EL CÓDIGO

[db.ts](db.ts) mantiene conexión y salud SQLite, consumida por [api/health/route.ts](../app/api/health/route.ts). El dominio autorizado de catálogo, reservas y disponibilidad también pertenece a este ámbito; sus handlers solo adaptan HTTP. No crees capas de servicios, repositorios o modelos vacíos. Para cada cambio de persistencia, verifica los invariantes afectados mediante la API pública y reporta resultados y límites.

Configuración experimental confiable solo servidor: `CINEMASEAT_EXPERIMENTAL_DATABASE_PATH`; predeterminado `.data/cinemaseat-experimental.sqlite`, relativo al directorio de ejecución. No usar/reiniciar/borrar `.data/cinemaseat.sqlite` ni bases ajenas, no heredar la ruta normal como destino experimental. Integración preparará base propia nueva tras verificar aislamiento; inicialización real pendiente. Sin reset/liberación públicos. Ejecuta desde la raíz. No requiere plantilla de entorno; la configuración privada nunca usa prefijo `NEXT_PUBLIC_`.

## COMANDOS

Desde la raíz:

```bash
npm run lint
npm run typecheck
npm run build
npm test
```

Para una comprobación manual, inicia `npm run dev` y consulta `/api/health`; esa llamada puede crear el archivo local predeterminado. No la uses contra datos ajenos.

## QA CHECKLIST

- [ ] Imports/build no abren la base ni crean persistencia.
- [ ] Éxito repetido y fallo comprobados a través de la API real, sin mocks del helper privado.
- [ ] Casos con archivos temporales propios y limpieza garantizada.
- [ ] Cierre de conexión y frontera `server-only` conservados.
- [ ] Casos experimentales y controles negativos de la decisión vigente; bloqueo A/B, 201/201 con dos recibos/contador solo race, idempotencia y fallo sin ocupación. Evidencia nueva pendiente, no reutilizar 30/30 anteriores ni alterar base normal o ajena.

Consulta el [ámbito de pruebas](../../tests/AGENTS.md). La separación skills/reglas/decisiones/comandos/QA sigue el patrón de [Prowler API](https://github.com/prowler-cloud/prowler/blob/master/api/AGENTS.md), adaptado a este módulo auxiliar: no es otro servidor HTTP.
