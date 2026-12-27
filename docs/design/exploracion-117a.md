# 117a · Adaptador y contrato de exploración y contacto

Refs #117, #115, #1, #56, #30, #31 y AGENTS.md. Propuesta preparatoria, no API aprobada. Base main 7170f20aaddcbf19a73826f7914d1233945a8ef9 (incluye MapLab v0.2, #156). G0 activa. #116/#105–107/#11/#16/#34–40 pendientes; P2 no habilitada. Preparación exclusiva de 117a, sin implementar ciclo de reconocimiento 117b, contacto fundacional 117c ni regresión CW de 117d. Revisadas 29 PR abiertas y sus rutas al asumir, sin solapes con los tres archivos nuevos. Rama independiente de main para no integrar por anticipado las ramas de otros contratos. No se toca el motor, MapLab, laboratorio, UI, CI ni las cinco provincias SVG.

## Evidencia reutilizable y propietarios

- #33 y `prototype/g1-state/snapshot.ts` (a827bc191ba78c854b6d25ace4bef25d17f1a991) ofrecen identidades de la fixture fija; `prototype/g1-contract/contract.ts` (4343107bb379526a1b74849f5d31cf935c3a6209) ensaya reloj, RNG, envoltorios, recibos y causas. Reutilizar el contrato que finalmente apruebe G1, no el decoder de cinco provincias ni los payloads ficticios.
- #11: MapLab genera relieve/hidrografía reproducible; #142–150 y puertas MAP-FÍSICO/MAP-FINAL regulan su evolución. No es topología política ni conectividad aprobada. `prototype/ui-map/LAB.md` describe una ruta experimental y cuatro semanas de entregas sin stock persistente ni movimiento de personas; no convertirla en motor de expediciones.
- #116a (#126, 889427bd71707a30eb98d4393203d7cd91aeed03) y #137: celdas, comunidades, presencia, derechos y consulta material territorialAccess, no provincia como título. #46 (POPULATION.md y docs/design/poblacion.md) conserva cohortes disjuntas, ubicaciones y afiliaciones. No reutilizar IDs derivados de ubicación como identidades móviles persistentes.
- #105–107 y #114 (cc42d89d0b67fb21004ebd546ca5ddb0d931cc7b, conocimiento-mundo.md): registro por custodio institucional, referencias opacas de áreas/contactos conocidas, valor capturado inmutable, fecha observada y recibida, procedencia, incertidumbre y proyección. #105 posee la adquisición y archivo, #106 fragmentos/geometría y #107 vigencia y corroboración. #117 no añade FogOfWarState ni duplica sus evaluadores.
- #118a (#152, 9d56464b6e699956517386b3047df09ff85c3577) mantiene proyecto de fundación y referencias de cohortes; #46 es censo y ubicación; #119 almacén y reservas; #120a (#140, a1b7c1e0ab920dc154bfd46a257a5bbc7b9503fd) conectividad/cupo y custodia de carga en tránsito. #16 define movimiento/mandos/perfiles cuando se apruebe, #11 topología. #123a (#157, 6dfd24d5c9305f0a2531a8a118def8d42ff7dd0d) conserva acuerdos y disputas. #117 sólo mantiene misión y evento de encuentro, no Settlement ni registro de derechos.

Consulta de rutas de main: no se encontró un módulo de misión/archivo de conocimiento existente equivalente. Los contratos citados son candidatos, no dependencias de imports instaladas. Reutilizar sus interfaces lógicas sin copiar archivos ni consolidar firmas. Solicitudes de coordinación: #105 comentario 8121591825, #11 comentario 8121592445 (incluye #16/#120), #118 comentario 8121593047 (incluye #123). No se ha recibido aprobación; el adaptador y el punto de transferencia de borradores siguen pendientes.

## Tipos lógicos candidatos y límites

Todos los IDs opacos, persistentes y versionados. Las referencias públicas del custodio se resuelven sólo por la vista autorizada; no son los IDs materiales de celdas, comunidades, fuentes o geometría. No asignar referencias públicas mediante un contador global de entidades ocultas.

| Registro lógico | Campos mínimos / frontera |
| --- | --- |
| MissionPlan | actorId/mandato, originRef conocida, target discriminado (approxAreaRef o rumbo/objetivo admisible según perfil), capabilityRef y versión, solicitud de personas/recursos, presupuesto de distancia/duración/carga, fecha prevista de salida como intención |
| Mission | id material, referencia pública por custodio, actor y autoridad, originRef, objetivo original, perfil/versiones, groupRef, reservationRefs, movementRef, fechas/ticks de creación/salida/último cambio, estado interno, referencias de observaciones pendientes, intención de retorno, causa de transición |
| MovementRequest | missionRef material, groupRef y reservas, objetivo público/resuelto en ejecución, perfil y presupuesto, fecha/fase; consumido por adaptador #11/#16 o #120 cuando se apruebe |
| MovementReceipt | id y causa de ejecución, fecha/tick/fase, estado y posición material interna, recursos/tiempo/distancia consumidos según dueño, ubicación de personas/carga ya confirmada por los contratos propietarios |
| EncounterEvent | id interno, causeRef, missionId, fecha/tick/fase, ubicación y participantes materiales, tipo/alcance del encuentro, estado de espera o disposición; nunca equivale a permiso ni evento público |
| Observation handoff | referencia de borrador, misión/fuente, custodio autorizado, tema/atributo y área/referencia conocida, valor capturado o intervalo/ausencia observada, unidad, precisión/calidad/cobertura, procedencia y tick observado, versión; #105 asigna referencia pública/recibo y registra tick recibido |
| MissionView | únicamente identidad pública, intenciones, compromisos propios autorizados y hechos recibidos. #105 y permisos de consulta resuelven qué se muestra; no una copia filtrada de WorldState enviada al cliente |

Los registros del banco abrevian estos campos: son entradas y postcondiciones, no esquemas de almacenamiento completos. En particular capturedValue.fragmentRef representa una referencia a un fragmento capturado, no una geometría real entregada ni prueba de recorte. El adaptador debe entregar valor/fragmento congelado y validado por #105/#106 (o referencia a artefacto inmutable bajo su propiedad), jamás referencia viva a una celda. La misión guarda referencias de borradores, no otro archivo de conocimiento; al transferir borrador/recibo mantener un único propietario del payload y su agenda. La política final de IDs, tamaño de payload y retención requiere revisión con #105/#106/#111/#37.

La solicitud de personas es intención positiva entera, no un saldo de habitantes. #46/#118 reservan y mueven cohortes o grupo existente, #119 registra suministros y pérdidas, #120 custodia transporte; no mantener contadores paralelos en Mission. Una expedición de exploración no exige construir asentamiento ni introducir población nueva. Autoridad de la comunidad y operador se validan por sus contratos, no se confunden con nombre de gobierno.

Distancia de ensayo: metros enteros no negativos para progreso y presupuesto positivo; duración en ticks semanales enteros de #34, calendario civil común, sin reloj de pared. No usar cuatro semanas como mes. Rango candidato de enteros seguros hasta 2^53-1 y productos/sumas exactos; cero progreso válido, cero/negativo/facción de presupuesto o personas inválido. Sin conversiones geodésicas ni redondeo en fixture; los metros son entradas sintéticas de recibos, no distancias del mapa. #11/#16/#120 decidirán proyección, perfiles, unidad de resolución, cuantización y redondeo conservador. La capacidad de carga se consume de #119/#120 (masa/carga equivalente versionada), no se duplica ni se deduce de km o personas. No fijar velocidad, consumo, riesgo, duración o retorno de todos los modos con este banco.

## Frontera pública/material y comandos

Reutilizar CommandEnvelope, recibos/idempotencia y autorización de #35; los comandos siguientes son nombres lógicos, no un canal paralelo. El orquestador prepara y confirma cambios de todos los dominios. Rechazo no altera material ni RNG; repetición exacta devuelve recibo previo, ID con payload diferente se rechaza; distinguir recibo de rechazo del avance normal del reloj. Revalidar autoridad, recursos y derechos en fase de ejecución; no usar precondiciones ocultas para decidir el recibo público inicial. Igual orden, igual conocimiento y mismos compromisos propios autorizados deben producir la misma admisión pública aunque cambie la topología/ocupación oculta. Admitir una orden no garantiza éxito físico.

| Intención | Validación pública / ejecución material candidata |
| --- | --- |
| plan | Autoridad, origen conocido, objetivo aproximado admisible, perfil/capacidad conocidos y presupuesto sintácticamente válido. Guardar intención y referencia pública; no calcular ruta óptima verdadera, reservar población dos veces, revelar ID oculto ni dar permiso territorial. |
| launch | Mandato vigente y misión propia en estado planificable; orquestador valida compromisos, prepara grupo, suministros, cupo/perfil y movimiento con #46/#118/#119/#11/#16/#120. Sólo recibo material confirmado marca salida. Si acceso real no permite avanzar, resolver espera/fallo según contrato, no filtrar motivo oculto en la admisión. |
| cancel | Antes de salir, liberar sólo reservas realmente activas mediante sus dueños y confirmar cancelación. Después de salir, expresa intención de regresar/abortar, no restaura automáticamente stock ni personas. Si hay observación capturada, no publicar por cancelar; seguir política de transporte/archivo. |
| return | Solicitar regreso de grupo existente, revalidar posibilidad/paso/cupo/recursos; esperar o buscar alternativa autorizada si no puede retornar. La llegada se confirma por recibo, y la recepción del informe por #105, no por el acto de emitir la orden. |

Estados internos candidatos: planned, awaiting-launch, outbound, on-site, awaiting-authority, returning, returned, cancelled, failed (con disposición real de personas/carga). Intento de regreso puede permanecer pendiente sin cambiar ubicación. No se fija aquí la máquina de transiciones de 117b ni se decide cuándo una misión fracasa o quién rescata al grupo. returned no implica que todos los borradores fueran entregados: el recibo de información es separado. Terminal no significa destruir población; la disposición y posibles pérdidas las llevan los dueños de estado. No crear un evento público por cada transición material; la vista sólo registra hechos propios/observados autorizados. No revelar tiempos reales, progreso, ruta, coste exacto, recuento de borradores o encuentros no recibidos, tampoco en errores, hitboxes, IA, notificaciones, exportaciones o serializaciones de consultas. Diagnóstico omnisciente sólo LAB explícito.

## Adaptador de movimiento abstracto y publicación

Entrada pública planificable por rumbo/referencia aproximada con incertidumbre. No exigir que el observador posea la geometría verdadera del destino. El ejecutor autorizado resuelve materialmente el movimiento por #11/#16, revalida paso territorial #116 y demás guardas; futuro #120 aporta conectividad, cupo y tránsito donde proceda. No introducir algoritmo de pathfinding, tabla de adyacencia pública derivada del terreno oculto, transporte ni segundo reloj en #117. El banco básico suministra recibos internos de salida, llegada y regreso como datos; no computa ruta, costes, consumo, tiempo o encuentro a partir del mundo. Enlace propuesto entre contratos, no implementación del adaptador.

Fases candidatas del plan maestro: 1 intención/compromisos; 2 llegada, pérdidas y devoluciones; 4 reservas/cupo; 5 salidas; 8 publicación de informes recibidos. Una observación al llegar captura sólo lo efectivamente observado, con timestamp y fuente. #105/#106 validan tema, cobertura, custodio, referencias y contenido, #107 calcula vigencia sobre tick observado, no recibido. Los borradores viajan o esperan según canal disponible; al recibir, ingestión autorizada e idempotente por #105 y publicación en fase 8. #108 añade transmisión por rutas más tarde. No esperar #108–113 completos para el contrato básico; tampoco sustituirlos con una segunda red. No inferir F2/vecinos/nombres/recursos a partir de F1, ni compartir informes con B por defecto. Ausencia observada se limita a lugar, alcance, fecha y fuente, nunca a ausencia universal.

El encuentro es una señal material de #117: permite resolver contacto según autoridades y detener actuaciones irreversibles mientras #116 no autoriza. Un proyecto #118 no registra asentamiento ni cambia título sólo por llegar, descubrir o recibir un informe; consume la autorización vigente de #116 cuando ejecute. #123 inicia negociación sólo mediante hechos/opciones permitidos y sus propias reglas, no una segunda autoridad. El evento interno no revela identidad, conteo, presencia ni motivo al custodio antes de un informe/efecto legítimamente recibido. La fixture de W1/W2 contiene alternativas sintéticas de admisión, no se ha ejecutado resolución de contacto (117c).

## Oráculos de la fixture

`../lab/fixtures/exploration-117a.json`, seed 117, versión 1. Escenario de referencias sintéticas, no ScenarioFixture ni SaveEnvelope de #38/#37. R1 conocida, R2 sólo rumor; A y B son custodios distintos. Las alternativas W1/W2 y el evento de encuentro son testigos independientes de frontera, no una simulación de 117b/c. Los 100 habitantes contabilizados son las cohortes de origen de A del caso de viaje, no población global de W2 (tiene además su propia comunidad oculta).

| Dato | Esperado |
| --- | --- |
| Plan en t0 | A pide 8 personas, capacidad walk-v1, origen conocido y objetivo aproximado rumor-R2; no se incluye geometría oculta ni ruta óptima. |
| Admisión W1/W2 | Celda/geom distintas y 0/80 residentes materiales; mismas respuestas públicas accepted/mission-A-1 suministradas. No se prueba una función de admisión real. |
| Movimiento suministrado | Salida t1 fase 5, llegada t3 fase 2, retorno t3 fase 5, llegada a origen t5 fase 2; 800+900=1700 m y 4 ticks transcurridos desde salida, dentro de 2000 m/5 ticks. |
| Cohortes | 100 en origen al planificar; 92+8 tránsito en t1; 92+8 destino al llegar en t3 fase 2; 92+8 tránsito en t4; 100 origen tras retorno t5. No copiar población en Mission. |
| Observación y entrega | F1 observado t3, recibido t5; antes de t5 fase 8 no aparece en A. En t5 fase 8 sólo F1 para A; F2 y B siguen sin descubrimiento nuevo. No es prueba de geometría/archivo real. |
| Encuentro | Evento material t3 con causa y participante interno; espera de autoridad, sin alta de Settlement ni publicación prematura. |
| Cancelación/retorno | Pre-salida liberar reservas; después de salir esperar retorno físico sin teletransporte; si no hay movimiento de regreso disponible, esperar resolución. |
| Fronteras | 2000 m/5 ticks admisibles; 2001 o 6 no; cero progreso admisible, negativos/fracción/overflow no. |
| Negativas | 8 entradas concretas: origen/objetivo/capacidad desconocidos, actor ajeno a la vista A, personas cero/negativas/fraccionarias y presupuesto cero. No son recibos de rechazo ejecutados. |

El caso t3 contiene un retorno solicitado en fase 1 mientras todavía viaja, condicionado a la llegada acreditada y a las guardas en fase 5. El snapshot t3 es un muestreo en fase 2 antes de la salida de vuelta, no el cierre de tick. No implica que el jugador viera la llegada en fase 1. El estado on-site de Mission y el borrador se muestrean en esa llegada. La publicación t5 fase 7 vs 8 diferencia recepción material de consulta publicada. Los IDs de ejemplo de recibo, misión, grupo y viaje no son un formato definitivo.

## Decisiones abiertas para los dueños de contratos

1. Movimiento y retorno: para un grupo que llega en t3 fase 2, A = aceptar intención de retorno condicionada precomprometida en fase 1 y, si materialmente viable, salir en fase 5 (caso de banco, t5 de regreso); B = exigir presencia acreditada al admitir una orden de retorno nueva en fase 1, con nueva orden en t4 y regreso t6 en este mismo perfil de dos ticks. Acordar con #34/#35/#11/#16; no imponer transición ni retraso de producto. Retornar no exige conocer por adelantado camino óptimo oculto.
2. Presupuesto: 2000 m/5 ticks se interpreta aquí como límite de ida+vuelta y tiempo total desde salida. Alternativa por tramo permitiría 2000 m de ida y otro presupuesto separado de regreso; con 1500+900, límite total no cubre 2400 y límite por tramo sí. Decidir qué se promete/reserva, cómo tratar espera y regreso de emergencia, y qué pasa al alcanzar el límite; nunca borrar población ni impedir automáticamente cualquier evacuación por desbordar una estimación. No se modela consumo ni rescate.
3. Borrador de observación: #105 puede recibir el valor capturado en cola interna en t3 y confirmar/publicar al entregarse t5; o el transporte de información custodia el borrador hasta t5 y #105 lo ingiere entonces. Ambas alternativas deben mantener exactamente el tick observado t3 y no publicar antes de recepción. Si se pierde el canal y el borrador no llega, no aparece F1 por la mera existencia del evento. Acordar dueño y persistencia de payload con #105/#106/#108/#37.
4. Objetivo aproximado/rumbo: el banco sólo ejercita approx-area; formato de rumbo, resolución espacial, incertidumbre, geometría recortada, procedencia y equivalencia de observaciones siguen con #11/#105/#106. No inferir permiso territorial por falta de datos, ni congelar política de vacío o conflicto de derechos de #116.
5. Conservar propuestas de #116/#119/#120/#118/#123 y los límites de #105–107. No establecer semividas, probabilidades, precio, investigación, rutas, gestión de grupos o autorización de construir en esta casilla.

## Evidencia reproducible de preparación

Node v22.16.0 y Git 2.47.3. Comando `git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main` terminó 128 (Could not resolve host: github.com). Se escribieron y probaron localmente los dos archivos nuevos en una copia aislada; no checkout completo. `git hash-object` de ambos cotejado mediante fetch de GitHub del commit de pruebas 23fb768bccffd2e73412b6f572e807aaa04cfc3c:

| Archivo | Blob |
| --- | --- |
| exploration-117a.json | 42bbc4b666689b35a82a2d6bc62088649f749633 |
| exploration-117a.test.mjs | 478f42371a2cd42d6e4beacd3037c2a116063524 |

Desde raíz de la copia aislada:
```sh
node --test docs/lab/fixtures/exploration-117a.test.mjs
```
Observado 32/32, salida 0, sin fallos, skips, TODO ni cancelaciones: 7 tests de datos/contrato (metadatos, plan, admisión, propiedad, tiempos, censo, observación), 5 de publicación, 1 encuentro, 3 cancelación/retorno, 7 fronteras, 8 negativas y 1 estado pendiente. No se avanzó un motor ni se observó primer tick divergente real.

Control negativo real en copia desechable:
```sh
tmp=$(mktemp -d)
cp docs/lab/fixtures/exploration-117a.json docs/lab/fixtures/exploration-117a.test.mjs "$tmp/"
sed -i 's/tick:r.receivedTick,phase:r.publicationPhase/tick:r.observedTick,phase:r.publicationPhase/' "$tmp/exploration-117a.test.mjs"
node --test "$tmp/exploration-117a.test.mjs"
status=$?
rm -rf "$tmp"
test "$status" -eq 1
```
Esperado detectar publicación prematura al comparar con tick observado en vez del recibido. Observado 29/32, 3 fallos esperados (t3/p8, t4/p8 y t5/p7), salida 1, primero `publication witness: t3/p8`: datos del oráculo [], criterio mutado exige [observed-F1]. El hash del test original permanece 478f42371a2cd42d6e4beacd3037c2a116063524. Se mutó el testigo de la frontera temporal, no el motor.

## Integración y regresiones pendientes

No se ejecutaron movimiento, autoridad, recursos, comandos, idempotencia, proyección real, CW-LAB-01/02/03, contacto fundacional, guardado/replay, regresión global ni móvil: puertas/dependencias pendientes, checkout bloqueado por DNS y Node 24.24.0 fijado no disponible. Las pruebas anteriores de #116/#119 no se volvieron a ejecutar en esta entrega independiente. Repetir `node prototype/g1-validation/verify.mjs --headless-only` y perfil completo según #31/README con toolchain autorizada sobre SHA revisado. #114 no contiene motor CW que pueda darse por probado. El CI de preview a main activa unit/browser estándar Linux; Pages excluido para PR, validate-engine manual no se solicita. No afirmar que esa CI ejecuta la nueva fixture o valida producto. No se cambian workflows.

Al aprobar: adaptar entradas a #35/#38 y movimiento de #11/#16; usar #105/#106 para captura/recepción, no sus propios calculadores de vigencia. Ejecutar realmente 117b/c/d, comparar por tick/fase ambos actores y mundos, ocultar IDs/rutas/errores privilegiados, comprobar que el control mutado de usar WorldState o publicar antes de recepción falla. Conciliar población/stock y disposición real al cancelar, no reintroducir bienes consumidos; comparar mundo, colas, referencias de borradores/recibos, eventos, reloj y RNG en guardado/replay t2/t4/t5. Guardado inválido conserva sesión. No convertir JSON round-trip ni una tabla de oráculos en aprobación de motor. Handoff a #118/#123 de MissionRef/EncounterEvent y #105 de referencia/observación. Preservar todas las dependencias, sin avanzar 117b–d, sin fusionar, cerrar ni marcar casillas, sin cambios a main ni publicación.
