# 120c · Tránsito, llegada y mermas — preparación aislada

Refs #120 (120c exclusivamente), #115, #1, #56, #30, #31, AGENTS.md. Base inmediata #179 24292266c0585c40ce1ee7cf6a66cfd8b4ec799b, base original b56a1930d3928a318f724306ed3e27e60bfc4a6b. Main observada 568fcc0fa585a98b06f7041cf9f6018583c2c589; comparación con base original sólo cambia ci/preview.mjs, ci/preview.test.mjs y prototype/maplab/check.mjs/index.html. Revisadas PR abiertas y rutas nuevas #175/#177/#179/#180 frente a revisión anterior; sin solape. Declaración previa de tres archivos nuevos en #120 (comentario 8123288889). G0 activa y dependencias sin aprobar. No se toca 120a/b, ramas ajenas, CI ni código de producto. PR apilada; CI-preview no se activa para la base elegida, validate-engine manual no se invoca. No publicar ni fusionar.

## Propiedad de estado y fronteras

- #120 posee Shipment, custodia, posición de ruta/tramo, agenda de exposición, pérdida en tránsito y recibo físico único. #119 posee stock, lote, titular, procedencia, versión y caducidad; sólo recibe neto acreditado por #120 y no resta de nuevo la pérdida. #121/#41 poseen obligaciones/caja; no otra copia de mercancía ni otro ledger.
- Leídas propuestas #139 (b28568e5c58f67d849a726a5afa40c439f123d0e), #155 (ab86841f32a709d278f00f17c70942743cb52a60) y #177 (728c86c01b83a29738228970545b9227d797f7c5). Handoff coordinado en #119 (8123292396), #116 (8123293251), #121 (8123294506), no aprobación final. Reutilizar invariantes de #12/#13/#101 y MARKET/MEDIEVAL, no sus entregas instantáneas. #118/#117 consumen referencias de custodia y recibo; no se ejecuta fundación ni consumo de misión aquí.
- #116 es dueño de derechos y acceso; #105 de proyección conocida. Revalidar materialmente mandato/actor/finalidad/celda/terminal/fecha al concluir y antes de siguiente tramo, recepción o retorno. Un permiso revocado no elimina ni duplica carga; conservar ubicación/custodia y compromisos legítimos. No divulgar causa, posición o ruta material no observada; publicar sólo vía #105. No definir política de vacío/conflictos.
- #34/#35/#37/#40 son propietarios de tiempo, órdenes, persistencia y trazas. No crear un segundo reloj, esquema de guardado ni máquina ejecutable de producto. Las pruebas son comparadores de snapshots y predicados de testigos, no un motor. No simulan pausa ni recarga.

## Estado y fechas candidatos

Estados de 120a/b: queued/reserved → departed/in_transit → arrived/partially_delivered, con alternativas blocked/waiting, rerouted, returning/returned, lost/cancelled. En este banco departed se representa por snapshot in_transit inmediatamente después de salida. partially_delivered significa resolución terminal con merma y toda carga neta recibida, no una entrega fraccionada con custodia restante; ésta requiere contrato explícito de múltiples recibos con #121. Cancelled antes de partida libera reservas sin retirar stock; después de salir no puede restaurar stock por mero cambio de estado. Lost es pérdida física total de la carga del envío y no exige recibo de 0 unidades. Un retorno sólo restaura lo efectivamente recibido en origen. Estados bloqueado, espera, redirigido o retorno autorizado suministrados como testigos conservan cantidades; no seleccionan itinerario ni reservan automáticamente otro viaje.

Perfil de fechas civiles: salida t1 2026-01-08 (fase 5 de #115), llegada t2 2026-01-15 (fase 2). Duración positiva de siete días en ab. Segundo tramo bc dos días más un día de transbordo: llegada final 2026-01-18, no entrega intermedia el día 15. ETA prevista no es recepción ni garantiza acceso; revalidar guardas al actuar. Procesar hechos vencidos por fecha civil efectiva, fase y orden ordinal estable de ID; conservar secuencia causal y no adelantar llegada a salida. La matriz de eventos aporta un comparador de orden, no ejecución del scheduler ni manejo completo de dependencias entre eventos. En fase 2 el orquestador prepara y confirma baja de custodia + receive #119 + liquidación #41/#121 si procede; fallo no produce recepción/cobro. Pérdida ya confirmada antes de un fallo posterior permanece registrada (consistente con #177). Fase 7 no repite cobro. Fecha civil inválida se rechaza; no contar semanas como meses. El banco supone un evento de coste por resolución recibida/retornada; coste efectivo, acreedor, momento de devengo y resolución de pérdida total siguen sujetos a contrato, no se crean cantidades monetarias.

Propuesta de identidad: ShipmentId, routeVersion, legRef/legExecutionId, lineRef (GoodId, catalogVersion, unidad, sourceLotId, propietario, fecha de origen, caducidad), fecha efectiva, causa, cantidad neta y recibo. Hecho de exposición y hecho físico de recepción deben tener identidad estable independiente del ID de comando comercial. Repetir el hecho de pérdida no vuelve a disminuir custodia; repetir recepción no crea otro lote/coste; mismo ID distinto payload es conflicto y nuevo ID de recibo sobre el mismo hecho físico no permite cobrar/entregar otra vez. El conjunto de IDs procesados y residuos debe preservarse según SaveEnvelope aprobado. No se prueba persistencia ni deduplicación material, sólo la postcondición y contraejemplos de guardas. Rechazo real no muta material/RNG; comparar con control al mismo tick y distinguir recibos de rechazo.

## Oráculos físicos

Seed 120, fixture v1, enlazada con los snapshots de salida/cancelación de 120b. Cantidades por Good en unidad mínima entera, no sumar kg con piezas; convertir ocupación de carga con catálogo/perfil candidato de 120a. Global por bien = origen + tránsito + destino + pérdida acumulada en este escenario sin producción ni consumo. La pérdida es una baja, no un almacén recuperable.

| Punto | Origen | Tránsito | Destino | Pérdida |
| --- | ---: | ---: | ---: | ---: |
| t1 salida | 50 | 50 | 0 | 0 |
| antes de ETA | 50 | 50 | 0 | 0 |
| t2 pérdida 10% | 50 | 45 | 0 | 5 |
| t2 recepción | 50 | 0 | 45 | 5 |
| segundo tramo antes de fecha efectiva (alternativa) | 50 | 45 | 0 | 5 |
| segundo tramo resuelto al 10% del neto (alternativa) | 50 | 0 | 41 | 9 |
| permiso revocado, espera o fallo de recepción después de merma | 50 | 45 | 0 | 5 |
| retorno neto sin merma adicional (alternativa) | 95 | 0 | 0 | 5 |
| pérdida total (alternativa) | 50 | 0 | 0 | 50 |

Merma por exposición incremental: n = q * tasaBp + residuoPrevio, pérdida = floor(n/10000), residuo = n mod 10000. q es cantidad expuesta actualmente, no suma histórica enviada; 0 <= tasaBp <= 10000, 0 <= residuo < 10000. Intermedios BigInt en el comparador, rango candidato de cantidades hasta MAX_SAFE_INTEGER; no persistir BigInt sin formato aprobado por #37. 50 a 1000 bp pierde 5. Segundo tramo independiente: 45 a 1000 bp pierde 4, queda 41; el residuo 5000 es fracción contable, no mercancía. No fijar todavía si se conserva entre tramos/causas o se cierra flujo. Ambas alternativas para exposiciones disjuntas 3,3,4 al 10%: suelo independiente pierde 0,0,0; con arrastre pierde 0,0,1 y residuos 3000,6000,0. Preferencia candidata por arrastre en flujo homogéneo para evitar sesgo por fragmentación, pendiente de acuerdo #119/#37 sobre perímetro, split, cambio de titular, cierre total y caducidad. Tasa cero y exposición cero conservan residuo; tasa 10000 pierde todo lo expuesto, sin decidir el cierre de residuo. Caducidad en tránsito y espera: no rejuvenecer lote; política de exposición, fecha de baja y liquidación de mercancía caducada pendientes, no se simula deterioro por tiempo.

Carga mixta exacta: 30 kg pescado y 4 herramientas = 42000 g eq; pérdidas 3 kg y 1 pieza, recepción 27 kg y 3 piezas = 36000 g eq; 6000 g eq de carga perdida. Se concilia cada línea en su unidad y versión; no se usa el peso equivalente para contabilizar bienes. Perfiles de merma distintos por línea son sintéticos, no datos de transporte real.

Retorno: salida desde B el 18/01, ETA A el 25/01; 45 kg netos requieren 45000 g eq de capacidad, 5000 previamente ocupados en el nuevo intervalo compartido de 50000 admiten, 6000 no. Vehículo disponible es guarda suministrada; si falta no puede retornar. Se requieren también permiso, pasos, terminales y agenda reales según 120a v2; este test no reserva esos recursos ni verifica su calendario. No liberar cupo de salida consumido al llegar, no devolver instantáneamente ni generar retorno automático. Selección de rutas alternativas y recurrencia quedan en 120d.

## Evidencia reproducible

Copia aislada /tmp/dirau120c, Node v22.16.0, Git 2.47.3. Se reutilizaron los seis archivos anteriores de pruebas, cotejados con GitHub. Desde la raíz:

    node --test docs/lab/fixtures/logistics-120a.test.mjs docs/lab/fixtures/logistics-120a.capacity-v2.test.mjs docs/lab/fixtures/logistics-120b.test.mjs docs/lab/fixtures/logistics-120c.test.mjs

Observado 171/171, salida 0, sin fallos, skips, TODO ni cancelaciones (98 anteriores y 73 nuevas: 1 padre, 14 conservación, 19 transiciones/no-op, 7 pérdidas válidas, 7 inválidas, 1 redondeo, 1 carga mixta, 17 guardas de recibo, 1 orden, 1 identidad y 4 retorno). No primer fallo en original; no se ejecuta ningún tick de motor. Las guardas de recibo comparan referencias con un único envío testigo de resolución completa, no son un validador general ni prueba de verificación criptográfica, caducidad real o autoridad material.

Cuatro controles negativos ejecutados en copias desechables de los JSON y del test nuevo, ejecutando node --test logistics-120c.test.mjs:
- Cambiar steps.before-eta.after a delivered: 72/73, salida 1, primer y único fallo step before-eta.
- Cambiar steps.repeat-loss.after a secondLegLoss: 72/73, salida 1, fallo step repeat-loss.
- Eliminar !r.consumed de la conjunción de la guarda de recibo: 72/73, salida 1, fallo receipt guard receipt-consumed.
- Cambiar snapshots.returned[0] de 95 a 100: 71/73, salida 1, primero conservation returned y después step return-net-only.
Las copias se eliminaron, los originales conservan sus hashes. Son mutaciones de testigos/predicados, no del motor.

Blobs locales con git hash-object:
- logistics-120a.json: 52585fc72dcf6126222a40b932562f0e2353c8d7
- logistics-120a.test.mjs: df12d23c21a1e9643286e118a1aeaaabdfd89fc8
- logistics-120a.capacity-v2.json: 2a06c1b8dcfbf3c9d60eef69929efc82f36fcb4e
- logistics-120a.capacity-v2.test.mjs: 1fc2be5bbd379d6d11c3008bc6274c50df7f111d
- logistics-120b.cases.json: 33ff38b25e16aaa7c3f6cce656669c71aa41b2bd
- logistics-120b.test.mjs: c01e3fbc57887de685107cfb3330f3619afc2972
- logistics-120c.cases.json: c96c0a26152de4020b7aaaf6ddb3d5f5562ba27d
- logistics-120c.test.mjs: bfba53d3a43100ba92eaea08b30be51345108a43

git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main terminó 128 (Could not resolve host: github.com). Sin checkout completo ni Node fijado 24.24.0 disponible; no ejecutadas regresión global #31, MARKET/MEDIEVAL, navegador, Android, integración #116/#119/#121, scheduler, rollback, guardado/replay, seguridad de proyección o deduplicación real. Repetir sobre contratos aprobados, incluyendo pérdida única por exposición tras recarga/pausa, recibo material único y pago, revalidación de permiso y cupo real, conservación de flota/posición y primera divergencia causal. No aprobar casillas, no iniciar 120d/e ni cerrar issues.
