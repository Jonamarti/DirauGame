# 118a · Proyecto fundacional y máquina de estados (P0)

Refs #118, #115, #1, #56, #30, #31. Base main b56a1930d3928a318f724306ed3e27e60bfc4a6b. G0 activa. #116/#117/#119/#120, #33/#35/#46/#11/#12/#16 pendientes; #121 sólo para suministro contratado exterior, #123 no bloquea fundación consentida. Propuesta, no API de producto. 22 PR abiertas revisadas y rutas sin solapes al asumir; anuncio previo en #118. Ramas de #116/#119/#120 independientes, no se importan ni editan. #126 y #139 son candidatos sin aprobar.

## Referencias reutilizables

#33 y el banco g1-state ofrecen IDs escalares; g1-contract y #35 ofrecen envoltorios, recibos y eventos causales experimentales. #46, docs/design/poblacion.md y POPULATION.md separan filas disjuntas de afiliaciones; no usar la clave de ubicación del prototipo como ID persistente. MARKET.md conserva balance por bien y contraparte finita, MEDIEVAL.md separa insumos, trabajo, suministros y caja; sus entregas y escalas no son contrato de tránsito ni calibración histórica. No hay registro FoundationProject equivalente identificado en árbol de main; no modificar prototipo, reglas 1–7, CI, ni crear módulos de producto.

## Tipos lógicos candidatos (inmutables)

FoundationProject: id opaco persistente, schemaVersion, actorId CommunityId, authorityRef de mandato, origin SettlementId o ubicación autorizada, targetRef público #105 y targetCellId material interno resuelto en ejecución, kind (temporal/military/commercial/extraction/civil/urban como #116a), recipeId/version, cohortRefs y roles (civil/oficio/escolta) por asignación de #46, peopleReservationRefs, materialReservationRefs de #119, capacityBookingRefs, routeRef, shipmentRefs/TransitId de #120, missionRef #117, supportOrderRefs, progressCompletedSteps, recipeTotalSteps, status, suspensionReason interno, creationDate, lastTransitionEventId, settlementId nullable hasta registro, returnIntent si procede. Referencias y planes, no copias de censo, saldo, lote, derechos ni cupo. Cantidades solicitadas son intención, no existencia. Identidad de operador y actor no se confunden con autoridad. #46 conserva población y ubicación única; #119 stock y reservas; #120 custodia carga en movimiento y cupos; #116 derechos e identidad Settlement. #118 posee estado del proyecto/progreso y encarga operaciones al orquestador. #16 valida escolta disponible, también consume y deja trabajo en origen.

Receta versionada: kind, espacio requerido (unidad de área acordada con #11/#116), pasos indivisibles positivos, necesidades por paso de trabajo (unidad de capacidad por perfil pendiente), líneas GoodId/catalogVersion/cantidad/unidad, clasificación consumible o capital instalado y referencia a requisitos físicos. Unidades enteras seguras hasta 2^53−1, validar sumas/productos; personas enteras, fecha civil #34, cantidades por Good #119, carga equivalente por #120; no sumar kg y piezas. Progreso presentado en puntos básicos floor(10000*completedSteps/totalSteps), cálculo intermedio exacto; 0..10000, total >0, no redondear consumo de materiales a partir del porcentaje. Paso explícito indivisible; sin material/trabajo/espacio suficiente no aplicar ningún débito. No progreso por timer. Herramientas sólo consumibles en receta sintética; otras son capital, con disposición explícita al abandonar. No exigir agricultura ni producción local de comida: evaluar recursos realmente disponibles y plan de apoyo; riesgo futuro no es permiso omnisciente.

## Estados y guardas

La tabla ejecutable de oráculo está en foundation-118a.json (27 aristas, 12 estados, fixture v3). No es motor, sólo transición abstracta sobre hechos suministrados por dobles booleanos, sin ejecución de los dominios. Resumen:

| Desde | Acción / condición | Resultado |
| --- | --- | --- |
| planned | reserve: autoridad, referencias, personas, stock y cupo válidos | reserved; preparación atómica, no movimiento |
| planned/reserved | cancel antes de salir; liberar reservas/cupo activos en reserved | cancelled; sin sumar mercancía ni habitantes |
| reserved | depart: revalidar autoridad, personas, stock, cupo y paso | in-transit; confirmar débitos y custodia juntos |
| in-transit | arrive: recibo físico de llegada acreditado | at-destination; #46 ubica personas, #119 recibe desde #120, no Settlement automático |
| at-destination | wait ante contacto/permiso pendiente | awaiting-authorization |
| at-destination/awaiting-authorization | begin: autoridad, permiso material de fundación, espacio | building |
| building | work: revalidar autoridad, permiso, espacio, trabajo, materiales y remainingWork | building; un paso de receta por efecto confirmado |
| building/at-destination/awaiting-authorization | suspend: orden autorizada o evento causal del orquestador | suspended; conservar progreso y ubicación, no liberar recursos implícitamente |
| suspended | resume: llegada, autoridad, permiso, espacio, trabajo, materiales | building |
| building | finish: progreso completo, autoridad, permiso revalidado, espacio y registro preparado por #116 | operational; registro Settlement exactamente una vez, atómico |
| suspended | finish (candidato B, v3): llegada acreditada, autoridad, permiso revalidado, espacio, progreso completo y registro preparado por #116 | operational; sin nuevo paso de trabajo ni consumo de materiales; registro atómico una sola vez |
| in-transit/at-destination/awaiting-authorization/building/suspended | return/evacuate: autoridad, cupo, paso, disposición recuperable | returning; movimiento real, no teletransporte |
| returning | return-arrive: recibo físico y disposición de personas/carga | returned |
| in-transit/at-destination/awaiting-authorization/building/suspended/returning | fail: pérdidas y disposición de supervivientes/bienes contabilizadas | failed |

Terminales del proyecto: operational, cancelled, returned, failed; abandono posterior de Settlement no es transición de este proyecto. Plan crea un proyecto nuevo sólo tras validar sobre #35, no es arista de un proyecto existente. Cancelación tras salida expresa intención de retorno; si no hay cupo/paso, permanece en estado actual y tramita espera/alternativa, no se inventa una llegada. Rechazo de work conserva estado y progreso; suspensión posterior es un evento causal distinto, no mutación encubierta del rechazo. Si llega una expedición sin permiso de construir, la llegada física sigue contabilizada: contacto y espera, no anexión. No confundir permiso de tránsito/espera con derecho de construcción. El hecho 'arrival' es recibo de los dominios propietarios, no afirmación del cliente. 'registration' significa operación preparada de #116, no una bandera elegida por jugador; registrar y terminar en una confirmación. 'disposition' exige ubicación única de todos los supervivientes y custodia/destino explícitos de bienes, incluso si permanecen en la zona. Fallar no implica matar ni destruir automáticamente. 'recoverable' requiere inventario de recuperación acreditado y tratamiento de capital instalado, no recuperar lo que se consumió.

## Contratos de colaboración y temporalidad

- #116a PR #126: territorialAccess(snapshot, {cellId, actorId: CommunityId, purpose: foundation, date: CivilDate}); allowed habilita sólo la guarda territorial, denied/needs-resolution no. Validar paso separado antes de movimiento, revalidar en llegada, cada paso y registro; intervalos [from,until). #105 publica sólo observación recibida, no razones internas. Planificación de destino por referencia conocida y autoridad, no consulta del mapa oculto. #117 emite contacto/informe; no se duplica archivo de conocimiento.
- #119a PR #139: reserve/release/withdraw/receive/consume por orquestador, referencias de lote y reserva; FEFO y caducidad propiedad de #119. Reserva no es retirada. Salida de almacén y alta de custodia #120 una vez; llegada inversa con pérdidas explícitas. #46 movimiento de cohortes y #120 capacidad/traslado en la misma transacción; si falla una línea, nada cambia. No repetir débitos al construir.
- #35/#56: CommandEnvelope id/actor/tick/sequence/payload; autorización al ejecutar, rechazo material sin RNG ni mutación, duplicado exacto retorna recibo previo incluso rechazado, conflicto de payload se rechaza. Los eventos internos de llegada, pérdida, suspensión y registro son causales, ordenados y no equivalen a respuesta pública. La tabla rechaza una nueva orden finish en estado operativo; un ID exacto repetido se resuelve antes de consultar estado, devuelve recibo, no crea otro Settlement.
- #115 fases candidatas: plan y compromisos (1), llegadas/mermas/devoluciones (2), producción primaria (3), asignación/reservas/cupo (4), salidas (5), construcción/consumo con insumos presentes (6), efectos (7), publicación (8). Propuesta: finish en fase 6 junto al último paso completo si registro autorizado; no adelantar reloj, no dar por llegado envío por tiempo sin recibo. En fixture de #118 t3 llega, t4 50%, t5 100%; no trabajar en fase 6 del mismo tick t3 en ese perfil. El inicio de obra debe estar parametrizado, no impuesto como regla histórica. Fechas cruzadas por reloj común, orden fecha/fase/ID, no cuatro semanas por mes.
- #37: persistir proyecto, referencias, receta y versión, progreso, cola/recibos y RNG del dueño común; resolver referencias al restaurar, rechazo seguro de corrupción, no crear otro formato. Replay y transacciones reales son pruebas futuras, no acreditadas aquí.

## Decisiones pendientes (no consolidar reglas)

Se solicitó coordinación en #116, #119 y #120. Confirmación aún pendiente.
1. Destino provisional antes de Settlement: A inventario #119 referenciado a CellId/operador, B identificador provisional de lugar reconocido por #116, no un Settlement operativo. Para 48 personas y carga recibida, ambos deben conservar 48 y toda carga neta; no duplicar registro. Si falta ubicación aprobada no se implementa llegada real.
2. Permiso para tipo militar/extracción/comercial: A foundation suficiente para obra inicial, permisos específicos para actividad; B exigir también finalidad específica antes de obra. En una celda con sólo foundation, A construye y B espera. Acordar con #116/#123; fixture sólo representa permiso material ya resuelto.
3. Política de verdadero vacío sin derechos/presencia: allowed por política explícita o needs-resolution; consumir respuesta #116 sin inferir por 0 residentes. Espera/retorno requiere sus propios derechos.
4. Si caducan 2 unidades de una reserva de 5, liberar reserva completa o sólo asignación afectada (0 o 3 activas), decisión de #119. En ambos casos revalidar material antes de salida/obra, sin reposición mágica.
5. Llegada t3: permitir obra en fase 6 de t3 o iniciar siguiente tick; en perfil de fixture #118 se fija t4/t5, en producto depende del scheduler y receta. No reanclar oráculo para ocultar divergencias. Confirmar con #34/#35/#120.

## Evidencia local y límites

Fixture seed 118, versión 1. Node v22.16.0 y Git 2.47.3, copia aislada de dos archivos. Comando ejecutado:
    node --test docs/lab/fixtures/foundation-118a.test.mjs
41/41, salida 0 (35 casos explícitos y 6 comprobaciones de estructura/guardas/aritmética/tiempo), sin skips, TODO ni cancelaciones. Esperado/observado: 40+8=48, 800−48=752, 752+48=800; localFoodProduction=0 no bloquea begin; pasos de 30 kg madera + 2 herramientas, progreso 0/5000/10000 bps; salida t1 y llegada t3, retorno 2 ticks. Denegación, material/cupo/personas/espacio insuficientes, revocación, registro fallido, llegada temprana, cancelación tardía y pérdida sin disposición bloquean aristas pertinentes. No se ejecutan débitos, guardado ni comandos reales; se verifican datos y guardas abstractas, no la simulación.

Control negativo real en copia desechable:
    tmp=$(mktemp -d)
    cp docs/lab/fixtures/foundation-118a* "$tmp/"
    sed -i 's/facts\[g\] === true/facts[g] !== false || g === "foundation"/' "$tmp/foundation-118a.test.mjs"
    node --test "$tmp/foundation-118a.test.mjs"
    status=$?
    rm -rf "$tmp"
    test "$status" -eq 1
Observado 36/41, cinco fallos esperados, salida 1, primero 'denied' (esperado null, observado building). Mutación permisiva también acepta guardas ausentes. No existe primer tick divergente del motor: primer caso contractual divergente identificado. Original intacto.

Blobs locales git hash-object y GitHub cotejados en commit de pruebas 38286d595d509a212545d31c9f5903ee60f469a7:
- foundation-118a.json 444bf505f8eccc83ae77b7afdbf8490be727f7f7
- foundation-118a.test.mjs 82467d3c2c8e7965b8ce17f005d8b26fe97f6e9b

Regresión global #31 no ejecutada: git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main salida 128 DNS Could not resolve host, sin checkout completo ni Node 24.24.0 fijado. Repetir en entorno autorizado: node --test prototype/cabinet/market.test.mjs; node --test --test-isolation=none prototype/cabinet/medieval.test.mjs; node --test ci/preview.test.mjs y verificador prototype/g1-validation/verify.mjs con sus dependencias y perfil navegador fijados. CI-preview en PR a main puede ejecutar unit/browser Linux estándar, no Pages; validate-engine manual no se solicita, no modificar workflows. No hay resultado CI en este corte. Integración, transacciones multi-dominio, guardado/replay, contacto oculto real, móvil y 118b–e bloqueados; no marcar casillas, fusionar ni cerrar issue.

## Segunda revisión de 118a · fixture v2

Sobre head e47c00c1b577641be0e9ad85212499b158c7dc1a, reproducción exacta de los blobs v1: 41/41, mutación de autorización 36/41, salida 1, primer fallo denied. Se corrige el recuento documental (26 aristas, 12 estados) y se exige remainingWork para work: completedSteps entero seguro en [0,totalSteps), totalSteps positivo validado por receta. Si se completó el 100% y falta registro, no se consume otro paso; finish sólo cuando permiso, espacio y registro se confirman. No se resuelve aquí si la última obra y registro se confirman juntos o se registra posteriormente, ni se implementan débitos. La prueba v2 es un oráculo, no un motor.

Node v22.16.0, Git 2.47.3. Comando: node --test docs/lab/fixtures/foundation-118a.test.mjs. Observado 43/43, salida 0, sin skips/TODO/cancelaciones. Fronteras: 0 y total−1 admiten work; total, total+1, −1 y 0.5 lo rechazan. En copia desechable, sustituir facts[g] === true por g === "remainingWork" || facts[g] === true: 40/43, salida 1, tres fallos esperados; primero already-complete. Repetir mutación de autorización v1 sobre v2: 38/43, salida 1, primero denied. Mismo comando sobre copia de los dos archivos, sin modificar originales. No primer tick de motor. Hashes locales v2: JSON f8e321830709847c848dbbbe70f5483d4b901a89, test d76b74f7fb7117855fa052f1b225a18a8db8a156.

CI del corte v1: https://github.com/Jonamarti/DirauGame/actions/runs/52101302410 unit y Chromium correctos, empaquetado/publicación omitidos. No acredita la nueva suite ni Android físico. Regresión completa local sigue bloqueada por DNS y Node fijado ausente. No relanzar manualmente. #140 confirma candidato de cupo, custodia, fechas y recibo físico; destino provisional, factor modal para personas y acoplamiento con #46 pendientes. #123a consume la misma autorización material de #116: un acuerdo aceptado no concede acceso por sí solo. No hay consenso explícito de responsables todavía.

## Cuarta revisión: finalización suspendida (fixture v3)

Contraejemplo documentado en #118, comentario 8123290418. Base inmediata 9d56464b6e699956517386b3047df09ff85c3577; main original b56a1930d3928a318f724306ed3e27e60bfc4a6b. Main observada 568fcc0fa585a98b06f7041cf9f6018583c2c589: cambios de maplab/empaquetado sin solape; no rebase. No se modifica código de producto ni 118b–e.

Al alcanzar los dos pasos previstos, progress=10000 bps. Revocación temporal de permiso impide finish y permite suspensión por evento autorizado. Recuperado el permiso, si no quedan materiales o capacidad para otro paso, la tabla v2 bloquea suspended/resume y suspended/finish. Dos alternativas: A transición de reanudación especial de obra completa sin consumir, luego finish; B finish directo desde suspended con arrival, authority, foundation, space, complete, registration, sin work, materials ni remainingWork. Para la misma entrada A requeriría dos transiciones, B una; ambas conservan materiales y población y no registran nada con permiso revocado. La fixture v3 prueba B, candidato mínimo (no se aprueba política de producto). Mantiene resume anterior, no redefine los motivos de suspensión ni la política de permisos de #116. complete requiere pasos enteros iguales al total positivo y validado de la receta, no porcentaje redondeado ni afirmación del cliente. El recibo de llegada debe acreditar ubicación vigente, no una llegada histórica a otro sitio. #116 prepara registro y el orquestador confirma el registro y transición juntos; ninguna alta si falla. No implica crear derechos ni resuelve permisos específicos, ubicación provisional, desalojo, caducidad de reservas o fase de registro. Confirmación de #116/#35 pendiente.

### Evidencia reproducida en esta revisión

Copia aislada con Node v22.16.0 y Git 2.47.3. Reproducción del corte v2 sobre los blobs f8e321830709847c848dbbbe70f5483d4b901a89 y d76b74f7fb7117855fa052f1b225a18a8db8a156: 43/43, salida 0. v3 seed 118: 64/64, salida 0, sin skip/TODO/cancelaciones. Se añaden 19 casos declarados (12 positivos faltantes, 1 nueva transición positiva, 6 negativas de sus guardas) y 2 pruebas (cobertura/alcanzabilidad y frontera de progreso exacto). Ahora 27/27 aristas con ejemplo positivo explícito frente a 14/26; los 12 estados son alcanzables en el grafo abstracto, no prueba de alcanzabilidad material. Las guardas se comprueban independientemente. No hay simulación de consumo, mutaciones del mundo, recibos reales ni replay.

Comando en cada versión desde el directorio con los dos archivos:
    node --test docs/lab/fixtures/foundation-118a.test.mjs
    git hash-object docs/lab/fixtures/foundation-118a*
Blobs de v3 comprobados localmente: JSON ca1c923d2d66941d47e0f3c01ace6bc006b689ae; test 8cb52876c0fc54812146c96d6301bf4a3e8e386c.

Controles negativos ejecutados con el mismo node --test sobre copias desechables independientes de los dos archivos (eliminar copia tras comprobar exit=1):
1. En JSON, añadir work y materials a la lista de guardas de suspended/finish. 62/64, dos fallos, primero finish-suspended-complete (esperado operational, observado null).
2. En test, sustituir facts[g] === true por g === "remainingWork" || facts[g] === true. 61/64, tres fallos, primero already-complete.
3. En test, sustituir facts[g] === true por facts[g] !== false || g === "foundation". 57/64, siete fallos, primero denied.
4. En JSON, eliminar fila de caso return-suspended, conservando la transición. 62/63, un fallo, primero explicit positive examples cover every edge; all states are structurally reachable. Detecta pérdida de cobertura sin cambiar regla.
Los cuatro devuelven 1. Original intacto tras mutaciones (mismos hashes). Primera divergencia es nombre de caso contractual; no tick de motor.

CI del corte v2 https://github.com/Jonamarti/DirauGame/actions/runs/52101915510 verde (unit y Chromium; sin Pages), no acredita v3 ni ejecución de estas fixtures. git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main devuelve 128 por DNS (Could not resolve host); Node requerido 24.24.0 no disponible en el entorno local utilizado. No se ejecutó regresión global #31, motor, persistencia, móvil ni integración. CI automática estándar de PR puede ejecutarse, no se modifica workflow ni se solicita ejecución manual. #117/#175 confirma candidato de referencias de misión y encuentro; #119/#155 y #120/#140/#179 mantienen ledger/custodia y cupos por sus propietarios. G0, contratos y revisión pendientes. No fusionar, cerrar ni marcar casillas.
