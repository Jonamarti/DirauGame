# #121 · Corrección de auditoría C1–C9

Refs #121, #115, #1, #56, #30, #31 y AGENTS.md. Auditoría [8123787114](https://github.com/Jonamarti/DirauGame/issues/121#issuecomment-8123787114); alcance declarado antes de editar [8123889022](https://github.com/Jonamarti/DirauGame/issues/121#issuecomment-8123889022). Base inmediata #187 `a319b78fa55990909b4ff31ff756fa0d057a09f5`, árbol `496cc385901c3e20db77cff31c250f52120ae003`. Main observada al inicio `6fe4659f7046eb05ab29d89a87233ae1c59869c6`, al revisar la publicación `721cfcf335328fa09d2a70c882accefa08475f96` (#191, fundación); 49 PR abiertas, revisadas rutas nuevas de #193/#194, sin solapes. G0 activa. Tres archivos nuevos sobre la punta de la cadena; ningún cambio a a–e, sus diez blobs de fixtures/tests, ramas de otros agentes o main. No código de producto.

## Correcciones de los oráculos

- **C1:** además de conservar cantidades y caja, recepción, merma, pago, devolución y saldos deben ser enteros seguros no negativos. Comprobar productos/sumas exactos con BigInt local. Cero recibido en una resolución de pérdida total es válido; no es una recepción positiva. La mutación R3 de la auditoría conserva los totales, pero es inválida.
- **C2:** validar entradas de recursos de 121b: stock, caja, necesidad, reservas, suelo, capacidad y ocupación no negativos; factor de carga positivo, ocupación no superior a capacidad y reservas no superiores a stock. No inventar capacidad con negativos ni aceptar producto de carga fuera de rango. Capacidad cero y cupo totalmente ocupado son snapshots válidos, no autorización de despacho. El comparador sólo usa capacidad agregada suministrada; #120 es dueño de flota/pasos/terminales y demanda comprometida. No resolver esos recursos aquí.
- **C3/C5:** fixture adicional de hechos de transporte suministrados independientemente del recibo. Dos ejecuciones sintéticas de ab, S1 y S2, 7 días desde salida efectiva (08/01→15/01 y 22/01→29/01). Se concilian pedido, envío, identidad física, recibo, cantidad, catálogo, fecha acreditada y ETA; una ETA autodeclarada no sustituye la agenda. El hecho puede acreditar llegada posterior a ETA, no anterior. Se comprueba coherencia civil de las fechas en el perfil 0001–9999 y duración de días enteros; fase 5 de salida y 2 de recepción del banco #115. No es scheduler ni adaptación al reloj #162. Los campos leg/execution/line/booking/profileVersion/destination se prueban como vínculo sintético adicional, no como campos ya presentes en los recibos de las fixtures antiguas.
- **C4:** la repetición de la confirmación de trueque debe mantener la etapa y snapshot del hecho ya confirmado; se referencia un recibo y dos hechos físicos con cero movimientos nuevos en el testigo. No confiar sólo en la etiqueta de etapa. No prueba deduplicación, atomicidad bilateral ni restauración del motor.
- **C6/C7:** cada alternativa de handoff (merma, tasas y tránsito) se vincula por ID al hecho y ejecución de su escenario, fecha efectiva, pedido, cantidades y costes; el tránsito carece de recibo. Son mundos alternativos, no tres recepciones acumulables. El oráculo padre comprueba moneda, catálogo y coste total. La autoridad de los hechos y los recibos reales debe proceder de #120/#119/#41, no de esta fixture.
- **C8:** antes de informe autorizado, ambas vistas sólo conocen el pedido comprometido, no su recepción material. Después se concilian identidad del informe y estado conocido por mundo. Igualdad entre dos vistas no autoriza inventar un estado; este banco de fechas no fija latencia ni fases de observación de producto.
- **C9:** reserva, hold, booking y pedido conservan identidad en los tres checkpoints; shipment aparece después de partir. Conservar referencias históricas no reactiva compromisos consumidos. No es una prueba de SaveEnvelope, persistencia, replay, RNG o rollback.

Se añade el test `trade-121-audit.test.mjs` que lee directamente las cinco fixtures originales, y `trade-121-audit.cases.json` v1 seed121 (padres v2/v1/v1/v1/v1). Los 99 tests suplementarios no sustituyen ninguno de los 185 originales. La rama debe ejecutarse con las seis suites juntas. Estas guardas corrigen los contraejemplos de la auditoría como oráculos de datos, no prueban una API de comercio ni certifican la integración.

## Revisión cruzada y decisiones pendientes

Leída corrección logística #194 `dc072523bf3ab9d8b9341a9af56596f0ab290375`, que documenta 289/289 en su propio banco, A1–A6, sin aprobación. Sus propuestas de identidad de ejecución/línea/destino y ETA desde salida efectiva son compatibles a nivel de testigo con C3/C5–C7; no se importa su rama, no se afirma integración. La identidad de hecho y el enlace persistente al recibo requieren acuerdo #35/#37/#120. El campo bookedG de comercio sigue siendo compromiso activo, no cupo histórico recuperable. La conciliación multi-envío y las políticas de liquidación parcial A/B, retorno, pérdida, costes, expiración y disputa siguen pendientes.

#119: sin respuesta de aprobación a equivalencia wheat/grain ni madera. No cambiar catálogo ni adoptar factor de carga automáticamente. #194 A3 excluye stock utilizable desde expires; alternativas físicas de pérdida en tránsito o segregación no utilizable y baja única permanecen abiertas. No cobrar ni contabilizar como suministro utilizable por simple presencia de carga caducada; devengo, disposición, costes y compensación requieren acuerdo #119/#120/#41/#42. No se elige política en esta corrección.

#116/#105/#123: mandato, permisos materiales y publicación por observación, sin cambiar territorio; #41/#42: escrow, cuentas separadas y liquidación atómica; #162/#185: discrepancia de fases 1–8 frente a 10–60, llegada/revocación, cierre civil y expiración/salida todavía sin resolver. No renumerar. #122/#124/#108/#125 conservan handoffs candidatos. Los 14 controles de este corte no aprueban esas dependencias.

## Evidencia reproducible

Node v22.16.0, Git 2.47.3, copia aislada `/tmp/dirau121-audit`. Primero se ejecutaron los cinco tests padre en `/tmp/dirau121e`: 185/185, salida 0. Después desde raíz de la copia que sólo contiene fixtures de comercio:

```sh
node --test docs/lab/fixtures/trade-121*.test.mjs
git hash-object docs/lab/fixtures/trade-121*
```

Resultado real: 284/284 (185 anteriores +99 nuevas), salida 0, sin skips/TODO/cancelaciones. Los diez blobs padre coinciden con el árbol #187; se conservaron al terminar. Nuevos blobs ensayados: JSON `c4712f54af2e4bc99f409a0f1e6bca76b1eb4499`, test `c43c0082152a09d17fa6aa29c9e1aeba4bc48424`. Sin primer fallo del original limpio.

14 mutaciones independientes: copiar los doce archivos trade-121* a un directorio desechable, modificar sólo el JSON indicado, ejecutar allí `node --test trade-121*.test.mjs`. Cada una devolvió salida 1, con al menos un fallo en la suite nueva. Se indican aprobadas/total y primer fallo:

| Control | Mutación y resultado observado |
| --- | --- |
| C1 | a, R3 received=-1,lost=31,paid=-2,refund=62,buyer=102,seller=8. 282/284; C1 terminal domain R3. |
| C2 | b, exact-shared-capacity.patch={capacityG:29999,occupiedG:-1}. 283/284; C2 resource domain exact-shared-capacity. |
| C3 original | c, receipt.date=receipt.eta=2026-01-08. 280/284; C3 parent receipt matches authoritative fact. |
| C3 extra | audit, receiptBounds forged-eta.valid=true. 283/284; C3 boundary forged-eta. |
| C4 | d, repeat-confirmation.stage/after copiados de return-wood. 283/284; C4 confirmation replay preserves the prior result. |
| C5 | e, steps eta.date=2026-01-09. 283/284; C5 actual leg dates first. |
| C6 | e, supplyHandoff net-loss.order=O-other. 283/284; C6 C7 handoff provenance net-loss. |
| C7 | e, supplyHandoff net-loss.date=2026-01-07. 283/284; C6 C7 handoff provenance net-loss. |
| C8 | e, viewCases before-report.open/closed.knownStatus=received. 283/284; C8 authorized state before-report. |
| C9 | e, checkpoints transit.refs.hold=H-other. 283/284; C9 commitment identity transit. |
| Extra | e, continuation receive-second.date=2026-01-23. 283/284; C5 actual leg dates second. |
| Extra | e, supplyHandoff fees.physical=P-other. 283/284; C6 C7 handoff provenance fees. |
| Extra | e, viewCases after-report.open.lastReport=REPORT2. 283/284; C8 authorized state after-report. |
| Extra | audit, transportLinkBounds wrong-leg.valid=true. 283/284; C3 execution link wrong-leg. |

Mutaciones de testigos, no del motor; no hay primer tick divergente real. `git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main` devolvió 128 (DNS); Node requerido 24.24.0 ausente. No checkout íntegro ni #31 global, MARKET/MEDIEVAL, integración, SaveEnvelope/replay reales, navegador/móvil. CI-preview no ejecuta trade ni se dispara para esta base apilada; no workflow manual. Revisar esta corrección, el candidato #194 y las decisiones pendientes antes de plantear candidatura conjunta en main actualizado. No merge, modificación de main, cierre, casilla o puerta aprobada.
