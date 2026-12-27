# 116a · Contrato territorial y fixture de referencia (P0)

Propuesta para revisión, no API de producto aprobada. Refs #116, #115, #1, #56, #30, #31. Base main b56a1930d3928a318f724306ed3e27e60bfc4a6b. G0 activa; #11/#33/#46/#18/#25 abiertas. No se adelantan 116b–d ni se añade motor.

## Reutilización y fronteras

- #33: `prototype/g1-state/snapshot.ts` usa IDs escalares, referencias y recuentos enteros; su territorio pertenece a un Estado y exige cinco provincias: restricciones del banco, no del mundo posterior. Conservar IDs de nación/Estado/gobierno/régimen y no adoptar el decodificador rígido como esquema general. `prototype/g1-contract/contract.ts` ofrece envoltorios experimentales de comandos, recibos y RNG; reutilizar el contrato que finalmente apruebe G1.
- #46: `prototype/cabinet/POPULATION.md` y `docs/design/poblacion.md` distinguen filas disjuntas, afiliaciones superpuestas, origen, cultura, ciudadanía y migración. El ID derivado de zona/situación en el prototipo no sirve como identidad persistente de una cohorte móvil; #46 debe aprobar IDs opacos y reglas de división/fusión. El censo es único y propiedad de #46.
- #11: mundo/topología por semilla y versión, sin dependencia de SVG. #116 consume esa topología y posee relaciones territoriales; no crea otro mapa ni asigna propiedad a la provincia.
- #105/#114: custodio institucional persistente, referencias públicas propias y ausencia observada distinta de desconocido. La consulta de verdad material no se expone a UI/IA. #118 y #123 consumen la misma interfaz; #118 solicita registro de asentamiento, #123 propone cambios de derechos; ninguno escribe el registro directamente. #117/#119 consumen ubicación/identidad, no un registro paralelo.
- Revisadas 16 PR abiertas y sus archivos; #114 modifica sólo conocimiento-mundo.md; #76/#84 tratan contratos G1. Árbol de main sin registro territorial equivalente. No se tocan archivos existentes, imports, CI ni código de campaña. Anuncio previo en #116.

## Tipos lógicos candidatos (pseudotipos; sin módulos de producto)

Todos los registros de sólo lectura, IDs opacos tipados y persistentes; referencias escalares, no punteros, no reutilizar IDs retirados. Identidad de actor independiente de gobierno y del nombre visible. Campos de intervalo `from: CivilDate, until: CivilDate | null`; null significa sin vencimiento, no fecha desconocida. Las fechas son civiles del reloj #34, no del sistema operativo.

| Tipo | Campos mínimos | Propietario / semántica |
| --- | --- | --- |
| Province | id: ProvinceId | #11; agrupación cartográfica; membresía derivada de Cell.provinceId |
| Cell | id: CellId, provinceId: ProvinceId, areaM2: positive integer, neighbors: CellId[], terrain: TerrainId | #11; unidad mínima de registro, no titular |
| PoliticalCommunity | id: CommunityId, stateId: StateId or null | #116, vínculo al Estado de #33; una comunidad sin Estado es actor válido |
| Settlement | id: SettlementId, communityId: CommunityId, cellId: CellId, kind: SettlementKind, lifecycle: active/abandoned | #116; identidad persiste al cambiar tipo o abandonar; #118 mantiene FoundationProject |
| Presence | id, cellId, communityId, kind: permanent/seasonal, from, until | #116; uso/presencia registrada, no segundo censo ni prueba de título |
| UseRight | id, cellId, holderId: CommunityId, purpose: Purpose, exclusive: boolean, from, until, authorityRef | #116; procedencia de autorización verificable, no implica soberanía |
| Claim | id, cellId, holderId, from, until | #116; reclamaciones simultáneas posibles |
| Control | id, cellId, holderId, from, until | #116; hecho efectivo, múltiples registros permiten disputa; regla dinámica #123 |
| Sovereignty | id, cellId, holderId, from, until | #116; título independiente, no implica reconocimiento, control ni residencia |
| Cohort location (contrato consumido) | cohortId, people, communityIds: nonempty set, location: cell(CellId) or transit(TransitId), cultureId, citizenshipIds | #46; afiliaciones múltiples no sumables; #116 sólo consulta |

SettlementKind: temporal, military, commercial, extraction, civil, urban. Fixture usa civil y omite lifecycle (se presupone activo únicamente en el ejemplo; adaptador de producto deberá exigir campo). El titular comunitario actúa por delegación institucional si corresponde; no se confunde StateId con CommunityId. Ciudadanía puede estar vacía; no por ello falta comunidad. Cultura/ciudadanía son referencias del dominio correspondiente, en fixture etiquetas sintéticas. authorityRef de fixture es un identificador de concesión preautorizada, no demuestra cadena de autoridad real.

## Resolución espacial y presupuesto propuestos

Primer corte: grafo de celdas no solapadas, cada celda exactamente en una provincia; límite de control/derecho es celda, no provincia ni polígono SVG. Vecindad física simétrica sin autoaristas ni duplicados, conectividad de transporte distinta (#120). Varias comunidades, asentamientos y usos pueden coexistir en una celda; no modelar parcelas ni agentes individuales. A/B/C de P1 tienen 1 km² cada una sólo en fixture; área entera en m², positiva, suma segura, no inferir población por área. Sin redondeo en fixture; conversión geográfica propuesta por #11 con regla explícita. No fijar cuadrícula global de 1 km²: topología irregular de resolución variable, sin refinamiento dinámico en primer corte. IDs se conservan al editar geometría, dividir celdas requiere migración explícita de referencias y derechos, nunca copiar habitantes.

Presupuesto de banco propuesto para medición futura (no límites de juego ni acreditación): 10.000 celdas, 100.000 aristas dirigidas, 1.000 comunidades, 5.000 asentamientos, 100.000 cohortes, 100.000 registros territoriales activos en conjunto. Medir escalado 1x/2x, tamaño de guardado y memoria, p95 de tick y consulta sobre Android objetivo (#29/#64); no fijar milisegundos sin medir. Índices derivados por celda y titular; sparse, no matriz completa de comunidad por celda. La resolución global, límites de historial y presupuesto definitivo requieren #11/#29/#30. Si una celda contiene dos usos incompatibles, proponer permiso compartido explícito o subdivisión en la siguiente versión, no asumir que dividir polígonos resuelve autoridad.

## Consulta de acceso material: propuesta para #118/#123/#105

`territorialAccess(snapshot: readonly MaterialSnapshot, request: { cellId: CellId; actorId: CommunityId; purpose: Purpose; date: CivilDate }): AccessResult`

Purpose mínimo: passage, seasonal-use, foundation, extraction, commercial, military. Resultado discriminado:
- allowed: causas internas y referencias de derechos/autoridad aplicables;
- denied: causas internas (no-active-permission, incompatible-right, physical-impossibility, insufficient-authority);
- needs-resolution: causas internas (disputed-authority, unclassified-access-policy).

Entrada inválida (ID roto, fecha fuera del snapshot, finalidad desconocida) se distingue internamente de una denegación. Sin mutación, eventos, RNG ni side effects. Evaluar sobre snapshot fechado de ejecución, no extrapolar estado futuro; los IDs de actor/área de una planificación pública llegan por referencias conocidas de #105, nunca por búsqueda de verdad oculta. Revalidar inmediatamente antes de salida/obra/cambio de derecho según operación y fase de #115. Resultado material no equivale a validación de recursos, transporte, capacidad laboral ni derecho a publicar. #118 espera/negocia/retorna cuando no hay autorización y nunca registra Settlement automáticamente; #123 envía término aceptado al orquestador que valida y aplica atómicamente por #116. Los eventos internos se proyectan sólo vía observación autorizada de #105; no devolver causas, IDs, conteos, tiempos ni errores privilegiados al jugador/IA. Una orden pública equivalente debe tener la misma admisión con igual conocimiento aunque difiera el mundo oculto.

Regla acotada del banco: concesión explícita y válida para actor, celda y finalidad, sin conflicto en los datos de prueba, da allowed; ausencia de concesión en B con reclamación de C2 da denied. Vigencia [from,until), inicio incluido y fin excluido. Uso compartido no es control, reclamación no es soberanía. Control de A representa una de tres celdas, no P1. Una cesión explícita de soberanía cambia únicamente ese registro salvo términos adicionales autorizados. No inferir transferencia de derechos, control, identidad, cultura o personas. Consultas puras no redondean.

Decisiones pendientes, con alternativas para idéntica entrada:
1. Celda vacía sin presencia, derecho ni título: A = allowed por política de acceso abierta; B = needs-resolution hasta registrar autorización explícita. Preferencia provisional B evita interpretar ausencia de registros como consentimiento, pero #11/#118/#123 deben aprobar política que permita fundar en verdadero vacío; no se codifica ni se fija oráculo para este caso.
2. Derecho exclusivo de extracción de C1 y paso no exclusivo de C2 sobre B: A = compatibles por finalidad; B = requiere resolución si la ocupación física impide paso. Propuesta: exclusividad mínima de mismo propósito y periodo; conflictos entre finalidades deben depender de matriz versionada/condiciones físicas, por aprobar con #123. No implementar matriz ni reglas de guerra.
3. Presencia estacional de C1 y C2 en B sin residentes permanentes: representar usos activos sin duplicar cohorte; si hay movimiento físico de personas, #46 divide/mueve cohortes y cambia su ubicación única. El banco no cuantifica visitantes; no afirmar B deshabitada. No se impone que toda presencia sea un derecho legal.
4. Vinculación comunitaria a Estado: primer contrato nullable de cardinalidad 0..1; confederaciones y delegaciones múltiples requieren diseño adicional con #33/#19, no ID compuesto ni conversión de afiliación en ciudadanía.

## Tiempo, invariantes y guardados

Fecha civil de reloj común, intervalos con from < until salvo fin abierto. Procesar vencimientos cruzados por fecha civil, fase y ID estable, no por cantidad de fotogramas. Los derechos se consultan por fecha exacta, incluso antes de la publicación de fin de tick; fase de comando / llegada según #115, publicación en fase 8 por #105. Mutaciones futuras por CommandEnvelope y DomainEvent del núcleo, rechazo sin mutación ni RNG, duplicado exacto retorna recibo previo, conflicto de payload se rechaza. Preparar todos los débitos/cambios antes de confirmar. Orden canónico de registros por ID (no localeCompare dependiente de configuración), comandos por tick/secuencia, no reparar orden inválido de fixture LAB. Población global = suma de cohortes disjuntas en celdas y tránsito; los grupos no se suman. Enteros seguros, sin negativos ni desbordamiento; no se calcula distancia ni redondeo de rutas aquí.

Persistencia futura con SaveEnvelope #37: versión de mundo/topología, reglas/intervalos, identidades, cola y RNG existentes, sin segundo formato de guardado. No migrar automáticamente el POC a mapa nuevo ni conceder conocimiento global. Versión incompatible se rechaza sin reemplazar sesión. No se modifican guardados existentes.

## Oráculos escritos antes de implementar

`../lab/fixtures/territory-116a.json` (seed 116, versión 1, ticks 0–4, fechas 01/01–29/01/2026). Es material sintético de diseño, no ScenarioFixture ejecutable de #38: contiene entradas y oráculos propios, no comandos ficticios que se presenten como API aprobada. Adaptar al contrato LAB cuando exista. Las expectativas siguientes no son resultados del motor.

| Caso | Esperado |
| --- | --- |
| Residentes A/B/C | 80/0/20 = 100; C1 y C2 sin Estado formal |
| Uso estacional B | ticks 0–4: 0/2/2/0/0; reclamación persiste fuera de temporada |
| Paso de C1 | t0 denegado, t1 permitido, t3 permitido, t4 denegado |
| Fundación de C1 en B | t2 denegada: paso no autoriza fundar |
| Control | sólo A; 1/3 celdas, no toda P1 |
| Cesión | soberanía A C1→C2; 80 residentes en A, 100 globales; cohortes, asentamientos y demás registros sin cambio |
| Migración aislada | h2 sale: 80/0/0 +20 tránsito; llega: 80/20/0 +0 tránsito; total 100 |
| Negativas | ocho mutaciones concretas (ID duplicado, provincia/vecino roto, área cero, intervalo vacío, sin comunidad, cohorte duplicada, cantidad negativa) |
| Pendientes de motor | solape incompatible, cambio no autorizado, ocupación oculta, inserción invertida, guardado/replay, revalidación; no ejercitados |

## Evidencia local y límites

Node 22.16.0, Git 2.47.3. Comandos ejecutados:
- `git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main`: falló DNS (Could not resolve host).
- `git hash-object territory-116a.json` y `git hash-object territory-116a.test.mjs`: copias locales idénticas a blobs del commit de pruebas 965c285f59e288f9424a303c89719780e819f49e: 4d8813755558c2d4aea25da8d4295b757f1a1f74 y 79f9cadadc9882993d489c4e60387673b4521000.
- Desde raíz de copia aislada: `node --test docs/lab/fixtures/territory-116a.test.mjs`: 5/5, 0 fallos, skips o TODO. Fechas semanales, población/uso estacional, fronteras del permiso, consistencia de objetivos de control/migración/cesión, ocho contraejemplos de predicados de fixture. Sin primer fallo en esos checks. Los helpers comprueban datos, no ejecutan el motor ni prueban rechazo de comandos, movimientos, cesión o replay.
- Regresión #31: no ejecutada; checkout completo bloqueado por DNS y Node 24.24.0 fijado no disponible localmente. No se ejecutó navegador ni Android. Repetir en entorno autorizado `node prototype/g1-validation/verify.mjs --headless-only` con toolchain fijada, y modo completo según README; no afirmar 183/183. Sin cambios en archivos de producto ni workflow.
- Revisados ci-preview.yml (PR a main dispara unit/browser en ubuntu-24.04, Pages excluido) y validate-engine.yml (manual). No se invoca workflow manual ni publicación. CI de PR no ejecuta necesariamente esta nueva prueba; evidencia local separada.

Entrega para revisión por #11/#33/#46/#105/#118/#123: confirmar tipos, resolución y política de verdadero vacío; no declarar acuerdo entre agentes sin respuesta. Mantener 116a pendiente de revisión; 116b–d bloqueadas por puertas/dependencias. No cerrar #116.
