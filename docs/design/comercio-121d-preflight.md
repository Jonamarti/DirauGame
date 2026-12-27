# 121d · Contratos recurrentes, trueque y riesgo — preparación aislada

Refs #121 (121d), #115, #1, #56, #30, #31, AGENTS.md. Declaración previa: comentario 8122531539 en #121. Base inmediata #177: 728c86c01b83a29738228970545b9227d797f7c5; main observado f7eac9daee7b17e9179a3fbe289a3d87c0975a97. G0 activa y dependencias sin aprobación; 33 PR abiertas revisadas, sin solapes relevantes. Tres archivos nuevos en PR apilada; no se modifica #177 ni otra rama.

## Fronteras y decisiones

#120d posee calendario/agenda de transporte y cupos; #121 referencia periodo y obligación comercial sin generar una segunda agenda. #119 posee existencias, titularidad, reserva, lote y producción efectiva; #120 custodia las cargas. #41/#42 poseen cuentas/fiscalidad; no hay deuda, banca ni mercado de producto. #116/#105 controlan autoridad material y conocimiento. #13/#101 formación de precios queda para integración posterior. #120a ampliada (63e4cc1037de45053085e4a0f4a7ea8b07797bbe) separa flujo/paso, flota y terminal; no inferir que el cupo abstracto garantiza salida. Coordinación recibida en #121 desde #120b sobre reservas, retención y custodia. No se modifica ningún contrato ajeno.

Recurrencia por fecha civil [inicio, fin) y ventanas de avance (anterior, actual]; fechas de cierre explícitas para enero, febrero y marzo, no meses de cuatro semanas. Identificador candidato contrato+fecha debida, único por periodo; versión/renovación efectiva y referencia a recibo procesado deberán acordarse con #35/#37/#120d; cambiar versión no debe duplicar el mismo periodo. No renovar tácitamente al vencer. Las fechas son datos sintéticos, no un algoritmo de calendario. Orden de fases #115: sólo producción efectivamente disponible antes de salida se puede comprometer; no se prueba scheduler ni transporte. Los snapshots mensuales son cierres de ventas ya entregadas y liquidadas, no una entrega instantánea en la fecha del pedido; tiempos de ruta, escrow intermedio y recepción se heredan como requisitos de 121a-c, no se ejecutan aquí.

Banco: vendedor 50 kg, caja 10 u; comprador 150 u. Precio fijo 2 u/kg, máximo 30 kg por periodo, compra íntegra, sin portes ni tasas. Enero vende 30, quedan 20; febrero no vende por falta de 10, no aparece mercancía ni se acumula deuda; marzo, producción externa a comercio de 20 kg disponible antes de salir, vende 30 y quedan 10. Cierres comprador/vendedor: 90/70, 90/70, 30/130. Total dinero 160; stock final 10 + ventas 60 = apertura 50 + producción 20. No se prueba que la producción haya consumido trabajo/recursos: se recibe como testigo del resultado #119. La alternativa parcial autorizada en febrero es 20 kg y hold 40, pendiente 10, frente a rechazo exacto sin hold; decidir política contractual. La alternativa arrastre explícito de 30 genera demanda 60, pero no autoriza exceder máximo 30 del nuevo periodo ni reservar automáticamente; distinguir pendiente vencido, cancelación o renegociación. No decidir por el propietario.

Trueque mínimo: A tiene 20 kg madera y B 10 kg trigo. Reservar respectivamente 10 y 5 sin retirar. Custodia neutral acordada, separada del stock de las contrapartes, hasta recibir las dos cantidades completas y confirmar conjuntamente autoridad, consentimiento, entrega y título. Si sólo llega madera, A conserva titularidad de la carga bajo custodia; B no recibe stock ni título, y mantiene su reserva de trigo. Si llegan 3 kg trigo, 2 quedan reservados en B, ambas cargas esperan. Tras confirmación bilateral: A conserva 10 madera y recibe 5 trigo; B conserva 5 trigo y recibe 10 madera. Los totales de cada bien se conservan por separado y no hay asientos monetarios en el perfil sin tarifas ni costes. No asumir que cualquier transporte es gratuito. Ante interrupción, esperar o devolver carga neta a su titular según política aprobada; el testigo de retorno íntegro supone autorización de resolución y liberación de reservas. Disputa retiene custodia sin transferencias parciales; no se decide plazo ni coste. La repetición de confirmación es un snapshot esperado, no idempotencia ejecutada. No se prueba identidad de lotes, merma en trueque ni autenticación.

Crédito/impago: el perfil sólo admite contado en moneda pactada. Caja 60 acepta pedido de 30 a 2; 59 no. Falta de moneda, moneda distinta o solicitud de crédito sin ledger de deuda aprobado: no comprometer operación. Trueque no depende de moneda y no se convierte en crédito implícito. Un futuro modelo de impago deberá definir deuda/acreedor, vencimiento, incumplimiento y resolución con #41/#15 antes de añadirlo. No se simula solvencia infinita.

## Evidencia reproducible

Node v22.16.0 y Git 2.47.3. Copia aislada /tmp/dirau121d. Se cotejaron los seis blobs padre con los SHA registrados de #151/#161/#177; suite inicial 109/109. Comando final desde raíz de copia:

```sh
node --test docs/lab/fixtures/*.test.mjs
git hash-object docs/lab/fixtures/trade-121d.cases.json docs/lab/fixtures/trade-121d.test.mjs
```

La copia sólo contiene los cuatro tests trade-121a/b/c/d y sus fixtures. Resultado 145/145, 0 fallos/skip/TODO/cancelaciones; 109 anteriores +36 nuevas: esquema 1, vigencia 4, ventanas 4, claves 1, proveedor finito 3, conservación acumulada 1, trueque snapshots 9, guardas 7, caja 5, alternativas 1. Hashes locales 3f0d9d27a26f9b2ff0351ffa9f92546e82d5c14a y 9406fdb9462ca6aa910c1d8b76015cf985ab5a9b.

Tres mutaciones independientes en copias desechables: copiar todos los archivos de fixtures a directorio temporal, editar sólo trade-121d.cases.json y ejecutar node --test trade-121d.test.mjs allí.
- recurring.periods[1].stock = 50 en lugar de 20: 34/36, primero finite supplier 2027-02-28 y después marzo, salida 1.
- wood-arrived-only.after[1] = 10 y after[2] = 0: 35/36, fallo barter wood-arrived-only, salida 1; conserva madera global pero transfiere unilateralmente.
- cashCases credit-not-approved.accepted = true: 35/36, fallo cash credit-not-approved, salida 1.

git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main devuelve 128 (DNS). No checkout completo ni Node fijado 24.24.0 disponible; no regresiones MARKET/MEDIEVAL/#31 completas, motor, guardado/replay, integración, rollback o pruebas físicas. Sólo oráculos de aritmética/postcondiciones: no hay primer tick divergente real. CI-preview fuera de filtros por base apilada; no workflow manual, publicación, cambios en main, merge, aprobación de casillas ni inicio 121e.
