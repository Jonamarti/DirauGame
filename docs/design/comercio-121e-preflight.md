# 121e · Evidencia y handoff contractual — preparación aislada

Refs #121 (121e exclusivamente), #115, #1, #56, #30, #31 y AGENTS.md. Declaración previa: comentario 8123393424 de #121. Base inmediata #180 da5d72bf8d3fd89ffe82cf1482c71af5036d2161; main observada al continuar 6fe4659f7046eb05ab29d89a87233ae1c59869c6. El avance desde 568fcc0fa585a98b06f7041cf9f6018583c2c589 incorpora #152 (sólo fundación), sin solape. Revisadas PR activas y cambios recientes #181–186; #179/#183/#184 logística y #186 acuerdos son candidatos, no aprobación. G0 activa. Tres archivos nuevos en PR apilada; no cambiar las anteriores ni main. No ejecutar integración ni cerrar la issue.

## LAB TRIGO contractual

trade-121e.cases.json v1, seed 121, reutiliza fixtures a(v2), b/c/d(v1) y sus aserciones. No es el ScenarioFixture ejecutable de #38 ni el LAB-SET-02 de #125c (seed 12502): se ofrece como oráculo de diseño para dicho laboratorio, no como motor alternativo. Fechas civiles sintéticas; cantidades enteras por bien, moneda u en menores exactos. Columnas del snapshot: stock vendedor, reserva comercial, tránsito, destino, pérdida acumulada, producción acumulada acreditada, caja comprador, escrow, vendedor, tesorería y transportista. No se propone almacenar estos saldos en #121: #119 posee stock/título, #120 custodia, #41 cuentas, #121 obligaciones y referencias, #116 territorio. Sin tasas en traza principal.

| Fecha/fase | Ruta abierta | Ruta cerrada después del compromiso |
|---|---|---|
| 08/01/2026, 1 | stock100, comprador100, vendedor10 | Igual |
| 08/01, 4 | reserva30, escrow60, comprador40 | Igual |
| 08/01, 5 | stock70, tránsito30, reserva consumida | stock100, reserva30, tránsito0, escrow60 |
| 15/01, 2 | destino30, vendedor70, escrow0 | ningún recibo, vendedor10, escrow60 |
| 15/01, 8 | informe recibido, sin otro cobro | informe de espera, sin otro cobro |

Primera divergencia del par de testigos: 08/01 fase 5 (stock/reserved/transit). No es un tick observado del motor. Rechazo previo al compromiso reutiliza seis casos de 121b: stock, caja, permiso, ruta desconocida, bloqueo material y cupo. Si el bloqueo ocurre tras un compromiso legítimo, el snapshot conserva reserva/hold referenciados; expiración, cancelación, resolución y reintento dependen de política autorizada. #120b/c revalida reserva propia, permisos y todos los recursos de transporte; no equiparar un cupo agregado con disponibilidad garantizada. #120c distingue recepción terminal neta de entrega fraccionada; los casos aquí resuelven un envío íntegro, no fijan política A/B de 121a.

Continuación abierta: nuevo contrato explícito C2, pedidos distintos O2/O3, vigencia [22/01,05/02). #119 aporta producción acreditada PROD1 de 20 kg el 22/01 fase 3; antes de partir se reservan 20 kg y 40 u. 29/01 fase 2 llegan 20; tercer pedido de 1 kg falla por insolvencia, no crea mercancía ni crédito. Cierre vendedor70 kg + destino50 = 100 iniciales +20 producción; comprador0 + vendedor110 = 110 iniciales. La producción se suministra como dato de entrada, no se ha ejecutado. El caso de falta de stock de 121d demuestra que no hay reposición automática por cambio de periodo. No introducir segunda agenda recurrente: #120d posee SupplyPlan/periodo, #121 refiere obligación y cantidad. Autorización comercial no altera soberanía/control ni el derecho de uso registrado (#116/#123).

## Guardado y divergencias

Tres checkpoints esperados: reserva/escrow antes de salida, tránsito antes de recepción, y recepción ya liquidada. Referencias estables a orden, reserva, booking, hold y shipment (nulo antes de salir en este banco); lista sintética de acciones pendientes y recibos procesados, incluida identidad física P1 y liquidación D1. No restablecer compromisos consumidos por conservar sus referencias. Tras restaurar cualquiera de estos puntos, el oráculo del resultado de la primera entrega es stock70/destino30/escrow0/comprador40/vendedor70. Repetir recepción con ID igual o nuevo ID comercial sobre P1 no crea movimiento. La serialización JSON comprobada es exclusivamente de datos de fixture; no es prueba de SaveEnvelope, RNG, cola, restauración, replay ni idempotencia reales. Al aprobar #35/#37/#40, ejecutar ese protocolo con el núcleo compartido, comparar estado canónico y eventos/recibos al mismo tick y capturar la primera diferencia real sin reanclar testigos.

## Handoff pendiente de confirmación

- #119/#120: los IDs sintéticos de 121a–e usan wheat y el trueque usa madera. Catálogo candidato #139 b28568e5c58f67d849a726a5afa40c439f123d0e usa grain (kg), no wheat ni madera en su fixture. No convertir, dar de alta ni duplicar Goods: solicitar equivalencia/alta versionada al propietario, mantener mapping=null. Las cantidades por unidad mínima y perfiles modales son candidatos; #120a-v2/b/c/d conserva separación de stock, custodia, flujo/flota/pasos/terminales, recepciones netas y periodos. No importar ramas pendientes.
- #122: recibo físico único + recibo comercial, orden y lote/GoodId y versión aprobados, fecha, unidad, cantidad enviada/aceptada/perdida, coste monetario de bien/arancel/porte y moneda; las muestras son alternativas, no acumulables. Con 30 enviados y merma5, 25 recibidos y coste50 u; perfil separado con entrega30, mercancía60, arancel6 y porte4, total70. La carga en tránsito no cuenta como suministro disponible ni el recibo como consumo: #119 sigue dueño del consumo. Dedupe por identidad física, no sólo ID comercial; separar cobertura, costes y déficit de renta. El mapping pendiente impide integración real.
- #124: ReadModel por actor vía #105; referencia conocida de orden, último informe y estado conocido, sin stock/causa/ruta oculta. En este perfil de informe diferido, vistas iguales hasta recibir informe autorizado 15/01 fase 8; luego recibido/espera. No es implementación ni garantía universal del plazo.
- #108: intercambio económico no concede por defecto acceso a información. Tema permitido explícito y permiso activo al enviar, informe recibido por canal autorizado antes de visibilidad. Casos price autorizado/no recibido, sin acuerdo informativo, tropas excluidas y revocación previa al envío. No resolver revocación de informes en tránsito ni borrar informes previos; #108/#105 deben aprobar política.
- #123: final de un contrato de comercio no termina automáticamente derechos territoriales, no anexa ni inicia guerra; obligación comercial consumida se referencia al recibo de liquidación, no segunda caja/stock. Si se exige contraprestación simultánea, el orquestador valida todos los efectos antes de confirmar; si es diferida, conservar obligación y resolver incumplimiento según acuerdo aprobado. Sin deuda/impago implementados. Coordinación recibida en #121; confirmar temporalidad y autoridad antes de integrar.
- #125: incorporar el oráculo a la matriz LAB-SET-02, seed12502 distinto; reutilizar #38/#37/#40, ejecutar motor real, controles de pérdida, caja, derechos, ruta, guardado/replay y regresiones. No certificar LAB COSTA/TRIBU/DIPLO ni 24 meses a partir de este banco.

## Evidencia reproducible y matriz

Node v22.16.0 y Git 2.47.3. Copia aislada /tmp/dirau121e; ocho blobs padre cotejados con GitHub y dos nuevos con git hash-object. Comando desde raíz de copia: node --test docs/lab/fixtures/*.test.mjs (en esta copia sólo los cinco tests trade-121a/b/c/d/e). 185/185, salida 0, sin fallos, skips, TODO ni cancelaciones; 145/145 previas reejecutadas y 40 nuevas. Hashes de archivos nuevos a9df287e009eb7842b3bdcdc6878c9ef8d77601d y e10e03cbee5b27bcb7fc5ce5f8a4534d41e51bc4. No primer fallo de suite original.

| Casilla | PR candidata | Testigos en suite | Estado |
|---|---|---:|---|
| 121a | #151 | 40 | Preparación comprobada |
| 121b | #161 | 32 | Preparación comprobada |
| 121c | #177 | 37 | Preparación comprobada |
| 121d | #180 | 36 | Preparación comprobada |
| 121e | esta PR | 40 | Preparación comprobada |
| Motor, integración, SaveEnvelope/replay, regresión global y móvil | pendientes | no ejecutados | Bloqueado o pendiente |

Ocho controles negativos independientes: en copia desechable de las diez fixtures/tests, mutar sólo trade-121e.cases.json, ejecutar node --test trade-121e.test.mjs. Todos salida 1, con el primer fallo esperado:
- Entrega gratuita: pasos eta/report open, buyer=100/seller=10 conservando destino30, escrow0: 33/40, open arrival agrees with terminal receipt, not free delivery.
- Doble cobro: repeats[0], newMovements=1 y transferir 2 de buyer a seller: 39/40, no second settlement same-command.
- Venta privada imputada a Hacienda: eta.open, mover 60 de seller a treasury: 34/40, open arrival agrees with terminal receipt, not free delivery.
- Entrega bloqueada: eta.closed=eta.open: 39/40, closed route retains only the legitimate prior commitment.
- Quitar physical:P1 de checkpoints[2].processed: 39/40, save checkpoint witness received.
- Añadir hiddenStock=100 a viewCases[0].closed: 39/40, authorized view witness before-report.
- economic-only-no-information.expectedVisible=true: 39/40, information permission economic-only-no-information.
- territory.after.sovereign=C2: 39/40, commercial right does not transfer territorial control or sovereignty.

Son mutaciones de testigos, no de código del motor. git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main devuelve 128 (DNS); Node fijado 24.24.0 ausente. No checkout íntegro ni regresiones MARKET/MEDIEVAL/#31 completas, móvil físico, integración, replay o proyección real. CI-preview no se activa para PR apilada; sin dispatch manual. Conservar como borradores #151→#161→#177→#180→esta PR, revisar conjuntamente las cinco propuestas y dependencias antes de plantear una candidatura única; no rebase/merge automático ni aprobación de casillas, no cerrar #121. La preparación P0/P5 queda documentada, no completado el producto.
