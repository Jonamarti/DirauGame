# 120a · Contrato candidato de red y carga (P0)

Refs #120, #115, #1, #56, #30, #31. Base main b56a1930d3928a318f724306ed3e27e60bfc4a6b. G0 activa. No API de producto, ni aceptación de 120a, ni ejecución de 120b–e. Sólo diseño y comprobaciones de datos sintéticos.

## Fronteras y reutilización

- #116 posee Cell/Settlement y acceso territorial; consumir IDs opacos, no copiar mapa, títulos ni población. PR #126 (889427bd71707a30eb98d4393203d7cd91aeed03) y handoff #137 (cc30923b289c3fc105ef3e856c5b7d1d160531b8), no aprobados. #120 posee conectividad modal, distinta de vecindad física; #108 reutilizará conectividad y #105 filtra observaciones.
- #119 posee catálogo, existencias, lotes y reservas; candidato inventory-119a.json en 3cb8fb8d8b7e3bc3ceed4f2964d9fbdefc346a4b, blob cfce5ba9415d562cf6d4defe8920931ea211972e. loadG/massG por unidad mínima; #120 custodia únicamente tránsito, no un segundo inventario. No importar ni editar ramas pendientes. Coordinación publicada en #116 y #119; confirmación pendiente.
- #34 reloj, #35 comandos/recibos, #37 guardado, #40 diagnóstico, #41/#121 obligación financiera, #46 censo. #118 y #121 consumidores; #122 cobertura; no fijar precios, IA ni reglas de población.
- MARKET.md y market.mjs: cupo compartido de terminal y contrapartes finitas; MEDIEVAL.md y medieval.mjs: bienes kg/l/unidades, balances y bloqueo sin importación; #101 evidencia parcial, #138 modifica este ensayo. prototype/ui-map/LAB.md: ruta Ría experimental, guion semanal sin inventario ni tránsito persistente. Reutilizar invariantes y casos, no copiar motores, reglas 1–7 ni constantes históricas. 21 PR abiertas revisadas por rutas antes de editar; no solape.

## Pseudotipos inmutables (no clases ni módulos)

| Registro | Campos candidatos y semántica |
| --- | --- |
| Route | routeId, originNodeId, destinationNodeId, orderedLegIds, profileVersion; camino continuo, referencia a nodos de transporte asociados a CellId/SettlementId de #116 |
| Leg | legId, fromNodeId, toNodeId, mode (land/river/sea), distanceM opcional, durationDays, calendarProfileId, direction, capacityPoolId, capacityProfileId, costProfileId, requiredAccessRefs; recorrido dirigido; celdas atravesadas y terminales explícitas |
| CapacityBooking | bookingId, shipmentId, legId, poolId, intervalId, from, until, occupiedLoadG, status (held/committed/released/expired), expiresAt, causalCommandId; cupo no equivale a mercancía |
| Shipment | shipmentId, operatorId, originInventoryId, destinationInventoryId, economicOwnerRef, physicalCustodianRef, lines (goodId, unit, quantity, lotRef, expiryRef), routeId, routeVersion, currentLegIndex, bookingRefs, reservationRefs, orderRef, createdAt, departureAt, eta, status; custodia tránsito sólo desde salida efectiva hasta recepción/pérdida/retorno |
| SupplyOrder | orderId, operatorId, origin/destination refs, lines (goodId, unit, targetPerPeriod, remaining), priorityClass, policyVersion, periodId, createdAt, dueAt, status; referencia a obligación comercial si existe, no duplicarla |

IDs persistentes, opacos, no reutilizar; referencias válidas, sin duplicados de identidad; arrays de ruta ordenados, conjuntos canónicos por ID, no ordenar semánticamente los tramos. Estados candidatos Shipment: queued/reserved, departed/in_transit, arrived/partially_delivered, blocked/waiting, rerouted, returning/returned, lost/cancelled. La máquina y transiciones pertenecen a 120b/c, recurrencia a 120d. No modelar un objeto por vehículo/persona; capacidades agregadas por modo/época y perfiles versionados de mantenimiento/temporada.

## Dimensiones, tiempo, cupos y coste

Carga en kg equivalentes, representación candidata en gramos equivalentes enteros (1000 g = 1 kg); no sumar litros/piezas/kg ni confundir masa física con ocupación. Cantidad de bien entera en unidad mínima #119; operación >0, balance >=0. Propuesta: loadG por unidad como referencia de catálogo; por modo un factor racional positivo explícito, sin factor en fixture (1:1). Multiplicar con aritmética exacta, rechazar producto/suma > MAX_SAFE_INTEGER en perfil de ensayo, no redondear a kg antes de comparar. Personas enteras referenciadas a #46; peso/cupo equivalente por perfil, sin convertir personas en stock ni duplicar equipo inventariado. Volumen y plazas pueden imponer restricciones adicionales independientes, nunca sumarlas directamente al peso. Si se usa coeficiente fraccionario, techo conservador a g; queda por acordar dónde se aplica. No fijar coeficientes reales.

Ejemplo 3 l salmuera a 1500 g/l + 2 herramientas a 3000 g/pieza = 10500 g equivalentes, no 5 kg ni 8600 g de masa física; excede un cupo de 10 kg. Estos coeficientes coinciden con el candidato #119, son sintéticos.

Cupo 50 kg/intervalo = 50000 g. Pool compartido suma ambos sentidos, 30+30=60 rechaza, 30+20=50 admite. Perfil separado explícito: 50 kg por dirección, no 50 repartidos; misma dirección 30+21 rechaza. Sumar reservas activas/ocupadas una vez por pool e intervalo; no reservar retorno automáticamente; intervalo siguiente tiene cupo propio. Calendario civil [from,until), capacidad entera no negativa; 0 cierra nuevas reservas positivas. Propuesta de cuota de embarque por intervalo (no flota simultánea ni liberación retroactiva del cupo consumido). Reserva held expira en fecha civil explícita antes de comprometerse; liberación/cancelación previa a salida devuelve cupo, un cupo ya consumido no se devuelve por recarga o llegada. Booking ocupa una vez, sin doble conteo held/committed. No implementar transiciones aquí.

Duración estrictamente positiva; distancia en metros enteros positivos si se conoce. Perfil de ensayo días civiles enteros; transbordo >=0 explícito, entre terminales compatibles, nunca teletransporte. A→B 7 días + transbordo 1 + B→C 2 = 10; costes 2+3=5 unidades monetarias menores de ensayo por envío/tramo, no tarifa histórica. Fecha de salida más duración y esperas produce ETA candidata; sólo ejecución futura puede confirmar llegada, nunca antes de completarse todos los tramos. Cruce de fechas por scheduler #34, no reloj real; no equiparar 4 semanas a un mes. Coste no negativo exacto, moneda/versión y base de tarifa explícitas (fijo, por carga, distancia, transbordo); obligación y liquidación una sola vez vía #41/#121, no caja de #120.

## Acceso, fases y límites

Material: #116 territorialAccess por celda, actor CommunityId, purpose=passage y fecha civil. Operador no equivale a comunidad; resolver delegación/autoridad por contrato. allowed/denied/needs-resolution internos; no deducir permiso de ausencia de registros. Revalidar en ejecución por tramo, incluidos nodos intermedios/puerto y calendario; autorización no implica cupo ni mercancía. No exponer causa, ruta oculta, ID ni coste real a jugador/IA; quoteKnownRoute futuro sólo con observaciones autorizadas de #105, sin consulta material pública. #120b define admisión/efecto. Sin UI.

Fases candidatas #115: comandos 1, llegada/merma/devolución 2, producción 3, reserva/cupo 4, salida 5, consumo 6, efectos 7, publicación 8. Preparar transacciones multi-dominio mediante orquestador; fallo sin mutación material/RNG, sin cupo fantasma, duplicado exacto retorna recibo previo. #119 reserve/release/withdraw/receive conserva lotes, titular y FEFO; #120 conserva referencias y cantidad en tránsito, sin alta anticipada de destino. Guardado futuro en SaveEnvelope #37 con versiones, agenda, reservas, estado de tramo, IDs/recibos/cola, no formato paralelo. Trazas #40 por fecha/fase/ID y causa; primera divergencia por orden de ejecución. No ejecutar ni acreditar este protocolo en 120a.

## Decisiones para revisar, no consolidadas

- Cuota de embarque vs ocupación simultánea: con 50 kg ya embarcados en viaje de dos intervalos, al siguiente una nueva carga de 50 cabe bajo cuota por intervalo, no bajo flota simultánea. Propuesta primera como capacidad de flujo; si modo requiere flota, restricción adicional versionada. Revisión #120/#34.
- Factor modal y redondeo: dos líneas de 1 unidad con 1/2 g equivalente por unidad ocupan 2 g si se redondea por línea, 1 g si por carga. Fixture sólo coeficientes enteros; no fijar resultado para fracciones hasta acuerdo #119/#120.
- Permiso de paso comercial y celdas intermedias/puertos: solicitar confirmación #116; política de vacío/conflictos permanece pendiente, no establecer permiso por defecto. Coste, expiración exacta ante coincidencia de fase, ocupación de terminal/transbordo y escala temporal de producto requieren #34/#35/#41. Mantener perfiles y semánticas versionados. No imponer valores de fixture al juego.

## Evidencia local y reproducibilidad

Fixture logistics-120a.json, versión 1, seed 120. Testigos de datos, no ScenarioFixture aprobada ni motor. Node v22.16.0, Git 2.47.3. Comandos ejecutados desde copia aislada:

`node --test docs/lab/fixtures/logistics-120a.test.mjs`

Esperado 24/24; observado 24/24, salida 0, sin fallos, skips, TODO ni cancelaciones: 1 integridad, 6 cupo, 8 conversiones, 5 rutas, 4 límites de vigencia. No primer fallo en original. Casos inválidos concretos, no validador general. No se ejecutan reservas, permisos materiales, estados de shipment, liquidación, personas, guardado ni replay.

Control negativo real en copia desechable: sustituir la expresión `c.direction==='shared'?l.capacityPoolId:id` por `id` en el test, ejecutar node --test sobre copia y eliminarla. Esperado detectar doble cupo por sentido; observado 23/24, salida 1, primer fallo capacity opposite-30-30. Es mutación del oráculo, no del motor.

`git hash-object docs/lab/fixtures/logistics-120a*` cotejado con blobs GitHub en commit de pruebas cf0b56630fcdf80d5c05d2ac17e8125ba3820ac7: JSON 52585fc72dcf6126222a40b932562f0e2353c8d7, test df12d23c21a1e9643286e118a1aeaaabdfd89fc8.

`git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main` falló por DNS (Could not resolve host). No checkout completo ni Node 24.24.0 disponible en entorno local. Regresión global #31, MARKET/MEDIEVAL, headless y navegador no ejecutados localmente. Tras autorización y toolchain fijada, repetir `npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund`, `node prototype/g1-validation/verify.mjs --headless-only`, modo completo según README, y `node --test ci/preview.test.mjs` en SHA final revisado. No afirmar 183/183. CI-preview automático de PR a main puede ejecutar unit/browser Linux estándar, sin Pages; validate-engine manual no se invoca. No cambiar workflow ni publicar. La nueva prueba aislada no está necesariamente incluida en CI-preview.

Handoff candidato a 120b–e y #118/#121/#122: tipos, cupo y conversión, tiempos/permiso/coste, custodia y límites de observación. Integración bloqueada por puertas y contratos; ningún criterio de producto aprobado.
