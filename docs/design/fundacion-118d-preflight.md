# 118d · Suministro y fracaso (preparación P0)

Refs #118 (exclusivamente 118d), #115, #1, #30, #31, #56 y AGENTS.md. Base main 8d9c14864c198f487530c7d1bacdf5bf442f2cab (#196 incorporada con autorización). G0 activa. #33/#35/#46/#11/#12/#16/#116–122 pendientes de integración y aprobación. Declaración de las tres rutas propias en #118 comentario 8127230932. Revisión de PR abiertas y rutas recientes #185–201: no solape. No editar 118a–c, otras ramas, motor o workflows; no 118e. Main avanzó durante preparación a 14d93860c9e0e481e6f130449f32cb10a8f6ae48 (#198 DIPLO, 16 rutas ajenas); CI de #196 head 52134262931 success, CI push 52151158299 cancelada, nueva main CI 52151233383 success. No rebase ni prueba del árbol integrado completo. PR a main puede iniciar unit/Chromium Linux estándar, sin Pages; validate-engine manual no solicitado.

## Contratos reutilizados y límites de propiedad

- Reutilizar FoundationProject y tabla de estados 118a v3, referencias de cohortes/expedición de 118b y de sitio provisional/progreso/consumibles de 118c; fixture/test leen los tres JSON padre. #118 mantiene referencias de plan inicial/recurrente, objetivo, prioridad y estado del proyecto, nunca otro censo, agenda, ledger ni motor de necesidades.
- #119 #139/#141/#154/#155: stock físico/utilizable, lotes/unidades/versiones, reservas ajenas, recibos de consumo/baja, vida útil y disposición de capital. #46 posee población, ubicación y asignaciones exclusivas. #116 posee registro Settlement y derechos; #117/#105–107 conocimiento/contacto. #33/#35/#56 comandos y eventos causales, #34/#37 reloj/guardado. No copiar las implementaciones experimentales MARKET/MEDIEVAL ni sus escalas.
- #120 #197 integrada documentalmente a a97e3a88ac8eeaa89ae4b6f00d133af7af80d599; usar logistica-120-consolidated.md y correcciones A1–A6 (#194), no importar ramas antiguas. #120 posee SupplyOrderRef, agenda, embarques, cupos y custodia, no el stock recibido. El cupo histórico no se reembolsa por llegada/merma. D1–D3 siguen propuestas: caducidad excluyente de utilidad, tiempo de frontera y perfil modal independiente del catálogo.
- #121 #199 integrada documentalmente a 27898645f60c98ed63b23a27d264c80772bfb7b0; usar comercio-121-consolidated.md y correcciones C1–C9 (#195). #121 sólo se necesita si suministro contratado externo; obligaciones y caja por #121/#41, recibo físico por #120/#119. TC1–TC6 siguen candidatos. Pagar, reservar, despachar y estimar no equivalen a recibir.
- #122 dueño de necesidades/cobertura, riesgo, bienestar y consecuencias de crisis. #118 entrega referencias y situación material por necesidad/periodo, no decide hambre, migración, muerte o abandono automático ni ejecuta el escenario de 24 meses. Proyecciones públicas y pronóstico usan conocimiento autorizado #105, no verdad oculta. #162/#163/#164/#165/#167 candidatos de reloj/posición/asignaciones/marcha/órdenes; no renumerar fases ni fijar equivalencias de cadencia.
- Coordinación publicada #46 (8127230272), #119 (8127231481), #120 (8127231977), #121 (8127232536), #122 (8127233186). No constan confirmaciones específicas de este corte ni se modifican archivos ajenos.

## Protocolo candidato

Plan de apoyo: referencia persistente a proyecto (después, a Settlement registrado por #116), actor/mandato, origen y destino físicos, operadores autorizados, necesidades con unidad y periodo, horizonte/fecha del pronóstico, prioridad versionada, referencias de aprovisionamiento inicial y recurrente de #120 y contrato externo opcional #121. Las cantidades planeadas son intención, no existencia. El perfil sintético usa ambos refs y origen/destino distintos; no exigir esa estructura para todo proyecto. Las fuentes pueden ser propias o externas; ningún proveedor infinito ni pedido que reponga solo. No prometer doble reserva ni tomar dinero o mercancía de otro actor.

Riesgo alto, bajo o desconocido no sustituye una guarda material. Con plan válido y materialReady=true el testigo admite preparación en los tres casos; false rechaza. Esto no es un comando público ni autorización territorial o fundacional: aplicar #35 y #116/#118a/b/c al ejecutar, con referencias conocidas para admisión y revalidación material independiente. No revelar causas internas ni garantizar éxito futuro. No exigir producción alimentaria local: la sostenibilidad es acceso continuo, no autosuficiencia.

Suministro por periodo: apertura útil acreditada por #119 + producción realmente registrada + recepciones netas útiles de #120/#119; descontar consumo confirmado por #119, no descontarlo otra vez en #118/#122. ETA, compromiso, reserva ajena, tránsito, pago o recepción segregada no aumentan el stock útil. Para una línea terminal de este perfil, envío = neto + pérdida explícita; conservar lote, unidad, catálogo, titular, fecha y ejecución. El recibo debe concordar con la ejecución independiente y destino/orden, no con su propia ETA; fecha efectiva = salida real + duración en el caso sin demora. Una llegada tardía legítima requiere evidencia de ejecución actualizada, no se prohíbe en producto. El testigo de recepción utilizable exige fecha menor que expires, sin decidir baja física previa vs segregación y disposición posterior (D1/TC2). No rejuvenecer ni descontar merma dos veces. Alias de recibo de mismo hecho físico sólo cuenta una vez; mismo ID para hechos distintos o mismo hecho con neto/periodo distinto no se admite. Recepciones fraccionadas reales requieren identidad por ejecución/línea/hecho no solapado, todavía pendiente. Las cintas de periodos contienen hechos netos ya aceptados por propietarios; no son ejecuciones de validación de cada envío ni prueban dedupe global o firma.

Perfil de sostenimiento independiente: seed 118, GoodId ration-test/unit ration/catalog 118d-test-v1, 20 raciones iniciales, necesidad 10 por periodo, 0 producción local. Enteros seguros, sin fracciones; sumas intermedias BigInt; no convertir ración a kg grain de 118b/c ni a calorías/dieta/población. Los periodos son ordinales de ensayo, no semanas ni meses históricos. Recibos en fase 2 del periodo antes de la necesidad de ese mismo periodo; no retrotraer recibo de un nuevo periodo al anterior. La cadencia real y precedencia de cierres son D2/TC6/#162 pendientes. En este corte se suministra necesidad constante y acceso físico completo al stock útil; la suficiencia de dieta, asequibilidad y asignación del consumo pertenecen a #119/#122.

| Variante | Cierre 1 | Cierre 2 | Cierre 3 | Déficit 1/2/3 |
| --- | ---: | ---: | ---: | --- |
| 10 netas recibidas cada periodo | 20 | 20 | 20 | 0/0/0 |
| ruta bloqueada, sin recepciones | 10 | 0 | 0 | 0/0/10 |
| reapertura con 10 recibidas en periodo 3 | 10 | 0 | 0 | 0/0/0 |
| 5 recibidas en 1 (duplicadas/alias) y 5 en 3 | 15 | 5 | 0 | 0/0/0 |

En todos se anuncia ETA/expectativa 10 por periodo; no se acredita stock por ella. Aun si hay cero stock al final de 2, recibir 10 antes del consumo de 3 cubre 3, no retroactivamente 2. Cobertura de handoff: 20 útiles/10 necesidad -> 2 periodos de autonomía; 20 físicos con 15 reservados ajenos o inutilizables -> 5 útiles, consumo máximo 5 y déficit 5, autonomía 0 periodos completos; necesidad 0 -> no aplica (null). En el perfil held y unusable son subconjuntos disjuntos, no imponer doble descuento de categorías solapadas en producto. Es aritmética de testigos, no cálculo de #122 en #118.

## Evacuación y fracaso

Testigo independiente de la serie de raciones: antes de registro de Settlement, proyecto suspendido con 48 personas (40 civiles/8 escoltas), origen 752, censo global vivo 800. Se toma la mitad de obra 118c: 30 kg madera y 2 herramientas consumidas. Apertura de alimentos de este perfil 20 raciones, 10 consumidas. Quedan recuperables 10 raciones, 30 kg madera y 2 herramientas. No hay devolución de consumidos. Los arrays por bien son unidades distintas, nunca sumar kg/piezas/raciones.

Retorno sólo por arista de 118a con autoridad, cupo, paso y disposición recuperable. En t8/p5 intento sin paso conserva ubicación y stock, no teletransporta ni devuelve cuota. Alternativa autorizada parte físicamente t8/p5: origen752, sitio0, tránsito48 y carga recuperable en custodia. t9 sigue en tránsito; llegada t10/p2 requiere recibos independientes de #120 y #46 concordantes en expedición/tramo/perfil/destino/fecha, carga y cohortes disjuntas; #119 recibe neto acreditado. Origen800, sitio/tránsito0, bienes 10/30/2 retornados, no refund de consumidos. Sin pérdidas ni consumo en este retorno aislado; en producto conservar consumos reales y bajas explícitas. La variante sin permiso no establece política de giro o reruta.

Fracaso antes de registro: se exige lossAccounted y disposición explícita de supervivientes/bienes; testigos fase 7 sin fijar scheduler. Sin pérdidas, failed conserva 48 en sitio y stock 10/30/2, no muerte, traslado ni destrucción automáticos. Con hecho loss-A explícito de 2 bajas y 3 raciones perdidas, quedan 46 en sitio, 752 origen, 798 vivos y 2 bajas registradas; stock 7/30/2, pérdida 3 y consumo previo 10. No calibrar probabilidad ni vincular bajas automáticamente a déficit. La disposición mantiene supervivientes y bienes con propietario/ubicación acreditada, no desaparecen al cerrar proyecto. Rechazo de guardas no muta proyecciones. Después de operational el proyecto es terminal (118a); abandono/evacuación de Settlement operativo requiere otro ciclo de #116/#46/#122 y logística, nunca reabrir el proyecto sin contrato aprobado.

Capital alternativo: 4 herramientas, 0 consumidas, 2 instaladas y 2 libres. Si se autoriza recuperar 1 instalada, retornan 3 y permanece 1 instalada; si no se autoriza ninguna, sólo 2 libres, 2 instaladas. No convertir capital en consumible ni recuperarlo íntegro por cancelar. #119/#116 deben definir titular, desmontaje, desgaste, disposición y permisos. No fijar receta histórica ni modo de transporte.

## Decisiones pendientes

1. #119/#122: unidad de necesidad/cesta y consumo real, no equivalencia ración/kg; suficiencia alimentaria, reserva protegida y asignación entre necesidades. Ejemplo 20 físicos, 15 protegidos, 10 demandados: 5 satisfechos si protección se mantiene, hasta 10 si se libera por mandato explícito; no decidir esa prioridad.
2. #120/#119/#121: orden de expiración/recepción/consumo y cierre, D1–D3 y TC1–TC6; disposición física de caducados y titularidad, recepción parcial e identidad de hecho estable. Una recepción al comienzo del periodo 3 puede atender 3, no el periodo 2 ya devengado.
3. #122/#105: pronóstico y confianza bajo conocimiento autorizado; qué riesgo advertir y cuándo recomendar apoyo, no veto omnisciente. Déficit físico no implica déficit de renta, muerte, migración, independencia o fracaso instantáneo.
4. #118/#116/#46/#120: fracaso con residentes remanentes y custodias explícitas frente a evacuación posterior autorizada; no teletransporte. Capital permanece instalado salvo autorización de recuperación. Pérdidas y efectos de crisis son de sus dominios propietarios, no tablas nuevas de #118.
5. Prioridad de órdenes, frecuencia y horizonte, rutas y proveedores alternativos, cuotas históricas y costes de comercio/movimiento no decididos. No duplicar planificador ni importaciones de #120/#121; no abrir 118e, replay ni LAB TRIBU desde esta entrega.

## Evidencia local y reproducibilidad

Node v22.16.0 y Git 2.47.3. Copia aislada /tmp/dirau118d, seis archivos padre reconstruidos literalmente a partir de blobs de GitHub, hash-object coincide con main base. git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main exit 128 (DNS Could not resolve host); Node 24.24.0 fijado ausente, no checkout integral. Comando ejecutado desde docs/lab/fixtures:

    node --test foundation-118*.test.mjs
    git hash-object foundation-118*

Observado 288/288, exit 0, sin skips/TODO/cancelaciones (64 a, 54 b, 96 c, 74 d). Primera divergencia en original: ninguna. 74 nuevas: 15 plan, 25 recepción, 4 series, 6 handoff, 10 retorno, 5 snapshots, 3 trazas y 6 comprobaciones adicionales. Blobs a JSON/test ca1c923d2d66941d47e0f3c01ace6bc006b689ae / 8cb52876c0fc54812146c96d6301bf4a3e8e386c; b f9011e595f001628032d62b8667f09ccd7daff42 / 49eb9b8cae1eed455ee5d736c71cb9fd8f03d7d5; c 44d3f80a33736f7f47bccc0ff1b417c832d61c71 / 3470443bc38b083a0efcc5f1d8b30e0cdf11ad6a; d e252cd364ec3871161f5bfeea6b68b7c74e2e140 / f1ae1a85087d7141cc5059ff73afcfb0bd2cb7dd. Ambos blobs nuevos publicados y cotejados con las copias probadas.

Controles negativos: en 14 copias temporales independientes de los ocho archivos, modificar sólo el dato o expresión indicado, ejecutar node --test foundation-118d.test.mjs, comprobar exit 1 y eliminar copia. Originales intactos, hashes confirmados tras ejecución. Reproducción de cada mutación:

| Mutación | Pasan/74 | Primer fallo contractual |
| --- | ---: | --- |
| planOk: añadir x.forecast !== 'high-risk' a materialReady | 72 | plan high-risk |
| serie: comparar received con BigInt(eta) en lugar de net.get(period) | 71 | supply series blocked |
| netByPeriod: quitar continue de fact ya visto | 73 | supply series partial-and-duplicate |
| quitar comprobación receipts.has(receipt)/fact | 73 | conflicting data for the same physical fact cannot be credited |
| receiptOk: x.period < x.expires pasa a <= | 73 | receipt expiry-exclusive |
| quitar 'line' de identity | 73 | receipt wrong-line |
| receiptOk: igualdad period=depart+duration pasa a <= | 73 | receipt early |
| handoff: available=stock en vez de stock-held-unusable | 72 | handoff reserved |
| snapshot returning copia campos físicos de returned, conserva state | 73 | evacuation trace return |
| returnEvidence.peopleReceipt.cohorts = [["C-civil",40],["C-civil",8]] | 72 | return receipt exact |
| snapshot failed site=46/deaths=2 sin hecho de pérdida | 73 | evacuation trace failure |
| capital returnTools=4, remainingInstalled=0, mantiene salvageAuthorized=1 | 73 | recoverable material excludes consumed resources and unapproved installed capital |
| evacuation.lossFact.id vacío | 73 | evacuation trace loss |
| última fila de trace return fase 2 pasa a 5 | 73 | evacuation trace return |

Todos exit 1; primeros fallos son nombres de casos, no ticks de motor. Las pruebas comparan proyecciones/aritmética/tabla de estados, no prueban motor, atomicidad multi-dominio, RNG, persistencia, no interferencia, política de crisis, perfil de producto ni ejecución real de logística. No se ejecutó #31 global local, suites logística/comercio/diplomacia conjuntas, Android físico o 24 meses. CI estándar a main no ejecuta estas fixtures; comprobar head exacto antes de recomendar fusión documental. No marcar aceptación, fusionar, cerrar ni iniciar 118e sin autorización.
