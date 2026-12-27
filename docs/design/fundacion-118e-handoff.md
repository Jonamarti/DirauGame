# 118e · LAB TRIBU, persistencia y handoff (preparación P0)

Refs #118 (sólo 118e), #115, #1, #30, #31, #56 y AGENTS.md. Base main 112aa6613172ecdc5043f447576f98815d8e24c1 (#202 incorporada con autorización). CI push 52153271365 success. G0 activa. #33–40/#46/#116–122 y #124 pendientes de integración y aprobación. Declaración previa de las tres rutas propias en #118 comentario 8127562614. Consultadas 53 PR abiertas al asumir, rutas recientes #188–203 sin solape; revisión posterior de #204 (workflow DIPLO no fusionable) y #205 (diseño militar), sin solape. No editar 118a–d, otras ramas, CI, motor o UI. PR a main puede iniciar unit/Chromium Linux estándar, sin Pages; validate-engine manual no solicitado.

## Contratos reutilizados

- Leer los cuatro JSON de 118a–d: tabla de estados v3, reserva/salida/carga, llegada/receta/registro y suministro/disposición. El proyecto #118 sólo mantiene identidad, referencias, fase, progreso y estado. #46 conserva población y asignaciones; #119 stock y consumo; #120 agenda/custodia y hechos físicos; #116 derechos y Settlement; #117 contacto y #105–107 conocimiento. #122 necesidades/efectos; #121 sólo si suministro contratado. #197/#199/#198 incorporadas como documentación, D1–D3/TC1–TC6 y contratos pendientes. No crear un segundo dominio.
- #33/#35/#36/#37/#40 son propietarios de identidades, comandos/recibos, RNG, SaveEnvelope y diagnóstico; #38 del formato LAB y runner. LAB-009 exige comparar ejecución continua con recarga y cola/recibos/eventos/RNG reales. El banco anterior #72 y prueba Chromium IndexedDB de #37 son evidencia acotada, no se incorporan sus tipos por copiar ejemplos.
- #162–169 aportan propuestas de reloj, posición y asignaciones/órdenes; no renumerar fases ni fijar cadencias. El ejemplo usa ticks enteros y fases candidatas de #115, no un reloj definitivo.
- Consultas publicadas #37 (8127560342), #38 (8127560991), #46 (8127561559), #116 (8127562044), #120 (8127563224), #122 (8127563766), #124 (8127564478). Sin confirmaciones explícitas de propietarios de este corte al declarar. No se modifican archivos ajenos.

## LAB TRIBU declarativo

Archivo foundation-118e.cases.json v1, seed118, perfil 118b-c-test-v1. 19 proyecciones y cinco cintas independientes (53 filas, 58 puntos de checkpoint contando los iniciales). Cada fila contiene tick, fase, ID, verbo, snapshot esperado, guardas faltantes, resultado y payload simbólico opcional. Secuencia por posición estable. Cada cinta comparte un prefijo de plan/reserva/salida según corresponda. Las cinco alternativas NO son partidas simultáneas. Población agregada [origen, sitio, tránsito, bajas explícitas]; bienes por unidad independiente [grain kg, wood kg, tool piece]; no se suman unidades heterogéneas. Held es subconjunto del stock, no materia extra. Route es testigo de reserva/custodia, no capacidad ni grafo; el cupo histórico utilizado no se devuelve. Pasos/progreso se cotejan con receta civil de 118c; registro único por #116. Los datos se mantienen en el perímetro sintético sin consumo alimentario durante viaje; no convertir ration-test de 118d en grain kg.

| Cinta | Hitos esperados |
| --- | --- |
| normal (16 filas) | Plan/reserva t0; salida t1 752+48; reenvío, conflicto de payload y llegada prematura sin segundo efecto; llegada t3; obra t4/t5; único Settlement; repeticiones y nuevas órdenes inválidas no duplican. |
| hidden-revoked-return (15) | Llegada t3, espera; t4 no permiso; concesión de ensayo [5,6), obra 50% t5; t6 vencimiento impide segundo paso y suspende; retorno sin permiso rechazado t7; salida de retorno t8; t9 no recepción; t10 llegan 48 y 100/30/2 recuperables, 30 kg madera/2 herramientas consumidas permanecen contabilizadas. |
| cancel (6) | Liberación previa a partir sólo con confirmación; conserva 800 habitantes y todos los bienes; reenvío y salida posterior sin efecto. |
| interrupted (8) | Salida t1, bloqueo t2 sin mover población ni carga a destino, no llegada en ETA anterior t3; ejecución alternativa autorizada t3 con nuevo recibo t4; reserva histórica usada no reembolsada. |
| one-loss (8) | Una baja civil explícita en t2 por loss1: 752+47=799 vivos y 1 baja; reenvío no resta dos veces; llegada t3 de 39 civiles y 8 escoltas; fallo sin disposición rechazado; fallo autorizado conserva supervivientes/bienes en sitio provisional. |

Las referencias de recibo de llegada normal, retorno e interrupción se comparan con hechos de propietarios: no deducir recepción de ETA ni introducir otro ledger. Los permisos candidatos son hechos suministrados en intervalos excluyentes, no un algoritmo territorial. El caso hidden comparte admisión pública y vista t3 entre mundos W1/W2 de 118c (W2 tiene 80 residentes ajenos; no pertenecen a los 800 del grupo); publicación del informe en t5 por #105. Una autorización efectiva separada, no el informe, permite comenzar obra. La expiración del permiso antes del siguiente paso bloquea obra. No elegir política de conflicto, pérdida, ocupación o reruta de producto.

## Checkpoints y diagnóstico

Los tests comparan cada snapshot con invariantes independientes por fase y las tablas/ejemplos de 118a–d. Verifican arista autorizada, guardas suministradas, deltas de población/bienes, reserva/custodia, progreso y registro, reenvíos y conflicto del mismo ID, y rechazo sin cambio de proyección material. Se verifican las 12 etiquetas de estado de 118a v3, incluidas las terminales; la situación inicial sin proyecto es adicional.

Se materializa un envoltorio **exclusivo del banco** con version, fixture, tape, cursor, seed, refs (proyecto, perfil, receta/version, ubicación), snapshot, cola de filas pendientes, recibos procesados, eventos y centinela RNG {state:118, draws:0}. Los recibos retienen firma y resultado originales, incluidos rechazados; los eventos aceptados llevan causa/entidad/tick/fase/secuencia. Los IDs y firmas son simbólicos, no CommandEnvelope ni validación global de autenticidad. La cola contiene filas de una cinta ya escrita, no órdenes reales del scheduler. El comparador independiente construye el prefijo esperado, rechaza corrupción de versión/referencia/cola/recibos/eventos/cursor/estado/RNG, y conserva la copia buena. El hash SHA-256 canónico de diagnóstico ordena claves de objeto pero conserva orden de arrays. No es el hash aprobado del motor.

Se realiza ronda JSON en cada uno de los 58 checkpoints y se continúa la cinta desde cada restauración hasta el final, comparando todos los frames intermedios con la cinta continua y su prefijo independiente. La primera divergencia se localiza por cursor absoluto, tick, fase e ID incluso si el estado final coincide y también en un sufijo. Una mutación de población en el frame de salida localiza t1/p5/d. Esto prueba serialización y reproducción de **testigos preescritos**, NO ejecución/replay de comandos del motor, RNG real, SaveEnvelope de #37, scheduler, persistencia física, CAS, migraciones, IndexedDB, seguridad o no interferencia de producto. No fijar esquema ni reutilizar el reproductor como motor. En integración, #37/#38 deben guardar el WorldState real y datos causales de todos los propietarios (incluidos permisos/observaciones/recibos/agenda y RNG efectivo), ejecutar los comandos pendientes con el núcleo común y comparar resultados y primera divergencia, no leer las respuestas de esta fixture.

## Handoff candidato

#122: consumir ProjectRef y SettlementRef cuando exista, NeedRef/unidad/version/periodo, hechos netos utilizables de #120/#119, consumo y déficit por sus propietarios, referencias a suministro inicial/recurrente y disposición causal del proyecto. Ejemplo independiente de 118d: bloqueo periodo3, 0 recibido, 0 consumido, déficit10 ration-test, SupplyOrderRef order-A. No aplicar el ejemplo de raciones a la carga de las cintas ni asumir una dieta histórica. #122 decide cobertura, viabilidad y efectos de crisis; déficit no produce muerte, abandono, autonomía o independencia por sí solo.

#124: ReadModel autorizado con ProjectRef, TargetRef conocido, estado/progreso observado, fuente/fecha de informes, objetivos y SupplyOrderRef propios, alertas/riesgo/ETA sólo por información autorizada; propuestas de intención vía #35. El ejemplo W2 a t5 contiene awaiting-authorization, 0 bps, contact-report y opciones wait/negotiate/request-return, como proyección del momento de conocimiento antes de una eventual autorización posterior. No prometer que esas intenciones pueden ejecutarse. Mismo validador para IA y jugador con autoridad equivalente, sin stock/rutas/causas/IDs ocultos ni consulta privilegiada; #105–107 publican informes, #120 ruta, #122 cobertura. No implementar API, planner ni UI.

Decisiones pendientes: esquema SaveEnvelope/ScenarioFixture, canonicalización/hash de producto, retención de recibos/IDs y migraciones, suborden civil de revocación/recepción/cierre, identidad de recibo real por ejecución/línea/hecho, catálogo/modal y unidades de necesidades, pérdida/disposición/recuperación, filtros de conocimiento. Ninguna regla de balance o costes históricos consolidada. Handoff de integración requiere conformidad de dueños y G0/G1 y dependencias, no aprobar una casilla por una prueba de datos.

## Evidencia reproducida

Node v22.16.0, Git 2.47.3. Copia /tmp/dirau118e, ocho archivos padre cotejados con hashes del main base y baseline real 288/288, salida0. git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main exit128 por DNS; no checkout integral, Node 24.24.0 fijado ausente. Desde raíz de copia:

    node --test docs/lab/fixtures/foundation-118e.test.mjs
    node --test docs/lab/fixtures/foundation-118*.test.mjs
    git hash-object docs/lab/fixtures/foundation-118*

Observado 49/49 nuevas y 337/337 conjuntas (64+54+96+74+49), salida0, sin skip/TODO/cancelaciones; primer fallo ninguno. 19 snapshots, cinco cintas, cinco tests de continuación que recorren todos los checkpoints, cobertura de 12 estados, controles de corrupción, diagnóstico y handoff. Blobs padre JSON/test a: ca1c923d2d66941d47e0f3c01ace6bc006b689ae / 8cb52876c0fc54812146c96d6301bf4a3e8e386c; b: f9011e595f001628032d62b8667f09ccd7daff42 / 49eb9b8cae1eed455ee5d736c71cb9fd8f03d7d5; c: 44d3f80a33736f7f47bccc0ff1b417c832d61c71 / 3470443bc38b083a0efcc5f1d8b30e0cdf11ad6a; d: e252cd364ec3871161f5bfeea6b68b7c74e2e140 / f1ae1a85087d7141cc5059ff73afcfb0bd2cb7dd. Nuevos JSON 8396151137255f8241cbefcd5f37f8a8ea3b6db1 y test 50e8c3aeaf000a0a6a859f2f78867d67e47dc186; ambos cotejados con GitHub.

Controles negativos ejecutados mediante /tmp/dirau118e-mutations.py en 17 directorios temporales independientes: copiar los diez archivos foundation-118*, cambiar sólo el dato o expresión indicado, ejecutar node --test foundation-118e.test.mjs en la copia, comprobar exit1 y primer not ok, eliminar copia. Originales intactos y regresión/hashes comprobados después. El siguiente protocolo permite reproducir sin el script temporal:

| Mutación | Pasan/49 | Primer fallo |
| --- | ---: | --- |
| normal: repeat de d cambia outcome a accepted | 31 | phase tape normal |
| normal: conflict de d cambia payload a manifest-A | 31 | phase tape normal |
| normal: llegada a accepted cambia tick a 2 | 48 | phase tape normal |
| facts.loss.count=0 | 48 | phase tape one-loss |
| snapshots.failed people=[752,48,0,0] | 47 | phase tape one-loss |
| snapshots.blocked copia snapshot arrived | 48 | phase tape interrupted |
| facts.interrupted.oldBookingUsed=false | 48 | physical timing, net receipt and explicit one-person loss |
| facts.permits.hidden-revoked-return.until=7 | 48 | phase tape hidden-revoked-return |
| snapshots.returned origin wood=60 | 47 | snapshot returned |
| publicWorlds[1].t3 añade contact-report | 48 | hidden occupancy does not alter public admission or expose report before receipt |
| snapshots.operational registry añade settlement-B | 46 | parent references and LAB metadata |
| handoff.124.asOf=4 | 48 | handoff separates needs, observed facts, and planning intents |
| restore: igualar expected.processed a x.processed antes de assert | 48 | checkpoint rejects receipt |
| restore: igualar expected.rng a x.rng antes de assert | 47 | checkpoint rejects rng |
| restore: igualar expected.queue a x.queue antes de assert | 48 | checkpoint rejects queue |
| firstDivergence: empezar bucle en max(length)-1 | 48 | first divergence is reported even when the final state matches |
| restore: igualar expected.refs a x.refs antes de assert | 48 | checkpoint rejects reference |

Todos exit1. El primer fallo identifica el oráculo, no divergencia real del motor. El control diagnóstico explícito localiza la diferencia compensada en t1/p5/d. No se ejecutó #31 global local, suites integradas de otros dominios, motor, persistencia real, Android físico ni balance. CI estándar a main no ejecuta estas fixtures. No lanzar workflows manuales ni usar una CI ajena a este head como aprobación. No fusionar, cerrar ni marcar aceptación sin autorización. Auditoría transversal posterior de 118a–e separada de esta entrega.
