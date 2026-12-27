# 120b · Reserva y salida — preparación aislada

Refs #120 (120b exclusivamente), #115, #1, #56, #30, #31, AGENTS.md. G0 activa y dependencias sin aprobar. Base original b56a1930d3928a318f724306ed3e27e60bfc4a6b; base inmediata #140 63e4cc1037de45053085e4a0f4a7ea8b07797bbe. Main observada f7eac9daee7b17e9179a3fbe289a3d87c0975a97; desde base original los cambios son de empaquetado/maplab, sin solapes. Se revisaron 33 PR abiertas al declarar archivos en #120 (comentario 8122290057) y las nuevas #175/#177, 35 abiertas al retomar. No se rebasan ramas ajenas. Tres archivos nuevos exclusivos, sin modificar 120a ni #116/#119 ni producto. PR apilada sobre #140. CI-preview no se activa para esta base; no workflow manual ni publicación.

## Contratos candidatos y fronteras

- #116/#105: quoteKnownRoute usa únicamente referencias/observaciones autorizadas, fecha de informe, incertidumbre/ETA estimada. No consulta verdad material para decidir admisión pública; la observación antigua no certifica paso actual. bookCapacity/depart revalidan acceso por actor, mandato, celda/terminal, finalidad y fecha civil. allowed/denied/needs-resolution internos; publicar sólo vía #105. No definir política territorial aquí.
- #119 (#139/#141/#154/#155): posee catálogo, lotes, reserva y stock; #120 consume referencias, perfil de carga y recibos, mantiene cupos/flota/custodia de tránsito, nunca otro ledger de almacén. Conservar dueño, procedencia, versión y caducidad; #121 decide cambio de título explícito, #41/#121 obligación financiera. No cobrar ni entregar al salir. Contratos sin aprobar. #118/#117 consumen referencias; no se introduce inventario de misión. MARKET/MEDIEVAL y #101 son evidencia experimental, no código de producto reutilizado.
- Coordinación previa registrada en #116 (8122298111), #119 (8122295411), #121 (8122307126); sin confirmación final. Se lee handoff de #155 y preparación #161, sin importar sus ramas. #34/#35/#37/#40 son propietarios de reloj, comandos, persistencia y trazas; #120 no introduce otro scheduler.

## Oráculos antes de implementar

Fixture logistics-120b.cases.json v1, seed 120, fecha 2026-01-08; reutiliza las dos fixtures de 120a. Perfil sintético monobien de pescado, 1000 g equivalentes por kg según catálogo padre. No tratar los números como calibración histórica. Enteros no negativos para saldos, positivos para solicitudes materiales; validar cantidad, unidad y productos/sumas exactos, sin overflow. La capacidad se expresa en g equivalentes, no suma de kg y piezas.

Exportable = max(0, stock utilizable - reserva local - otras reservas - max(0, necesidad local - reserva local) - suelo). Reserva local de 20 con necesidad 30, otras reservas 10, stock 100 y suelo 20 da 40 kg exportables; también con reserva local 30. No descontar dos veces. Para un bien divisible en unidades enteras: min(pendiente, exportable, floor(min(flujo libre, carga útil libre, manipulación libre origen, manipulación libre destino)/loadG)); si no hay paso de vehículo disponible, cero. Flujo libre incluye reservas activas y cupo ya consumido del mismo intervalo compartido; no liberar al despachar. Las capacidades de terminal se suministran ya referidas al intervalo adecuado de salida/llegada; 120a-v2 comprueba la distinción temporal. El banco no agenda futuras disponibilidades. En perfiles reales validar también volumen, bulto indivisible, plazas, fecha y autoridad. No usar la expresión monobien como regla general multibien.

| Punto | Origen | Reservado | Tránsito | Destino | Pendiente sin despachar | Cupo held/used g eq | Flota held/comprometida |
| --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| Apertura | 100 | 0 | 0 | 0 | 90 | 0/0 | 0/0 |
| Reservado | 100 | 50 | 0 | 0 | 90 | 50000/0 | 1/0 |
| Salida | 50 | 0 | 50 | 0 | 40 | 0/50000 | 0/1 |
| Cancelación antes de salida (alternativa) | 100 | 0 | 0 | 0 | 90 | 0/0 | 0/0 |

Conservación física por bien: origen + tránsito + destino = 100 en este escenario sin producción ni merma. Reserva es subconjunto de origen. Pendiente significa aún no despachado; antes de salir hay 50 kg ya comprometidos y sólo 40 no comprometidos. El planificador debe deducir compromisos activos para no volver a reservar la misma demanda. No confundir despacho con cumplimiento por recepción; #121 mantiene cantidad entregada/pagada por separado. El campo transportHoldRefs es número de referencias de obligación, no dinero ni saldo; su conservación al salir es sólo un testigo de handoff. No se acredita un hold financiero real.

Fase 4 de #115: preparar todas las guardas y deltas de reserva de mercancía, cupos, flota, pasos, terminales y, si procede, obligación. Confirmación atómica por orquestador aprobado. Fase 5: revalidar lote, acceso, reserva propia y cupo/agenda; retirar exactamente las líneas reservadas por este envío y crear su custodia una vez. No exigir que la propia reserva vuelva a estar libre para retirarla, ni reutilizar reservas ajenas. Cancelación previa: liberar lo reservado por ID, sin añadir stock ni liberar consumos de otros envíos. No generar retorno automáticamente. Rechazo de preparación deja estado material sin cambios, y rechazo de revalidación deja compromisos previos referenciados al pedido en el instante de fallo; su liberación/expiración posterior requiere política acordada, no un huérfano. No definir transiciones de llegada o bloqueo en ruta (120c). Repetición mismo ID/payload conserva recibo; conflicto de payload no produce otro efecto. Validar rechazo frente al control al mismo tick, incluido RNG y eventos materiales, distinguiendo recibos y avance temporal. Estas pruebas de comandos todavía no se ejecutan.

Prioridad candidata para pedidos parciales autorizados: vital, estratégico, ordinario, luego fecha civil más antigua e ID por orden léxico estable, no orden de inserción. 30 vital + 30 estratégico + 50 ordinario con 50 de cupo -> 30,20,0. Empate vital b antiguo, a/z misma fecha -> b30,a20,z0. Dos órdenes de 20 y 30 pueden compartir una expedición si son compatibles; la prueba de reparto sólo evalúa cantidades, no acredita consolidación real de lotes, vehículo o titulares. Dos vehículos, dos pasos y cupo compartido 50: petición a20, b40 y c10 -> 20,30,0; dos salidas distintas consumen 2 vehículos y 2 pasos. No reset de cupo al partir. Si la prioridad final privilegia otra clase o distribuye proporcionalmente, cambiar versión y documentar las diferencias antes de implementar. Los contratos comerciales de cantidad exacta no se convierten en parciales de forma implícita (#121).

Paquete exacto multibien: 30 kg pescado y 4 herramientas (3000 g equivalentes por unidad) ocupan 42000 g. Cupo 42000 admite; 41999 rechaza todas las líneas. Si hay 4 herramientas y se piden 5, no se reserva el pescado aunque esté disponible. La fixture rechaza líneas repetidas en este perfil, no define una API global de normalización. Los snapshots sólo prueban datos agregados; la atomicidad real debe comprobar lotes, todos los recursos, obligaciones, recibos y RNG al ejecutar, incluida inyección de fallo después de preparar la primera línea. No ejecutado. Cero de capacidad, stock, paso o flota y fracción de unidad remanente se comprueban en la matriz monobien.

## Evidencia reproducible y límites

Node v22.16.0, Git 2.47.3. Se recuperó la copia aislada de la sesión anterior, se comprobó la rama todavía en la base fijada, y se repitió realmente:

    node --test docs/lab/fixtures/logistics-120a.test.mjs docs/lab/fixtures/logistics-120a.capacity-v2.test.mjs docs/lab/fixtures/logistics-120b.test.mjs

Observado 98/98, salida 0, sin fallos, skips, TODO ni cancelaciones: 56 de 120a repetidas, 42 nuevas (1 metadatos, 14 cantidades, 3 prioridades con orden inverso, 6 snapshots/cupos/salidas, 10 guardas, 6 paquetes, 2 testigos de observación y recibo). No primer fallo en original. No se ha avanzado un tick del motor. En particular las guardas y vistas se suministran, no se ejecuta autorización, rollback, idempotencia ni seguridad de proyección real.

Controles negativos repetidos en copia desechable de las fixtures JSON y test 120b; ejecutar node --test logistics-120b.test.mjs tras cada mutación:
1. Sustituir x.flowG-x.occupiedG,x.fleetG por x.flowG,x.fleetG. Observado 37/42, salida 1, primero quantity occupied-flow, después shared-remainder, fraction-of-unit, same interval departure does not release consumed quota y multiple departures use distinct vehicles and the remaining shared quota.
2. Restaurar original y sustituir valid?requested:{fish:0,tool:0} por requested. Observado 38/42, salida 1, primero exact bundle second-line-short, después capacity-short, wrong-unit, duplicate-line. Detecta postcondición parcial; no demuestra rollback real.
Se eliminaron las copias mutadas. Hashes locales con git hash-object (blobs de 120a coinciden con #140):
- logistics-120a.json: 52585fc72dcf6126222a40b932562f0e2353c8d7
- logistics-120a.test.mjs: df12d23c21a1e9643286e118a1aeaaabdfd89fc8
- logistics-120a.capacity-v2.json: 2a06c1b8dcfbf3c9d60eef69929efc82f36fcb4e
- logistics-120a.capacity-v2.test.mjs: 1fc2be5bbd379d6d11c3008bc6274c50df7f111d
- logistics-120b.cases.json: 33ff38b25e16aaa7c3f6cce656669c71aa41b2bd
- logistics-120b.test.mjs: c01e3fbc57887de685107cfb3330f3619afc2972

git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main terminó 128 (Could not resolve host: github.com). No checkout completo ni Node fijado 24.24.0 disponible. No ejecutadas regresión global #31, motor, integración #116/#119/#121, guardado/replay, MARKET/MEDIEVAL, navegador o móvil. No se afirma que la CI anterior de #140 acredite esta revisión. Repetir con toolchain y scheduler aprobados, y verificar casos reales de permisos, cupo y obligación, doble reserva, expedición duplicada, expiración y liberación atómica. No iniciar 120c–e ni aprobar casilla. Política de reserva propia/expiración, prioridad, parcialidad, tiempo de compromiso y fallo posterior quedan pendientes de revisión.
