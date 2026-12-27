# 121c · Recepción, liquidación y devoluciones — preparación aislada

Refs #121 (121c), #115, #1, #56, #30, #31 y AGENTS.md. Alcance declarado antes de editar: comentario 8122216092 de #121. Base inmediata #161, 339553c0ee5288922a901adeb6c075c26e066fb0; #151 queda intacta. Main observado en la ejecución: 8cb3107298d1b0002954e01aac93aa725282aa7a, avance #170 sólo en prototype/maplab/check.mjs e index.html. Sin solape de los archivos declarados; #174 tampoco los modifica. Se mantiene la rama apilada, sin rebase ni merge. G0 activa y #116/#119/#120/#41/#42 pendientes. No se integra código de producto.

## Fronteras

- #119 conserva stock, reservas, lotes, procedencia, versión, caducidad y titular; #120 custodia tránsito y certifica recepción/pérdida/retorno; #121 sólo obligación y referencias a recibo, #41/#42 cuentas y fiscalidad. #116/#105 controlan autoridad material y vista conocida. No otro ledger, inventario ni sistema de rutas.
- El orquestador futuro valida todas las contrapartidas y la recepción física antes de confirmar conjuntamente en fase 2 según #115. Fase 7 no repite liquidación. Debe consultar ETA/fecha, permiso material, identidad y saldo de custodia de sus fuentes autoritativas; la fixture sólo prueba predicados de testigos, no un validador de producción. Una pérdida confirmada antes de un fallo de liquidación permanece registrada; no se deshace al abortar una recepción posterior.
- El escenario sin tasas hereda precio/cantidad de 121a v2 y snapshots de 121b v1. Las pérdidas son exógenas para #121. Cancelación previa libera reserva, cupo activo y escrow sin retirar ni crear trigo. Bloqueo conserva los compromisos legítimos referenciados al pedido; esperar no equivale a devolución, recepción ni cobro. Retorno terminal restaura únicamente carga neta realmente devuelta, sin transferir título al comprador. Con merma total, una resolución autorizada sin carga puede devolver el dinero, no mercancía.
- bookedG en esta fixture representa reserva activa del compromiso del banco: cero al resolver no significa recuperar capacidad ya consumida ni decidir intervalos de ocupación de #120. El motor deberá distinguir reserva, uso histórico y liberación de capacidad futura.
- Disputa por guarda de inventario, ledger o recibo: no cambia el snapshot físico/monetario previo a la tentativa; un estado/recibo de disputa no monetario puede registrarse por el contrato aprobado. No se prueban transacciones, rollback, replay, persistencia, informes ni estados de disputa reales.

## Oráculos

Seed 121, fixture v1. Columnas: stock vendedor, reserva, cupo activo g eq, tránsito, destino, pérdida acumulada, caja comprador, escrow, caja vendedor, tesorería, transportista. 30 kg comprometidos, precio 2 u menores/kg. En el caso sin costes se conservan 100 kg (incluida pérdida) y 110 u (incluido escrow).

| Resolución | Stock vendedor | Destino | Pérdida | Comprador | Escrow | Vendedor |
|---|---:|---:|---:|---:|---:|---:|
| Entrega completa | 70 | 30 | 0 | 40 | 0 | 70 |
| Entrega con pérdida 5 | 70 | 25 | 5 | 50 | 0 | 60 |
| Pérdida total resuelta | 70 | 0 | 30 | 100 | 0 | 10 |
| Cancelación antes de salir | 100 | 0 | 0 | 100 | 0 | 10 |
| Retorno neto tras pérdida 5 | 95 | 0 | 5 | 100 | 0 | 10 |

Bloqueo tras pérdida de 5: stock 70, tránsito 25, pérdida 5, destino 0, comprador 40, escrow 60, vendedor 10. Los mismos saldos se conservan al fallar ledger después de registrar esa pérdida. No hay devolución unilateral al comprador mientras falte resolución; las reglas de timeout y disputas quedan pendientes.

Tasas fijas de ensayo (sin porcentajes): mercancía 60, arancel 6, transporte 4. Con 69 u se rechaza sin reservar; 70 u exactas permiten comprometer. Con 100 u, comprador 30 y escrow 70 antes de partir; no acreedores cobrados antes de recepción. Tras entrega completa, vendedor 70 (incremento 60), tesorería 6, transportista 4, comprador 30, escrow 0. No se registra venta privada como ingreso público. El snapshot agrega escrow total por brevedad: producto debe mantener obligaciones diferenciadas por destino/contrato y referencias a movimientos #41. El perfil supone ambos costes pagados por comprador y liquidados al recibir todo; no establece quién soporta transporte fallido, aranceles parciales, retenciones, gastos de retorno ni momento de devengo general.

Alternativas abiertas para retorno con pérdida y costes no recuperables: sin costes adicionales, el oráculo devuelve 60 al comprador y restaura 25 kg, con 5 perdidos; si se pactan costes de retorno/transporte ya devengados, habrá que separar contraprestación, importe elegible para devolución y acreedor autorizado, sin recuperar 5 kg ni crear dinero. No aplicar la segunda política sin #41/#42/#120. Las políticas A/B de 121a para múltiples envíos permanecen candidatas; este banco sólo cierra un envío/pedido íntegro.

Reenvíos de mismo comando/payload no añaden movimientos y conservan el recibo previo; mismo ID con otro payload o nuevo ID comercial que reutiliza un hecho físico ya consumido: conflicto. Los testigos de repetición son postcondiciones estáticas, no una API idempotente. Recibo de recepción exige cantidad positiva entera segura, unidad/versión y referencias coherentes, fecha no anterior a ETA y fase 2; 25 kg disponibles tras perder 5 no autorizan recibir 26. Pérdida total se resuelve por evento de pérdida, no un recibo de 0 kg. Identidad, firma/autenticación, fecha civil válida y ámbito global de unicidad requieren los contratos definitivos.

## Evidencia ejecutada

Node v22.16.0, Git 2.47.3. Copia aislada de fixtures padre y archivos nuevos, con hashes padre cotejados con los commits ya publicados. Comandos desde /tmp/dirau121c:

```sh
node --test docs/lab/fixtures/trade-121a.test.mjs docs/lab/fixtures/trade-121b.test.mjs docs/lab/fixtures/trade-121c.test.mjs
git hash-object docs/lab/fixtures/trade-121c.cases.json docs/lab/fixtures/trade-121c.test.mjs
```

109/109, salida 0, 0 fallos/skip/TODO/cancelaciones; 72 anteriores y 37 nuevas: 1 esquema, 12 snapshots de resolución/bloqueo/disputa, 3 límites de financiación, 2 de despacho/liquidación de costes, 2 guardas de recepción, 12 recibos inválidos y 5 reenvíos. Blobs locales a612ccf92212a186894f9da7bd61d9dc2948045d y c659c7ecf5163e36ce9ae6c770d121d390a4b60d.

Controles negativos: copiar fixtures a directorio temporal; modificar únicamente trade-121c.cases.json; ejecutar node --test trade-121c.test.mjs en esa copia. Cuatro mutaciones independientes, todas salida 1:
- return-after-loss.after[0] = 100 en vez de 95: 35/37, primero return-after-loss, además return-repeat.
- receive-repeat: after[6] -= 2, after[8] += 2, newMovements = 1: 36/37, fallo receive-repeat.
- fees.received[8] -= 6, fees.received[9] += 6: 36/37, fallo fee settlement separates private and public accounts; el total monetario sigue siendo correcto.
- blocked-in-transit: after[6] += 60, after[7] = 0: 36/37, fallo blocked-in-transit; el total monetario sigue siendo correcto.

git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main: salida 128, DNS no resuelve github.com. No se ejecutó checkout completo ni regresiones MARKET/MEDIEVAL/#31; sólo se usó Node 22.16.0, no la versión fijada 24.24.0. CI-preview no se activa para la base apilada sobre #161; no se lanzó workflow manual ni publicación. No hay tick divergente del motor porque no se ejecuta. Son oráculos de aritmética y postcondiciones, no evidencia de implementación, rollback o idempotencia reales. No aprobar casillas ni iniciar 121d/e.
