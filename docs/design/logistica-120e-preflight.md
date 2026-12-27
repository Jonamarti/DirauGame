# 120e · Handoff y QA — preparación aislada

Refs #120 (120e exclusivamente), #115, #1, #56, #30, #31, AGENTS.md. G0 activa y dependencias sin aprobar. Base inmediata #184 0f816816213bdd4cedf740d5e06598c5723f649c; base original b56a1930d3928a318f724306ed3e27e60bfc4a6b. Main observada 6fe4659f7046eb05ab29d89a87233ae1c59869c6: cambios de empaquetado/maplab y tres archivos de #118a, sin solapes. Lista actual de PR revisada; nuevas #185/#186/#184 y rutas de #152 comprobadas respecto de la revisión anterior. Declaración previa #120 comentario 8123497607. Tres archivos nuevos, no modificar 120a–d ni archivos ajenos. PR apilada; CI-preview no se activa para esta base y no se invoca workflow manual. No publicación, merge ni aprobación de casillas.

## Contratos de entrega candidatos (no API ejecutable)

Los nombres son operaciones lógicas del plan #115, no clases ni firmas TypeScript aprobadas. Todas las escrituras materiales pasan por el futuro orquestador y CommandEnvelope #35. El estado se consulta mediante snapshots inmutables y las vistas autorizadas de #105.

| Operación / contrato | Entrada y salida candidata | Propiedad y restricción |
| --- | --- | --- |
| quoteKnownRoute | actor/mandato, referencias conocidas de origen/destino, modo y fecha; devuelve referencia de ruta observada, perfil/fecha de informe, ETA estimada o desconocida, incertidumbre | #105 autoriza observaciones; #120 no consulta stock oculto ni devuelve conectividad material no observada |
| bookCapacity / agenda | orden/periodo, líneas con GoodId/unidad/versión, ruta, fecha, recursos y referencias de reserva; devuelve bookingId y recibo de compromiso o rechazo interno | #120 cupo de flujo/paso/flota/terminal; #119 reserva física; #41/#121 obligación si procede; preparar todo o nada |
| depart | bookingId, autoridad, fecha, referencias de lote/reserva; devuelve shipmentId, hecho de salida y carga acreditada | #119 retira una vez y #120 asume custodia en la misma transacción; no alta en destino ni cobro por salida en el perfil |
| advanceTransit | evento debido con fecha, tramo/ejecución y causa; devuelve efectos internos de tramo, espera, bloqueo, pérdida o retorno | #34 agenda común; #120 conserva posición/custodia y pérdida única; #116 valida acceso, #105 filtra publicación |
| deliver / return | shipmentId, hecho de recepción, destino autorizado, líneas netas y referencias de obligación | #120 baja custodia y #119 recibe neto atómicamente, con liquidación #41/#121 si procede; hecho único, no repetir merma ni cobro |
| shipment / agenda snapshot | estado interno por ID y, por separado, vista pública basada en observaciones autorizadas | #120 posee cantidades en tránsito y agenda; no stock paralelo ni permisos calculados localmente |

IDs opacos y persistentes; líneas conservan GoodId/catalogVersion/unidad, lote de origen, titular, procedencia/fecha, caducidad; carga en gramos equivalentes no es cantidad de bien. Recibo físico candidato: receiptId, physicalFact estable, shipmentId, orderRef, legRef/ejecución, lineRef, cantidad enviada, pérdida atribuida, cantidad neta, fecha efectiva, destino, causa y referencias de titularidad. El recibo de prueba incluye 50 enviados, 5 perdidos, 45 netos; no prueba un decoder general, firma, unicidad global o recepción real. Un recibo parcial de un envío con carga restante, varios lotes, venta con cambio de titular y pérdidas totales requieren la semántica aprobada; no confundir parcialmente entregado terminal por merma con entrega fraccionada.

Consumidores: #118 recibe reservas/agenda, shipmentId y recibo neto, no progreso por ETA ni otro censo (#46); #121 recibe hecho físico único y referencias de obligación, nunca paga por estimación; #122 recibe cantidades despachadas/en tránsito/recibidas/perdidas y pendientes, horizontes y confianza de estimación, no stock utilizable anticipado ni stock oculto del proveedor. #108 puede consumir conectividad y calendario/cupos por referencia para mensajes, con perfil explícito pendiente y recepción observada por #105; no otro grafo. Coordinación publicada en #118 (8123508393), #121 (8123509060), #122 (8123509639), #105 (8123510218), #119 (8123510707), #108 (8123511355); no presupone aprobación.

## Revisión transversal de candidatos

- #116a #126 a 889427bd71707a30eb98d4393203d7cd91aeed03: territorialAccess por celda/CommunityId/propósito/fecha, vecindad física distinta de transporte. Confirmar traducción de operador y mandato, permiso de terminal y revalidación; no asumir acceso por silencio. #105 separa vista conocida de verdad material.
- #119a #139 a b28568e5c58f67d849a726a5afa40c439f123d0e y #155: unidad mínima, loadG base sintético, reserva no es retirada, neto y LossCarry de tránsito de #120. Pendientes: perímetro del residuo, factor modal/redondeo, caducidad y personas/equipaje; no se consolidan aquí.
- #121c #177 a 728c86c01b83a29738228970545b9227d797f7c5 y #121d #180 a da5d72bf8d3fd89ffe82cf1482c71af5036d2161: una obligación y un hecho físico, liquidación fase 2 y no repetir en fase 7; bookedG comercial activo no equivale a uso histórico de infraestructura. Referenciar periodo de #120 sin segunda agenda; los límites comerciales prevalecen para arrastre y parcialidad. Pendiente acordar costes de fallo/retorno y cobro por varias recepciones.
- #118a en main observada: proyecto guarda referencias a #120, permiso de llegada física no equivale a autorización de construcción. No acreditar recursos ni personas antes de recibos de propietarios. La preparación de #118 no desbloquea #120.
- #185 (MIL-01a) a a30f04ef42fd257b4dc2a431a4135f0244fe6640 propone calendario multirresolución y clave at/phase/sequence/id. Las fases civiles 2/4/5 de #115 son un perfil testigo, no equivalencia de secuencia con el futuro reloj. Resolver mapeo de fases, instante de llegada, vencimiento y cierres con #34/#35/#56/#162 antes de integrar; no crear un segundo reloj ni modificar el candidato militar.
- #120a–d conservan casos independientes; #120b/c/d no prueban reservas reales, permiso, rollback, idempotencia, búsqueda de rutas ni ejecución de scheduler. El nuevo lector sólo reproduce deltas suministrados. MARKET/MEDIEVAL y #101 aportan invariantes, no tránsito persistente. El escenario de 24 meses de #115/#122 requiere producción, consumo, población, rutas y recepción reales y sigue no ejecutado.

## Oráculos de QA

Seed 120, fixture v1. Tres cintas de eventos: normal, bloqueo con retorno y cancelación previa. Estados de un solo bien (pescado kg enteros) y dos pools temporales de 50000 g equivalentes cada uno; guardas de flota/pasos/terminal se heredan como requisitos de 120a-v2/b/d, no se simulan en el lector. Los deltas están escritos en JSON y los estados esperados se declaran por separado; el lector suma deltas, compara antes/después, verifica orden por fecha/fase/ID y conserva hechos procesados. No genera eventos ni ejecuta órdenes de logística. El sobre JSON de ensayo sólo contiene versión, seed, frame, eventos ya procesados y pendientes; no es SaveEnvelope #37, ni almacén persistente, ni prueba de recarga del producto. RNG=7 es testigo constante, no RNG real. No se modela estado geográfico en la cinta. El retorno es alternativa autorizada de 120c con cupo en otro intervalo, no política universal.

| Punto | Origen | Tránsito | Destino | Pérdida | Cupo ida held/used g | Cupo retorno held/used g |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| Reserva | 100 | 0 | 0 | 0 | 50000/0 | 0/0 |
| t1 salida | 50 | 50 | 0 | 0 | 0/50000 | 0/0 |
| Merma y espera | 50 | 45 | 0 | 5 | 0/50000 | 0/0 |
| Recepción normal t2 | 50 | 0 | 45 | 5 | 0/50000 | 0/0 |
| Reserva de retorno (alternativa) | 50 | 45 | 0 | 5 | 0/50000 | 45000/0 |
| Retorno recibido (alternativa) | 95 | 0 | 0 | 5 | 0/50000 | 0/45000 |
| Cancelación previa (alternativa) | 100 | 0 | 0 | 0 | 0/0 | 0/0 |

Conservar cantidades por bien, reservas como subconjuntos, cupo held + used por pool/intervalo <= límite; no recuperar cuota consumida. Caso mixto del banco padre 120c concilia 30 kg pescado y 4 herramientas por unidad, no suma kg/piezas; poolCases contrasta pescado y madera en ambas direcciones con conversión de 120d. No demuestra ocupación simultánea ni agenda de vehículos. Comparar cinta continua con JSON round-trip en siete cortes: tras reserva/salida/pérdida, durante bloqueo y retorno, antes de cancelar. Repetir último evento procesado mantiene frame; mismo ID/payload cambiado y otro ID para exposición consumida se rechazan en el lector. Primera divergencia causal testigo: 03-loss, 2026-01-15, fase 2, aunque evento final sea igual; comparar valores estructurales, no orden de claves. No hay tick divergente real del motor.

No interferencia sintética: ambos mundos tienen mismo informe recibido 08/01, ruta material abierta/cerrada y stock oculto 100/0. El 18/01 la consulta y admisión conocida son iguales, ETA informada 7 días e incertidumbre true (umbral de antigüedad de 7 días sólo del banco, no política aprobada). Un informe observado 19/01 y recibido 20/01 cambia sólo la vista del actor A; B sigue unknown. No divulgar IDs internos, cantidades ocultas ni inferir unknown=0. El comparador recibe mundos de prueba para contrastar salidas; producto debe recibir sólo KnowledgeState autorizado. El predicado de admisión conocida no autoriza la salida material: #116, #119 y #120 deben revalidarla al actuar. No se prueba control de acceso, tiempos de respuesta, tamaño de mensajes ni otros canales laterales del producto.

## Protocolo pendiente de integración

Tras aprobar puertas y contratos: adaptar fixtures al ScenarioFixture/SaveEnvelope del núcleo, comandos reales y scheduler #34/#35; verificar las nueve instantáneas y cada evento contra los dominios reales, incluidos lotes/propietarios, ubicación, flota/terminales, obligaciones, recibos, RNG y permisos. Guardar después de t1, bloqueo y retorno; restaurar cola/IDs/merma/ocupación, comparar trazas y vistas por actor con ejecución continua, reenvíos y corrupción de guardado sin pisar partida. Ejecutar controles mutados sobre implementación real, localizar primera divergencia causal #40 y verificar #31 con toolchain fijada, regresiones MARKET/MEDIEVAL y escenario conjunto 24 meses #115/#122. Separar pruebas aisladas y evidencia de producto. No marcar aceptación por los oráculos de este banco.

## Evidencia reproducible

Copia aislada /tmp/dirau120e. Node v22.16.0, Git 2.47.3. Se copiaron los diez archivos de 120a–d de /tmp/dirau120d, cotejados con el árbol de #184 (86cef143f429eb30274895353abfba813970ff08). Regresión inicial ejecutada: 218/218. Desde la raíz de la copia que contiene sólo las fixtures logísticas 120a–e:

    node --test docs/lab/fixtures/*.test.mjs
    git hash-object docs/lab/fixtures/logistics-120e*

Observado 248/248, salida 0, sin fallos, skips, TODO ni cancelaciones: 218 anteriores + 30 nuevas (1 padre, 9 invariantes, 3 cintas continuas, 7 checkpoints, 2 identidad/divergencia, 4 cupos, 3 conocimiento, 1 recibo). Blobs nuevos locales: JSON 16b7b6c17c89d37205f3375fd838a5f4d6d911ab, test bbd991d7e23b09d228d175033d25e38c0307b5d3. No se ejecutó motor; el tiempo TAP no es benchmark.

Cinco controles negativos realmente ejecutados en directorios temporales independientes: copiar todos los JSON logísticos y el test 120e, mutar sólo la copia, ejecutar node --test logistics-120e.test.mjs y borrar la copia. Todos salida 1:
- Entrega instantánea: delta de 02-depart, cambiar índice 1 a 0 e índice 2 a 50. 21/30, 9 fallos; primero continuous tape normal, 02-depart after (tránsito esperado 50 observado 0, destino esperado 0 observado 50).
- Duplicar cupo: reemplazar const k=(p.direction==='shared'?'lane':leg)+'/'+interval; por const k=leg+'/'+interval;. 29/30, primero y único pool shared-over (admisión indebida).
- Merma doble: delta de 03-loss, cambiar índice 1 a -10 e índice 3 a 10. 21/30, 9 fallos; primero continuous tape normal, 03-loss after (tránsito esperado 45 observado 40; pérdida 5 vs 10).
- Cancelación no libera: delta de 02-cancel todo cero y snapshot cancelled igual a held. 28/30, primero continuous tape cancel-before-departure, falla la liberación de reserva/cupo; también checkpoint.
- Filtración: añadir hiddenStock:world.hidden.supplierStock a resultado conocido de quote. 28/30, primero two worlds: equal quote and admission before received report; también after authorized report only the informed actor sees a difference. Los originales conservan sus hashes. Son mutaciones de testigos/lector, no pruebas contra producto.

git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main devolvió 128 (Could not resolve host: github.com). No checkout íntegro ni Node 24.24.0 disponible. No se ejecutaron #31 global, MARKET/MEDIEVAL, navegador/móvil, motor, persistencia real, simulación 24 meses ni integración con otras ramas. La suite local no certifica el SHA de main ni CI. G0 y contratos pendientes, cinco casillas con preparación candidata, no aprobadas. Mantener PR apilada para revisión, no fusionar, cerrar ni marcar casillas.
