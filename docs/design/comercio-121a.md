# 121a · Contrato comercial y liquidación (candidato P0)

Base main b56a1930d3928a318f724306ed3e27e60bfc4a6b. Referencias #121, #115, #1, #56, #31, AGENTS.md. Dependencias #116/#119/#120/#41/#42/#13/#15/#105/#117 abiertas; #101 experimental. No se implementa producto ni 121b–e. Contratos candidatos independientes de ramas no aprobadas.

## Reutilización y coordinación

MARKET.md/market.mjs: movimientos bilaterales, precio, stock finito, cupos, caja pública y privada separados. MEDIEVAL.md/medieval.mjs: unidades enteras diferenciadas, cuentas de contrapartes, escasez física frente a renta, importación condicionada. Los cierres mensuales y entregas inmediatas experimentales no sustituyen tránsito/escrow. Las autorizaciones de trigo de 1501 no acreditan entregas; no calibrar con el banco. No modificar reglas 1–7 ni #138. #35/#37/#40 proporcionarán envoltorios, recibos persistentes y causalidad; #34 reloj civil.

#116: PR #126 a 889427bd71707a30eb98d4393203d7cd91aeed03, consulta territorialAccess por CommunityId, celda, finalidad y fecha; autorización material no es dato público. Operador económico requiere mandato explícito, no necesariamente Estado reconocido. #119: PR #139 a b28568e5c58f67d849a726a5afa40c439f123d0e, GoodId/catalogVersion/unidad mínima, ReservationId, LotId, titular separado de custodio. #120 posee grafo, cupo, tránsito y recibo físico. Coordinación publicada en #116, #119 y #120, respuestas pendientes; no importar ni modificar sus archivos. #105 controla información conocida; #121 no cambia soberanía ni publica causas ocultas.

## Pseudotipos lógicos (no API ejecutable)

IDs opacos, persistentes, referencias por ID, snapshots inmutables. Una moneda por pedido del banco; sin conversión implícita. Fecha civil, no reloj real. Contratos versionados.

| Tipo | Campos candidatos y dueño |
| --- | --- |
| TradeContract | id, version, buyerOperatorId, sellerOperatorId, authorityRefs, validity[from,until), deliveryTermsVersion, lossBearer, transportPayer, taxPolicyRef, rightsRefs, consideration (money o barter explícito); #121 |
| Order | id, contractId/version, goodId/catalogVersion, unit, quantity, unitPriceMinor o contraprestación, currencyId, destinationRef, status, reservationRef, paymentHoldRef, shipmentRefs; #121 |
| PaymentHold | id, orderId, payerAccountRef, escrowAccountRef, currencyId, ledgerMovementRefs, status; #121 guarda obligación/referencia, saldo autoritativo #41 |
| ShipmentLink | orderId, shipmentId, reservationRef, quantityCommitted, physicalReceiptRefs; #120 posee carga y custodia, no copiar sus lotes |
| DeliveryReceipt | id, orderId, shipmentId, physicalReceiptId, netAcceptedQuantity, lossQuantity, returnQuantity, settlementMovementRefs, receivedDate, tick, phase, causeId, policyVersion; #121 registra evidencia de obligación satisfecha, no stock |
 
Un Order puede tener varias referencias de envío; no confirmar suma de recibos superior al compromiso. Contraprestación no monetaria es variante discriminada, no precio cero encubierto; sus reglas de intercambio se reservan a 121d. Precio cero, autofacturación y subvención: fuera del perfil sintético; requieren política explícita antes de aprobar. No modelar crédito, seguros ni otros Incoterms en este corte.

## Cantidades y regla mínima

Cantidad entera positiva en unidad mínima #119; precio en unidades monetarias menores enteras positivas por esa unidad. Rango candidato 1..2^53-1, validar también productos, sumas y saldos; intermedios exactos (BigInt local o equivalente), sin persistir BigInt hasta acuerdo #37. No conversiones automáticas ni redondeo en el perfil entero. Fracciones, monedas múltiples, arancel porcentual y distribución de residuos requieren política versionada #41/#42. Fecha de pedido [from,until), inicio incluido, fin excluido.

Reserva monetaria = q * p. Pago por cantidad neta aceptada a precio pactado = r * p. Al cerrar el pedido completo, devolución = reserva restante - pago aún no liquidado; nunca liberar por el mero cierre de un envío; 0 <= r <= cantidad comprometida y recibos acumulados no exceden ese límite. Riesgo de pérdida del vendedor: no cobra unidades perdidas; título se transfiere sólo al aceptar recepción material. En salida no hay pago al vendedor ni entrada en destino. Fondos retenidos no son gasto ejecutado ni ingreso del vendedor. #41 contabiliza débito/crédito con contrapartida, #121 no mantiene saldo paralelo. Reserva física #119 no crea bienes. Costes/impuestos explícitos separados: quién paga, destinatario y momento según política. Una venta privada no es ingreso estatal. Ejemplo aislado de tarifas fijas: 60 mercancía + 6 arancel + 4 transportista = 70 debitados, tres créditos distintos; fondos adicionales se comprueban antes de salir.

## Frontera transaccional candidata

1. placeOrder: autoridad contractual y contacto conocido, vigencia, unidad, cantidad/precio y referencias conocidas; no consultar mundo oculto para responder al actor. Preparar reserva #119, hold #41 y cupo #120 antes de confirmar. Fallo material no deja recursos comprometidos parcialmente; comunicar sólo resultado observable por #105.
2. reservePayment: transferir saldo disponible a escrow de #41 una sola vez; comprobar saldo, rango y moneda. #119 mantiene reserva separada de stock; #120 revalida paso/acceso comercial por #116 al ejecutar.
3. depart: #120 recibe custodia de #119 en transacción; #121 registra enlace; no liquida mercancía.
4. settleDelivery: en fase 2 de #115, preparar juntos débito de custodia #120, recepción neta y transferencia de título #119, liquidación/devolución #41 y recibo #121. Validar identificadores, cantidades, unidad, fecha, saldos, causalidad y unicidad antes de commit indivisible por orquestador. Si falta una guarda, ningún débito/crédito/recepción se confirma; registrar disputa/retención separada según política futura. Fase 7 nunca recobra esa entrega. No recibir antes de ETA ni liquidar por mera previsión. No duplicar pérdida ya contabilizada por #120.
5. cancelOrder: antes de partir libera reserva, cupo y hold atómicamente; en tránsito no recrea stock ni libera automáticamente dinero, espera retorno/entrega/resolución explícita. Retorno físico preserva procedencia/caducidad y descuenta pérdidas reales. No fijar todavía política de gastos de retorno.

Recibo estable asociado a comando/evento y physicalReceiptId, repetición exacta retorna previo, payload distinto con mismo ID conflicto; idempotencia también tras recarga. Rechazo sin efecto material/RNG. Guardar órdenes, obligaciones, links y referencias de recibos, mediante SaveEnvelope #37 con versiones y cola, nunca duplicar ledger. Scheduler #34: fecha/fase/ID estable; llegadas cruzadas por fecha, no por render. #105 sólo proyecta conocimiento autorizado. Los nombres de operaciones son lógicos, no clases ni módulos.

## Decisiones pendientes (no implementar sin resolución)

- Entrega no terminal de 10 de 30: alternativa A liquida 20 y mantiene escrow40 para el resto; B retiene60 hasta resolución terminal y mantiene mercancía bajo custodia hasta aceptación. Preferencia candidata A sólo si recibo parcial y confirmación de título autorizados por #119/#120/#41; ambos requieren distinguir cantidad pendiente de pérdida terminal. La fixture v2 presenta ambos perfiles como oráculos alternativos, sin escoger regla de producto.
- Si vence contrato durante tránsito: A mantiene obligación ya comprometida y acepta entrega; B exige resolución explícita y retención hasta acuerdo. No invalidar retroactivamente ni liberar hold automáticamente; revisar con #15/#120.
- Precio fraccionario o tarifa proporcional: por ejemplo 3 unidades a 1/2 menor dan 1 o 2 según regla de redondeo; no se selecciona una política sin #41/#42.
- #116 debe confirmar finalidad commercial frente a passage y mandato operador/comunidad; #119 titularidad, lotes y caducidad; #120 ID del recibo, parcial/terminal, custodia; #41 escrow y atomicidad; #105 publicación. No presupone aprobación.

## Oráculos y evidencia

Fixture trade-121a.json v1 seed 121: vendedor 100 kg trigo y 10 u, comprador 100 u, 30 kg a 2 u/kg. Reserva 60; comprador40, vendedor10, escrow60; stock100, reservado30. Salida: stock70, tránsito30, destino0. Terminal sin pérdida: destino30, comprador40/vendedor70. Pérdida5: destino25, pago50, devolución10, comprador50/vendedor60. Pérdida total: destino0, pago0, devolución60, comprador100/vendedor10. Dinero110 constante y trigo100 incluyendo pérdidas. Tarifas 70 conciliadas. Negativos: cantidad cero/negativa/fraccionaria, overflow, unidad incorrecta, precio negativo y mismo operador (restricción del banco), vigencia en cuatro fechas.

Node v22.16.0, Git 2.47.3. Comandos locales desde copia aislada:
- git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main: fallo DNS (Could not resolve host).
- node --test docs/lab/fixtures/trade-121a.test.mjs: 19/19, 0 fallos/skip/TODO. Sólo comprobaciones aritméticas y de datos; no API ni motor.
- git hash-object docs/lab/fixtures/trade-121a.json docs/lab/fixtures/trade-121a.test.mjs: d3bf5dae48c37f9e57ad8347cc2a7468c1c27ebb y be645e6d45947f45dfda998faaca5dfd21c915a9, cotejados con GitHub en 43cfe5b3a3e86e1ef66466f6b270a8ba41327921.
- Copia desechable: sed -i 's/r.received \\* o.priceMinor/o.quantity * o.priceMinor/' trade-121a.test.mjs (en su ruta de fixtures), luego node --test sobre copia: 17/19, dos fallos esperados (R2: 50 frente a 60; R3: 0 frente a 60). Detecta cobro por cantidad enviada, no demuestra rechazo real del motor.

Pendientes sin ejecutar: rechazo real por caja/stock/cupo/permiso, doble recepción, atomicidad, cancelación, trueque, guardado/replay, no filtración, regresiones MARKET/MEDIEVAL y #31 (checkout DNS, Node 24.24.0 fijado ausente). No hay primer tick divergente del motor: no se ejecutó. Comandos futuros en checkout autorizado: node --test prototype/cabinet/market.test.mjs; node --test --test-isolation=none prototype/cabinet/medieval.test.mjs; node prototype/g1-validation/verify.mjs --headless-only y completa según #31. PR a main puede iniciar CI estándar unit/browser, que no incluye estos fixtures nuevos; Pages excluido; validate-engine manual no lanzado. Ninguna puerta ni casilla aprobada.

## Revisión de 121a: varios envíos y límites (fixture v2)

Continuación declarada en #121, comentario 8119236251. Base main sin cambios, b56a1930d3928a318f724306ed3e27e60bfc4a6b. SHA anterior de #151: 4d24eadddac7ef31d5bd33ca7e62986325240c6c. Revisadas 28 PR abiertas y rutas de #140/#141/#152/#153/#154; sin solape de los tres archivos declarados. #140 (a1b7c1e0ab920dc154bfd46a257a5bbc7b9503fd) define Shipment y custodia, no liquida; #119 confirma como candidato conservar procedencia, versión, caducidad y titular salvo cambio contractual explícito (comentario 8119173029). No se presume aceptación; falta confirmar la semántica de recibos en #120 y los permisos de #116.

Un Shipment terminal sólo indica que sus propias líneas comprometidas se han resuelto. Un Order puede tener más envíos pendientes o cantidad aún sin asignar. El cierre comercial exige resolución explícita y conciliada de toda la cantidad del pedido (entregada, perdida, retornada o cancelada de manera autorizada, según política futura); no se deriva de que todos los envíos actualmente creados estén cerrados. No reutilizar un physicalReceiptId con un DeliveryReceipt.id nuevo: un hecho material sólo puede sustentar una liquidación. Repetir el mismo comando exacto devolvería su recibo anterior por #35; la fixture comprueba unicidad de la lista de recibos únicos, no idempotencia de la API. Las líneas de recibo del banco son deltas, no acumulados; deben sumar como máximo la cantidad comprometida de su envío. En el caso sintético totalmente despachado no hay retornos ni cancelaciones.

| Hecho material | A: pago / devolución / escrow acumulados | B: pago / devolución / escrow acumulados |
| --- | --- | --- |
| 30 kg comprometidos, 2 u/kg | 0 / 0 / 60 | 0 / 0 / 60 |
| S1 terminal, llegan 10 kg | 20 / 0 / 40 | 0 / 0 / 60 |
| S2 de 20 kg: llegan 15, quedan 5 en tránsito | 50 / 0 / 10 | 0 / 0 / 60 |
| S2 terminal: pérdida confirmada de 5, pedido resuelto | 50 / 10 / 0 | 50 / 10 / 0 |

A acepta y transfiere título y liquida cada recepción neta en fase 2; B retiene las unidades llegadas bajo custodia hasta aceptación conjunta final, que sería atómica con el pago. B sólo es viable si #119/#120 autorizan esa custodia intermedia; no introducir otro inventario. En ambas alternativas se conservan 110 u y 100 kg incluyendo pérdidas y custodia. En ambos oráculos se aplaza la devolución hasta resolución del pedido; si un envío termina con pérdida mientras otro sigue pendiente, también sería posible devolver sólo el importe de esa pérdida definitivamente resuelta, preservando todos los compromisos restantes; pendiente de política #41/#120. Vencimiento en tránsito, tarifas, devoluciones, crédito y decisión A/B siguen pendientes. No se implementa el motor ni se adelanta 121b-e.

### Evidencia reproducida de esta revisión

Entorno local Node v22.16.0 y Git 2.47.3. Checkout completo: git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main devuelve 128 (Could not resolve host). Copias de los dos blobs v1 obtenidas del SHA anterior y cotejadas con git hash-object: d3bf5dae48c37f9e57ad8347cc2a7468c1c27ebb y be645e6d45947f45dfda998faaca5dfd21c915a9; node --test docs/lab/fixtures/trade-121a.test.mjs: 19/19, salida 0.

Fixture v2 seed 121: comando desde raíz de copia aislada node --test docs/lab/fixtures/trade-121a.test.mjs: 40/40, salida 0, sin skips/TODO/cancelaciones (19 casos originales y 21 nuevos). Hashes git hash-object de los archivos locales ensayados: dfef59e6be691fe78ebdc9cb0947507c01409676 (JSON), 0f026fb182d090c5bf30b52252c602ddb23b7aa9 (test). Positivos: cuatro checkpoints, dos políticas, conservación y pedido no asignado. Límites: 1 y MAX_SAFE_INTEGER, producto 9.007.199.254.740.990 válido frente a 9.007.199.254.740.993 inválido, precio cero y desbordamiento. Negativos: duplicar ID comercial/físico, referencia desconocida, exceso, terminal prematuro, cantidad negativa/fraccionaria, terminal incompleto, sobrecompromiso y recibo posterior a terminal. Sólo predicados de testigos, no validación de comandos del motor.

Controles negativos en copias desechables, mismo comando:
- v1: sustituir r.received * o.priceMinor por o.quantity * o.priceMinor en test: 17/19, salida 1, primer fallo terminal receipt R2.
- v2: checkpoint count=1, política A: cambiar refund 0 y escrow 40 a refund 40 y escrow 0: 39/40, salida 1, primer fallo multi-shipment checkpoint 1.
- v2: receipt D2 physicalId P2 -> P1: 37/40, salida 1, primer fallo multi-shipment receipt witnesses fit committed lines.

CI del SHA anterior: run 52101205045, unit y browser success, empaquetado y Pages skipped. No ejecuta estas fixtures; no transferir resultado a un SHA nuevo. Regresión completa #31/market/medieval no ejecutada localmente por checkout DNS y versión fijada de Node ausente. CI estándar puede iniciarse por actualización de la PR, no lanzamiento manual. No se afirma aceptación del motor ni de las puertas. No se modifica main ni archivos de otros agentes.
