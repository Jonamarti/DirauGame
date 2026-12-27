# 118c · Llegada y construcción (preparación P0)

Refs #118 (sólo 118c), #115, #1, #30, #31, #56 y AGENTS.md. Base main 721cfcf335328fa09d2a70c882accefa08475f96 (#191 squash); CI de main 52130764716 success. G0 activa y #33/#35/#46/#11/#12/#16/#116–120 pendientes. Declaración previa en #118 comentario 8123993060. Consultadas PR abiertas, rutas nuevas #185–194 sin solape con los tres archivos nuevos. No editar 118a/b ni ramas ajenas, CI, motor o 118d/e. PR independiente a main puede activar unit/Chromium Linux estándar; Pages excluido; validate-engine manual no solicitado.

## Fronteras y referencias

Reutilizar FoundationProject y tabla de estados 118a v3, y testigo de llegada 118b v1. #46 conserva censo/ubicación y asignaciones de trabajo, #119 inventario/lotes/reservas y recibos de consumo, #120 agenda/custodia y hechos físicos, #116 registro de Settlement, espacio/derechos; #118 conserva progreso y estado. #117 posee encuentro; #105–107 conocimiento y publicación, #123 negociación opcional. No importar ramas pendientes ni escribir otro ledger. Reutilizar documentación poblacion.md / POPULATION.md, MARKET.md / MEDIEVAL.md y contrato común #33/#35/#56 como evidencia/candidatos, no implementar sus mecanismos aquí. Consultados:
- #126 @889427bd71707a30eb98d4393203d7cd91aeed03, #136/#137: acceso material por CommunityId/celda/finalidad/fecha y registro único de Settlement. Llegada física no equivale a derecho a construir. Una concesión de paso no da foundation.
- #174 @1bcbec554642a8adbee474dc4946faec14c17d09 y #175: encuentro interno t3/p2, informe t5, admisión conocida igual; detener actos irreversibles mientras falte autorización, sin filtrar causas. W1 con allowed explícito y W2 needs-resolution son alternativas, no dos localidades de una partida.
- #139/#141/#154 @eb4aa41f4d3bd504a98db9c39e9a0b6145143321 y #155: lotes, titularidad, unidad, stock utilizable, reservas ajenas, trabajo autorizado por intervalo, recetas versionadas. #119 ya contempla inventario provisional ligado a ubicación y operador, ID definitivo por #116. No inferir correspondencia wood/madera ni imponer loadG de herramienta/persona; 118b usa un perfil sintético distinto.
- #140/#179/#183/#184/#188 y #194 @dc072523bf3ab9d8b9341a9af56596f0ab290375: correcciones A1–A6 (289/289 informadas por su agente), en borrador. Vincular recibo con ejecución de tramo, perfil, destino, líneas/lote y fecha calculada desde salida real, no ETA autodeclarada; cuota consumida no se recupera. No duplicar recepción física; vencidos no utilizable, disposición física pendiente. La proyección de 118c sólo usa estos campos reducidos; no reproduce agenda, firma ni API general de recibos.
- #162/#163/#164: contratos militares candidatos de reloj/posición/efectivos. No renumerar fases #115 para resolver diferencias; no adoptar sus reglas antes de G0.

Coordinación publicada #46 (8123991237), #116 (8123991717), #117 (8123992513), #119 (8123993707) y #120 (8123994333); confirmaciones específicas pendientes. No se modifican archivos de sus propietarios.

## Protocolo candidato y oráculos

1. Llegada t3/p2 del perfil exacto sin pérdida de 118b: acreditar hecho físico #120 por shipment/legExecution/profile/destino/tick/líneas/lotes, y hecho censal separado #46 por proyecto/expedición/destino/cohortes/fecha. No convertir la llegada prevista en stock. En el testigo la fecha efectiva coincide exactamente con depart+duration; retrasos reales requieren ejecución actualizada y evidencia, no se prohíben en producto. Las líneas son netas e iguales al manifiesto sólo por no existir consumo/pérdida en este caso. #119 recibe una vez, #46 ubica las 48 personas incluso sin autorización de obra ni Settlement activo. Global del grupo 800 (752 origen, 48 destino). No se crea población ni derechos. Las referencias de ubicación provisional, catálogo/titular/fecha de caducidad y recibo físico completo serán las de sus dueños. El banco sólo compara proyecciones de recibo y ejecución; no resuelve cadena de autenticación ni deduplicación global por hecho/lineRef.
2. En encuentro/espera conservar presencia y carga, consumir EncounterRef de #117, pedir publicación #105 y consulta material #116. Admisión pública equivalente para ambos mundos. W2 incluye 80 residentes locales distintos de los 800 del grupo (880 en ese perímetro alternativo), no se asignan al proyecto; no hay creación de Settlement. Antes de recibir t5 no publicar contacto ni causa oculta. Consentimiento/aprobación de acuerdo o información de ausencia no sustituyen territorialAccess material. El testigo de W1 suministra allowed explícito; no deriva permiso de 0 habitantes. Esperar/informar/negociar/retornar son alternativas sujetas a guardas, no se ejecuta negociación/retorno en esta casilla.
3. Revalidar foundation, actor, celda y tiempo en begin/work/finish, además de autoridad, espacio, llegada, trabajo y materiales según tabla 118a. El testigo usa intervalo entero [3,6) de ticks, inicio incluido y fin excluido, resultado del dueño evaluado en el tick de actuación. Si denegado, needs-resolution, inválido, fecha vencida, finalidad/celda/actor incorrecto o consulta vieja, no construir. No computar política territorial ni exponer causas internas. El reloj civil definitivo y orden intra-tick de revocación/llegada/obra se resuelven con #34/#35/#56/#162.
4. Receta civil de ensayo versionada: dos pasos indivisibles, por paso 30 kg wood + 2 tool pieces, 1 unidad sintética de trabajo ya asignada por intervalo; no se equipara a una persona ni hora histórica. Alimentos no se consumen en este corte; la viabilidad sostenida es 118d/#122. Stock entero seguro y usable excluye reservas ajenas y cantidades inutilizables; en las variantes ambas categorías son disjuntas, no decidir doble protección/expiración para producto. Sin todos los insumos/trabajo/espacio/permiso no aplicar un débito parcial. La prueba aritmética no asigna lotes ni trabajo. Avance = floor(10000*pasosCompletados/2) bps; sólo 0,1,2 pasos válidos, sin redondear consumo desde porcentaje. En este perfil un máximo de un paso por tick, primero t4, nunca t3 por llegada. Progreso no avanza por tiempo sin acción acreditada. Guardas de otras recetas/modalidades pendientes.
5. t4 queda 50% y 100/30/2 en stock; t5 éxito 100%, 100/0/0 y consumo acumulado 0/60/4. Preparar registro por #116 con proyecto/actor/celda/kind/SettlementId/recibo; sólo confirmación atómica de alta y operational. Fin de obra y alta se representan como testigos separados en la misma fase t5/p6; se puede terminar obra y quedar sin registrar por guarda fallida. No crear un segundo Settlement por reintento de comando/registro. #116 conserva identidad aunque cambie tipo; campamento/puesto/asentamiento son recetas parametrizadas, sólo civil tiene costes en este banco; no se crean seis motores.
6. Rama de carencia: tras t4 hay 2 herramientas disponibles no prometidas a obra; otro uso autorizado t5/p3 consume ambas en #119 (testigo externo, no política de prioridad). El intento de paso t5/p6 falla, stock 100/30/0 y progreso 50%; suspensión es evento posterior distinto al rechazo. Si la reserva de obra protegiese las herramientas, la operación externa sería inadmisible y la alternativa normal seguiría viable. En el caso de carencia se conserva otro consumo 2 piezas en el balance; otro envío con 2 piezas desde fuera del perímetro parte t5, recepción acreditada t6/p2. No es reposición mágica ni plan recurrente 118d. Reenvío del recibo no añade stock. Reanudar y aplicar paso en t6/p6, registrar sólo cuando autorizado; total piezas 4 iniciales +2 entradas =4 obra +2 otro uso. No se restan 30 kg de madera al fallar, ni se reinicia obra.
7. Revocación parcial: en t5 no obra, permanece 50% y 30 kg/2 piezas; tras concesión nueva desde t6 termina. Revocación al completar: 100% de pasos pero sin registro, suspendido; al recuperar permiso finish desde suspended (candidato B de 118a v3) no exige material ni trabajo de otro paso. Alternativa A de reanudación especial sigue pendiente. No consolidar prioridad de fase, autoridad de suspensión ni atomicidad real; si permiso se revoca antes de último paso, no se consume.

## Alcance de las pruebas y decisiones no aprobadas

JSON v1 seed 118: 17 variantes de llegada, 15 de permiso, 21 de guardas de obra, 7 de registro, 16 snapshots, 5 trazas (39 filas), un test de identidad/padre, uno de recibo de reposición y dos de contacto/capital. Cada snapshot es [estado, pasos completados, stock por bien, consumido por obra, otro consumo tool, entrada externa tool, IDs registrados, último tick de obra]. El comparador valida datos suministrados contra tabla y balances, no ejecuta el dominio. En trazas el booleano final significa efecto material nuevo aplicado (false incluye reenvíos sin segundo efecto, no significa que el recibo original sea rechazado). Se compara firma simbólica local y rechazo sin cambio de proyección; no CommandEnvelope completo ni RNG real. Censo se consume por referencia desde 118b, no se replica en cada snapshot de obra; no se prueba persistencia de población, RNG o permisos en un motor. Contacto es comparación de vistas de datos, no prueba de no interferencia de producto. Stock inicial 100/60/4 es de prueba; sin pérdidas, sin consumo alimentario ni envejecimiento dentro de este corte. Recepción de unidades netas inutilizables, custodia, caducidad y perfil modal requieren #119/#120.

Alternativas pendientes: a) espacio/lugar provisional por CellId/operador o lugar autorizado por #116; b) permiso foundation suficiente para fase inicial frente a permiso específico adicional por kind; c) obra t3/p6 o t4 según scheduler/receta; d) reserva protegida por paso vs reserva total, sin dobles promesas; e) consumibles frente a capital: para 4 herramientas el testigo consumible da 4 consumidas, 0 instaladas; el alternativo capital da 0 consumidas, 4 instaladas, 0 libres; no universalizar tratamiento histórico, desgaste, recuperación o propiedad; f) registro junto a último paso vs registro posterior cuando ya completo, ambos sin doble débito. No decidir política de vacío/conflictos, asignación de autoridad de otra comunidad, deterioro, capacidad militar, dieta o integración posterior. El registro único no implica anexión, soberanía o ciudadanía nueva. No iniciar 118d/e.

## Evidencia reproducida y límites

Node v22.16.0 / Git 2.47.3. Copia aislada /tmp/dirau118c, cuatro blobs padre cotejados con hashes conocidos del main 721cfcf. Se ejecutó git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main (exit 128 DNS), por lo que no hay checkout integral local ni Node 24.24.0 fijado. Comandos desde raíz de copia:

    node --test docs/lab/fixtures/foundation-118c.test.mjs
    node --test docs/lab/fixtures/foundation-118a.test.mjs docs/lab/fixtures/foundation-118b.test.mjs docs/lab/fixtures/foundation-118c.test.mjs
    git hash-object docs/lab/fixtures/foundation-118*

Observado 85/85 nuevas y 203/203 conjuntas (64+54+85), exit 0 sin skips/TODO/cancelaciones; primer fallo ninguno. Blobs padre JSON/test a: ca1c923d2d66941d47e0f3c01ace6bc006b689ae / 8cb52876c0fc54812146c96d6301bf4a3e8e386c; b: f9011e595f001628032d62b8667f09ccd7daff42 / 49eb9b8cae1eed455ee5d736c71cb9fd8f03d7d5. Nuevos JSON 44d3f80a33736f7f47bccc0ff1b417c832d61c71 y test 2d2ffabb352b60a3dfaa34bf5f8c7fd636ea17da. El primer cotejo del JSON remoto mostró diferencia de 6 bytes de whitespace (dos filas en una línea); se igualó la copia local al blob publicado y se repitieron regresión y mutaciones. Ambos blobs finales coinciden.

Controles negativos ejecutados en diez directorios temporales independientes: copiar los seis archivos de fixtures/test, cambiar sólo lo indicado, ejecutar node --test foundation-118c.test.mjs (ruta de la copia), verificar exit 1 y eliminar copia. Originales intactos y hashes confirmados tras ejecución.

| Mutación | Pasan/85 | Primer fallo |
| --- | ---: | --- |
| receipts.arrival.legExecution = alien-leg | 83 | parent seed/manifest/arrival (t3/p2) |
| peopleReceipt.cohorts = [["C-civil",40]] | 83 | parent seed/manifest/arrival (t3/p2) |
| permitOk tick < until pasa a <= | 84 | permit exclusive-end t6 |
| snapshots.short[2][1] = 0 | 83 | snapshot short t5 (madera desaparece sin paso) |
| previousWorkTick >= tick pasa a > | 83 | work second-step-same-tick |
| receipts.replacement.tick = 5 | 83 | replacement receipt, t5 antes de t6 |
| snapshots.operational[6] añade settlement-B | 82 | snapshot operational |
| contactWorlds[1].publicT3 añade contact-report | 84 | contact is not authority, t3 antes de t5 |
| tracePermitOverrides.work-revoked.result = allowed | 84 | trace revocationPartial t5/p6 |
| en test, exigir registration también al acabar desde suspended (añadir x[0]==='suspended' a la condición de register-fails) | 84 | trace revocationComplete t6/p6 |

Todos exit 1. Son primeras divergencias de oráculos, no de motor. CI estándar a main no ejecuta estas fixtures; #31 global local (empaquetador, Chromium y verificador G0), motor, replay/SaveEnvelope, concurrencia, seguridad de producto, integración de propietarios y Android físico no ejecutados en esta copia. No se ha certificado viabilidad alimentaria a largo plazo. Revisar CI de head y dependencias antes de recomendar fusión documental. No marcar casilla aprobada, no fusionar, cerrar ni avanzar a 118d sin autorización.

## Revisión 2 · contraejemplos de recibo e historial de obra

Declaración previa en #118 comentario 8124433327. Head de partida a1ab97963344b9578907ea6ad8489f6726a1ea8d, CI 52132029993 verde. Main observada a97e3a88ac8eeaa89ae4b6f00d133af7af80d599 (#197 logística consolidada, no aprobación); seis blobs de documentos/fixtures 118a/b iguales entre main y head, sin solapes. La rama sigue independiente, sin rebase ni prueba del árbol integrado completo. No modificar logística ni adoptar D1–D3, catálogo o reloj pendientes.

Reproducción inicial con seis hashes exactos: 203/203, salida 0. En dos copias desechables independientes se añadió respectivamente:
- receiptOk con legExecution vacío en ejecución y recibo: esperado false, observado true.
- workFailures con completed=1 y previousWorkTick=null: esperado ['work'], observado [].

Cada contraejemplo falló (85/86, exit 1), sin tocar originales. La coincidencia entre dos datos inválidos no acredita transporte. El perfil de dos pasos exige que el progreso positivo tenga un tick de obra anterior válido; cero pasos no puede declarar un último paso. No es validación global de IDs ni prueba de persistencia del motor.

Cambio mínimo sólo en test: exigir referencias no vacías de tipo string en ambos lados del recibo, manifiesto no vacío y líneas de cuatro campos en este esquema reducido; validar coherencia de historial. Añadidos 6 casos de recibo malformado y 5 de trabajo/historial (2 positivos, 3 negativos). JSON v1 intacto. Node v22.16.0 / Git 2.47.3, copia /tmp/dirau118c-revision2:
 
    node --test docs/lab/fixtures/foundation-118*.test.mjs
    git hash-object docs/lab/fixtures/foundation-118*

Resultado 214/214 (64+54+96), exit 0, sin skips/TODO/cancelaciones. Test 118c blob 3470443bc38b083a0efcc5f1d8b30e0cdf11ad6a; cinco blobs restantes idénticos a los de la sección anterior. Test publicado en commit 980ee8b6745f77ddbd7656b8cc32cd679c4db019, blob cotejado.

Repetidos los diez controles de la primera revisión en copias independientes: pasan 94,94,95,94,94,94,93,95,95,95 de 96 respectivamente, todos exit 1 y mismo primer fallo por nombre. Cuatro nuevos, mismo comando node --test foundation-118c.test.mjs en cada copia temporal, eliminar copia después:

| Mutación exclusiva del test | Pasan/96 | Primer fallo |
| --- | ---: | --- |
| validId(x[k])&&validId(e[k])&&x[k]===e[k] → x[k]===e[k] | 93 | audit receipt empty-leg |
| Array.isArray(x.lines)&&x.lines.length>0&&eq(x.lines,e.lines) → eq(x.lines,e.lines) | 94 | audit receipt empty-manifest |
| Array.isArray(l)&&l.length===4&&validId(l[0]) → validId(l[0]) | 95 | audit receipt extra-line-field |
| quitar !historyOk de la guarda work (sustituir ||!historyOk|| por ||) | 93 | audit work missing-previous-tick |

Los 14 controles salen 1. Hashes originales confirmados después. Son pruebas de oráculos, no de autenticidad de recibo, IDs existentes en motor, seguridad, concurrencia, persistencia, RNG, ni integración. CI previa no cubre este nuevo head ni ejecuta fixtures; revisar nueva CI automática sin lanzar workflows manuales. #31 global sigue bloqueada por DNS y Node fijado ausente. No marcar aceptación, fusionar ni avanzar 118d.
