# Revisión consolidada del candidato G0/G1

Fecha: 22/12/2026. Refs #29–#40, #56. Candidato de revisión, no versión de producto. Esta revisión conserva todos los blobs del código probado, los documentos de diseño #66/#67 y añade convenciones/plantillas. El workflow manual #88 ya está en main y se conserva íntegro. No hay un cambio en el motor respecto a la evidencia siguiente.

## Evidencia de ejecución

[Run 51090502359](https://github.com/Jonamarti/DirauGame/actions/runs/51090502359), job 157758983243, SHA `9adc2ac44277d9421ab22736e5dd35310843c369` (#87). Node 24.24.0, TypeScript 5.9.3, Google Chrome 158.0.8127.88, pinned:true, Linux estándar. `DIRAU_VALIDATION`: candidate-checks-passed, gateApproved:false.

| Comprobación | Resultado |
| --- | --- |
| Verificador | 10/10 |
| Arquitectura AST | 12 fuentes TS, 0 errores |
| Regresión consolidada | 158/158 |
| Paridad G0 | 4/4 |
| Inspector original | 4/4 |
| Inspector de contrato | 3/3 |
| IndexedDB nativo | 4/4 |
| Total node:test | 183/183; 0 fallos, skips, TODO o cancelaciones |

8/8 etapas correctas. El navegador ejercitó recarga, conflictos entre conexiones, abort real y preservación de registros corruptos, además de paridad, teclado y anchos de 320/390 px. Esto no es una medición en Android físico. Advertencia no bloqueante: checkout/setup-node apuntaban a acciones Node 20 ejecutadas bajo Node 24; actualizar por revisión separada, no alterar workflow en este corte.

La ejecución pertenece al SHA probado de #87, no a un commit posterior. En esta revisión se reutilizan sin modificación los 70 blobs añadidos/cambiados por ese candidato con respecto a la base original 1a6d3d44, y se comprueba que las fuentes y configuración restantes coinciden con main excepto los dos archivos ya incorporados por #88. No se vuelve a lanzar CI para un cambio de documentación sin autorización. Antes de aprobar la revisión final, ejecutar sobre el SHA exacto que se vaya a integrar.

## Decisiones para aprobar o revisar

| Área | Propuesta concreta | Límite |
| --- | --- | --- |
| Motor (#29/#30) | TypeScript estricto, ESM y perfil ES2022 sin DOM; funciones deterministas y adaptadores externos. | Núcleo probado aún ficticio. |
| Cliente (#29) | Mantener HTML semántico, DOM nativo, ES modules y SVG; no incorporar React ni Vite de momento. | Vite/PWA siguen opciones para G7 si hay necesidad; no se ha evaluado un cliente de producto ni rendimiento físico. |
| Identidades y tiempo (#33/#34) | Separar entidades por ID y un único tick civil semanal, cierres mensuales únicos. | Cardinalidad del banco y ausencia de controlador real de velocidad. |
| Comandos (#35) | Sobre id/actor/tick/secuencia/payload; autorización al ejecutar según gobierno vigente; deduplicar ID admitido, incluso si termina rechazado; conflicto ante contenido distinto. | La decisión sobre deduplicar rechazados es explícita; no extender permisos ficticios a leyes/políticas. |
| RNG (#36) | Mulberry32-v1 versionado, estado uint32 y contador de palabras, muestreo entero por rechazo. | No confundir con LCG histórico; no criptográfico. Decidir política de streams antes de introducir azar de dominio. |
| Guardado (#37) | Envelope versionado, replay y cola completa; IndexedDB con CAS y confirmación de transacción. | Sin migración, autosave ni integración en Juego. No prometer durabilidad física. |
| LAB (#38–#40) | Consumir el mismo núcleo, aserciones tras tick, primer fallo cronológico, trazas con contribuciones reales. | Puntuación ficticia, no escenarios LAB de dominio certificados. |

Estas decisiones son recomendación de consolidación para revisión, no cambio unilateral de #56. Mantener el contrato de prueba actual y los bancos históricos como evidencia; no convertir automáticamente sus límites artificiales, score o reglas en mecánicas económicas.

## Mapa de PR y revisión

- #66 y #67: propuestas de diseño de un único archivo, incorporadas por blob exacto sin aplicar eliminaciones de sus árboles antiguos. Revisar el ADR junto a las decisiones de arriba.
- #74–#79: bancos aislados de arquitectura, calendario, identidad, comandos, RNG y guardado incorporados en #83.
- #80→#81→#82: runner, inspector, trazas; #83 conserva el último runner de la cadena.
- #83→#84→#85→#86→#87: candidato consolidado, contrato común, inspector, IndexedDB y verificador. Constituyen el corte probado.
- #88: ya fusionada; workflow manual, independiente de Pages.

Revisar una sola PR consolidada contra main actual. No fusionar cada banco por separado ni cerrar PR fuente antes de que su contenido y evidencia estén conservados en la revisión aprobada. Las PR históricas no son tareas independientes de producto; sus README explican sus convenciones y límites.

## Criterios restantes

| Issue | Evidencia actual | Pendiente para cierre |
| --- | --- | --- |
| #29 | Paridad Node/Chrome, imports y toolchain verificados | Aprobar ADR/cliente; presupuesto y prueba representativa en Android identificado. |
| #30 | Grafo AST y perfiles reales del candidato verdes | Aprobar frontera de producto y consolidar. |
| #31 | Lock, workflow manual autorizado y run verde | Aprobar lint/formato, subconjunto rápido y revisión final. |
| #32 | Plantillas y convenciones añadidas para revisión | Aprobar y aplicar checklist a las entregas. |
| #33–#36 | Contrato experimental integrado y pruebas verdes | Aprobar contratos; estado de producto, control real de pausa/velocidad, política de consumo RNG. |
| #37 | IndexedDB nativo 4/4 y guardado/replay del banco | Aplicación y contrato de guardado de producto, rechazo/migración y datos de promesas cuando existan. |
| #38–#40 | LAB e inspector del contrato con diagnóstico | Aprobar alcance de G1, adaptador de producto y criterios de dominio que correspondan a fases posteriores. |

### Medición móvil pendiente (#29)

Conservar los umbrales propuestos en ADR-0001: transferencia inicial comprimida <=250 KiB, p95 tick <=16 ms y p95 gesto a indicador <=100 ms. Usar fixture de una nación y cinco provincias, caché fría para transferencia, al menos 30 repeticiones tras calentamiento, registrar dispositivo Android de gama media (modelo, SO, navegador), revisión, perfil, datos, duración, codificación y resultados brutos. Separar CPU del núcleo de render y almacenamiento. No usar un viewport 390 px en escritorio como sustituto del dispositivo. Falta instrumentar la medición sobre un cliente representativo y recoger resultados reales. No cambiar umbrales para cerrar G0.

G0 y G1 siguen abiertas. El siguiente paso es resolver estas decisiones y el presupuesto móvil, no iniciar reglas de G2 antes de la puerta. Las cuestiones que dependan de economía, elecciones o producto móvil deben quedar explícitamente diferidas con revisión de #56, no inventarse como condiciones ejercitadas.
