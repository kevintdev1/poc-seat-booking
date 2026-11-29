# Procedencia de las skills

El catálogo contiene nueve skills reales: siete del grupo original, `frontend-design` importada por separado y la skill propia `cinemaseat-sqlite`.

## Grupo original: siete skills

Se incorporaron siete skills reales del repertorio local disponible, con metadatos de autoría `gentleman-programming` y licencia `Apache-2.0`. Referencia pública del repertorio: [Gentleman Skills](https://github.com/Gentleman-Programming/Gentleman-Skills). No se verificó una correspondencia exacta con un commit o hash de ese repositorio público; esta atribución no afirma una descarga ni una auditoría de upstream.

| Destino local | Fuente del repertorio | Tratamiento en esta vuelta |
| --- | --- | --- |
| [typescript](typescript/SKILL.md) | `typescript` | Copia sin modificaciones |
| [react-19](react-19/SKILL.md) | `react-19` | Adaptación local: reglas de memoización condicionadas a la configuración real de React Compiler, no habilitado aquí; fronteras cliente/servidor, firma de `useActionState` y contrato conciso. |
| [tailwind-4](tailwind-4/SKILL.md) | `tailwind-4` | Copia sin modificaciones |
| [playwright](playwright/SKILL.md) | `playwright` | Copia sin modificaciones; instrucciones para futuras pruebas, no instalación del runner. |
| [cognitive-doc-design](cognitive-doc-design/SKILL.md) | `cognitive-doc-design` | Copia sin modificaciones |
| [skill-creator](skill-creator/SKILL.md) | `skill-creator` | Copia sin modificaciones, incluida [su guía de estilo](skill-creator/references/skill-style-guide.md). |
| [nextjs-16](nextjs-16/SKILL.md) | `nextjs-15` | Adaptación local, no copia original de una skill upstream Next.js 16: nombre y disparadores actualizados, APIs de petición asíncronas, `proxy.ts`, validación del servidor, límites SQLite/Node.js y eliminación de ejemplos genéricos no acordados. Detalle en [referencia local](nextjs-16/references/app-router.md). |

En las dos adaptaciones se conserva `metadata.author: gentleman-programming` como atribución de origen y `license: Apache-2.0`; la versión local `1.0-cinemaseat.1` distingue el contenido adaptado. No se atribuye al autor original la validación de estas adaptaciones.

La licencia indicada corresponde a las skills importadas; no asigna una licencia al proyecto CinemaSeat. Las copias originales pueden mantener convenciones de formato anteriores a la guía actual; no se refactorizaron las cinco skills no adaptadas.

## Importación adicional: frontend-design

[frontend-design](frontend-design/SKILL.md) se incorporó sin modificaciones desde el repertorio `frontend-design` disponible del usuario, junto con su [LICENSE.txt](frontend-design/LICENSE.txt), también sin modificaciones. El archivo de licencia conserva los términos de Apache License 2.0.

Su frontmatter declara `license: Complete terms in LICENSE.txt` y no incluye metadatos de autoría. No se le atribuye autor ni repositorio upstream no verificados, ni se incluye en el grupo de Gentleman Programming. Se conserva su formato original; esta incorporación no adapta la skill a la guía de estilo local ni asigna su licencia al proyecto.

## Skill propia: cinemaseat-sqlite

[cinemaseat-sqlite](cinemaseat-sqlite/SKILL.md) es una instrucción local de CinemaSeat para la conexión técnica mediante `node:sqlite`, el límite `server-only`, persistencia y errores HTTP sanitizados. No es una copia del repertorio de Gentleman Programming ni implementa reglas de reservas.

Su frontmatter conserva `metadata.author: CinemaSeat` como identificador del proyecto, versión `1.0` y `license: NOASSERTION`. Este valor indica que no se ha elegido una licencia de proyecto; no es una concesión de derechos ni asigna licencia al conjunto de CinemaSeat. Sus referencias locales enlazan la implementación, el ámbito servidor y los requisitos existentes.

## Licencias y avisos conservados

Se entrega una [copia de Apache License 2.0](LICENSES/Apache-2.0.txt) para las siete skills que declaran esa licencia en el repertorio recibido. Se conserva además el archivo original de licencia de `frontend-design`, sin modificarlo. Los archivos adaptados Next.js/React llevan un aviso local de modificación, además de la versión y descripción de cambios de este documento.

El repositorio público de referencia Gentleman-Skills publica actualmente un [aviso MIT](LICENSES/Gentleman-Skills-MIT.txt), que también se conserva por atribución. Esa consulta de su rama `main` no demuestra que los archivos locales correspondan a esa revisión: no se cambian sus metadatos Apache ni se presenta el repositorio como fuente exacta verificada. No se encontró un `NOTICE` en esa ubicación pública; no se afirma una auditoría histórica completa de upstream. No se asigna ninguna de estas licencias a todo CinemaSeat.

Los componentes generados tienen sus propios [avisos de terceros](../THIRD_PARTY_NOTICES.md).

## Referencias de la adaptación técnica

- [Next.js 16](https://nextjs.org/docs/app/guides/upgrading/version-16), [App Router](https://nextjs.org/docs/app) y [exportación estática](https://nextjs.org/docs/app/guides/static-exports).
- [shadcn/ui con Next.js](https://ui.shadcn.com/docs/installation/next) y [Tailwind v4 / React 19](https://ui.shadcn.com/docs/tailwind-v4).
- [SQLite: usos apropiados](https://www.sqlite.org/whentouse.html) y [WAL](https://www.sqlite.org/wal.html).

No se ha añadido una skill dedicada a shadcn/ui: se usan React/Tailwind y las referencias oficiales anteriores. Para SQLite se usa la skill propia registrada arriba, junto con [node:sqlite](https://nodejs.org/docs/latest-v24.x/api/sqlite.html). Las skills no instalan dependencias, no ejecutan comandos automáticamente ni sustituyen la definición verificable de los requisitos.
