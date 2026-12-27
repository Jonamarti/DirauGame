# 119d · Preparación de consumo y conservación

Refs #119, #115, #1, #56, #30, #31. G0 activa y #116/#12/#45/#46/#47 pendientes de aprobación; #101 es evidencia experimental. #139/#141/#154 abiertos en borrador, sin revisión. Base original main b56a1930d3928a318f724306ed3e27e60bfc4a6b; base inmediata #154 eb4aa41f4d3bd504a98db9c39e9a0b6145143321. Durante la preparación main avanzó a 21a083c2fee078b6aca3aad5da7bebb51b9214ce (#153). Comparación: un commit de visor cartográfico, cuatro rutas (ci/preview.mjs, ci/preview.test.mjs, prototype/maplab/check.mjs e index.html), sin solape; AGENTS.md, workflows, MARKET.md y MEDIEVAL.md conservan los mismos blobs. No rebasar ni modificar las ramas previas. La regresión aislada corresponde a la base apilada, no a la nueva main.

Revisadas 28 PR abiertas al asumir el encargo y sus rutas, sin solapes con los tres archivos nuevos; no modificar #138 ni el laboratorio actual, reglas 1–7, motor, UI o CI. Sólo preparación de 119d. No implementar #122 ni dar por aceptada la épica #119.

## Reutilización y propietarios

- MARKET.md y MEDIEVAL.md ya concilian saldos por bien. MEDIEVAL/feed separa consumo de hogares, compras, autoconsumo, déficit de oferta y renta; #101 documenta contrafactuales de ayuda y suministro. Reutilizar las responsabilidades y los balances, no trasladar sus coeficientes sintéticos, precios, caducidades de cierre mensual ni reglas de mercado a producto.
- #119 conserva un único ledger físico y entrega las líneas realmente consumidas, las cantidades disponibles y las causas de pérdida, con referencias a GoodId/catalogVersion/lotId/MovementId. #47 y #122 poseen necesidades y cobertura/efectos, #46 censo, #41/#121 presupuesto/pagos/obligaciones, #120 custodia en tránsito y recibos, #116 identidad/autoridad. #118 sólo guarda referencias a recetas, reservas y entregas. No crear un segundo mercado, stock, sistema de necesidades, política de autonomía ni cálculo de salarios.
- Consumir contratos de 119a (#139), 119b (#141) y recetas versionadas de 119c (#154) como candidatos; no importar ramas independientes de otros agentes. La entrega de métricas a #122 permite evaluar cobertura por horizonte sin repetir el débito de consumo. No certificar la viabilidad de 24 meses ni implementar sus consecuencias aquí.

## Contrato candidato y unidades

La fixture `../lab/fixtures/inventory-119d.cases.json` (seed119, v1) fija el blob del catálogo de 119a. Todos sus perfiles son independientes, no se suman entre sí. Usa pescado a 1000 kcal/200 g de proteína por kg y grano a 3000 kcal/100 g por kg, exactamente los coeficientes de 119a y #119. Son valores de juego de ensayo, no dietas ni recomendaciones humanas. Los bienes añadidos en 119c son incompletos y no se presume su perfil nutricional.

Entrada futura: referencia de necesidad/periodo, cohorte disjunta, operador, ubicación, fecha civil y unidad; líneas de consumo efectivamente confirmadas con GoodId, catálogo y procedencia, reserva autorizada si corresponde; referencias a presupuesto/entrega y autoridad. Salida de #119: cantidades realmente consumidas por bien, valores físicos (p.ej. kcal y gramos de proteína), stock físico/utilizable/libre y movimientos únicos con fecha/fase/causa; no modificar necesidades, saldos financieros ni población. El origen puede ser autoconsumo o suministro recibido, sin premiar o penalizar la procedencia en la métrica física. #47/#122 consumen esas cantidades, calculan cobertura y distinguen observación de previsión mediante #105. La fixture contrasta métricas de ejemplo, no fija el ReadModel final ni autoriza publicar causas materiales ocultas.

Cantidad por bien: entero no negativo en balance y positivo en operación, hasta 2^53-1 como candidato de #119a; validar también suma, producto y resultado. Nutrientes por unidad mínima, en kcal y gramos enteros de ensayo. No sumar kcal con proteína, kg heterogéneos como raciones equivalentes ni inferir nutrición de masa/carga. Para nutriente conocido con valor cero, cero; desconocido no equivale a cero, dato no aplicable no es alimento. No duplicar habitantes ni objetivos por pertenencia a grupos. Necesidad agregada de la fixture corresponde al periodo y población declarados externamente, no por día/persona. Cobertura de agua, vivienda, combustible, salud y dieta completa quedan en sus contratos propios.

Por nutriente n, usando líneas confirmadas:
    actual_n = sum(q_i * factor_i,n)
    deficit_n = max(0, requerido_n - actual_n)
    coberturaBp_n = floor(10000 * min(actual_n, requerido_n) / requerido_n)
Si requerido=0, cobertura no aplica (null), déficit0; conservar el valor actual, no dividir por cero. Productos y sumas exactos, BigInt intermedio local, validar rango antes de convertir. Redondear sólo cobertura visual en puntos básicos, no el consumo. No persistir BigInt sin formato #37.

| Ración de ensayo | kcal | Proteína g | Déficit kcal/g | Cobertura kcal/proteína (bp) |
| --- | ---: | ---: | --- | --- |
| 40 kg pescado + 40 kg grano | 160000 | 12000 | 0 / 0 | 10000 / 10000 |
| Sólo 40 kg grano | 120000 | 4000 | 40000 / 8000 | 7500 / 3333 |
| 60 kg grano | 180000 | 6000 | 0 / 6000 | 10000 / 5000 |
| Sin consumo | 0 | 0 | 160000 / 12000 | 0 / 0 |
| Demanda cero, consumo cero | 0 | 0 | 0 / 0 | null / null |

La meta de las primeras cuatro variantes es 160000 kcal y 12000 g; energía sobrante no cancela carencia de proteína. No colapsar las métricas en un indicador de salud ni asumir sustitución ilimitada.

## Separar restricción física y renta

Perfil reducido de una ración homogénea, con necesidad D, stock utilizable U ya descontado vencimiento, reserva ajena R, capacidad efectiva de distribución C en la misma unidad, precio entero positivo p y presupuesto autorizado B en unidades monetarias menores. Todos no negativos excepto p, R<=U. La cota sin restricción de renta es P=min(D,U-R,C). La cantidad bajo esas mismas condiciones y presupuesto es A=min(P,floor(B/p)). Para este contrafactual de un único bien y precio fijo: déficit físico=D-P, déficit por renta=P-A y déficit total=D-A. No aplicar esa descomposición sin más a mercados con sustitución, raciones heterogéneas o efectos de precio. A es cota matemática de un caso suministrado, no compra/consumo realizado ni cálculo de caja. El gasto A*p se concilia en #41/#121 cuando proceda, no aquí.

| Caso | D | U | B | P | A | Déficit físico | Déficit renta |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Renta limitada | 10 | 10 | 12 | 10 | 6 | 0 | 4 |
| Ayuda con oferta | 10 | 10 | 20 | 10 | 10 | 0 | 0 |
| Oferta limitada | 10 | 6 | 20 | 6 | 6 | 4 | 0 |
| Ambas restricciones | 10 | 6 | 8 | 6 | 4 | 4 | 2 |
| Ayuda sin stock (10 en tránsito) | 10 | 0 | 100 | 0 | 0 | 10 | 0 |
| Distribución sin capacidad | 10 | 10 | 20 | 0 | 0 | 10 | 0 |

Precio2 salvo caso de frontera precio3/presupuesto20: sólo6, gasto18. También reserva ajena7 deja3 disponibles, presupuesto cero, demanda cero. No sumar tránsito a oferta actual ni asumir que ayudas crean bienes. Distribución limitada se clasifica como acceso físico en esta fixture, no necesariamente escasez global; conservar la causa separada para #122.

## Protección local, caducidad y conciliación

Para un bien y ámbito de stock utilizable ya conciliado:
    libre = stock - reservaLocal - otrasReservas
    necesidadLocalNoReservada = max(0, necesidadLocal - reservaLocal)
    exportable = max(0, libre - necesidadLocalNoReservada - suelo)
    salida = min(pedidoPendiente, capacidadLibreEnUnidad, exportable)

Premisa: la reservaLocal protege la misma necesidad del mismo periodo; no restar la necesidad ya reservada otra vez. En fixture stock100, demanda local30, otras reservas10 y suelo20: con protección 0/20/30 el exportable es40 en los tres casos. Con reserva20, libre70, necesidad no reservada10; suelo20. Cupo0 => salida0 aunque exportable40; cupo15 =>15; pedido9 =>9. Stock cero o suelo que supera el disponible =>0, nunca negativos. Suelo protege exportaciones, no prohíbe consumo local autorizado en emergencia: stock20, otras reservas5, suelo20, necesidad12 => exportable0, consumo local12, cierre8, reserva ajena5 intacta. No libera reservas ajenas por emergencia de manera implícita. #120 consume la cantidad exportable y convierte cupo por catálogo, no reimplementa prioridades ni stock.

FEFO/caducidad reutiliza #139: fecha final excluida, desempate ordinal por ID, null al final, titular/mandato e inventario correctos; no consumir ni reservar lote vencido o ajeno. Banco de pescado A en 119a: apertura19, pérdida3 el 15/01, stock útil16, reservado2 y libre14; consumir8 por lot-a5 y lot-b3 deja físico8, libre6, reserva2 y titular B conserva6. Orden de inserción inverso conserva selección. Pérdida total: 5 kg que vencen dejan stock0, consumo0 y un solo movimiento causal. Repetir recibo de pérdida no autoriza nuevo débito. El banco de postcondiciones no ejecuta la idempotencia. Cada movimiento de consumo o pérdida se descuenta una sola vez; la retirada para consumo no vuelve a anotarse como una segunda salida física.

Proveedor finito de grano, sin consumo en destino ni pérdida en la variante: apertura20, dos salidas de10 (t1/t2), sus recepciones son posteriores (t2/t3). t3 sin stock y con pedido/cupo10 no sale nada; t4 producción suministrada5 permite salir5; t5 recibe5, destino25, tránsito0 y origen0. No se repone stock por pedir, comprar o cambiar de fecha. La ecuación origen+tránsito+destino conserva20+producción5. No se ejecutan recetas o transporte reales en el testigo.

Fases de #115 candidatas: llegada/merma/devolución2, producción primaria3, proteger demanda local y reservar/cupo4, salida5, transformación/consumo6, efectos7, publicación8. Validar disponibilidad y autoridad antes de confirmar; fecha efectiva de vencimiento antes del uso; si se atraviesan fechas, procesar vencimiento una sola vez por orden civil/fase/ID. La producción de fase6 no permite embarque retroactivo en fase5. Rechazo sin efecto material/RNG; todos los débitos, recibos y contrapartidas en sus dominios se preparan antes de commit indivisible. No decidir asignación global de hogares ni política de almacenamiento compartido aquí.

## Guardado, determinismo y límites de la evidencia

El checkpoint de datos de ensayo declara apertura10, consumo4 (MovementId eat-1), dos lotes que suman6, reserva2, libre4, residuo de merma3000, catálogo v1 y un ID procesado y otro pendiente. JSON round trip mantiene cantidades, referencias y residuo; JSON truncado da error de parseo. Invertir lotes conserva igualdad canónica por ID, cambiar una cantidad no. Duplicar el movimiento hace fallar unicidad y balance. No es SaveEnvelope, no demuestra recuperación de sesión, autorización, replay, cálculo de RNG ni orden real de eventos. Los siete contraejemplos de entrada son testigos de cantidad/unidad/referencia/no alimento, no rechazos de una API.

Al aprobar #35/#37/#38 y dependencias, adaptar el checkpoint y comandos a ScenarioFixture y SaveEnvelope reales. Comparar ejecución continua y restaurada, por fecha/tick/fase, con mismo catálogo, lotes y reservas, residuo, cola, recibos, eventos en orden, censo referenciado y RNG. Reenviar consumo y pérdida ya confirmados: mismo recibo sin nuevo efecto; mismo ID/carga distinta: conflicto. Inyectar error de autoridad/unidad/overflow/recibo y de una segunda línea de débito, comparar con control al mismo tick y comprobar que no se altera estado material ni RNG; distinguir recibo de rechazo y reloj común. Carga corrupta o versión desconocida: mantener sesión vigente salvo migración explícita aprobada. Registrar primer tick y causa divergente, no reanclar resultados. Integrar #120/#121 y #122 para consumo/entregas efectivos; no sustituir la prueba de motor por esta fixture.

Decisiones pendientes, sin fijarlas como reglas de producto:
1. Sustitución y asignación: con dos hogares que demandan 6 raciones cada uno y 10 disponibles, prioridad explícita puede repartir 6/4, reparto proporcional 5/5. Ambos conservan10 y dejan déficit2, pero efectos distributivos difieren. #47/#46/#122 y #35 deben acordar prioridad/consentimiento, redondeo por ID y contrafactual de renta. No decidir por orden de inserción.
2. Necesidad y suelo del mismo bien deben usar periodos y ámbito compatibles; si las necesidades protegidas ya incluyen todo o parte del suelo, evitar doble protección mediante política explícita. Banco considera suelo adicional. No se adelanta política de autonomía, apertura de graneros ni liberación de reservas de terceros.
3. Reserva caducada durante espera: preservar alternativas de #139/#141 (liberar completa o sólo parte afectada), sin crear mercancía; decidir reaprovisionamiento autorizado. No resolver residuo al dividir/cambiar titular, espacio compartido, crecimiento, unidad laboral ni perfiles modales pendientes de 119a–c.
4. Si el catálogo de un alimento carece de perfil de proteína, la métrica se marca desconocida, no déficit0 ni consumo proteico0 por defecto; comportamiento de publicación y agregación parcial con #47/#122. La fixture no incluye una dieta, un catálogo completo ni ese algoritmo.

## Evidencia reproducible

Node v22.16.0 y Git 2.47.3. `git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main` terminó 128 (Could not resolve host: github.com). Se reconstruyeron los seis archivos anteriores mediante contenido del conector, cotejando sus hashes; los dos nuevos se escribieron y probaron localmente. Copia aislada, no checkout completo. Ocho blobs locales con `git hash-object` coinciden con fetch GitHub del commit de pruebas 5ddf389cea3f792892b425be7bc1771a68360bb3:

| Archivo | Blob |
| --- | --- |
| inventory-119a.json | cfce5ba9415d562cf6d4defe8920931ea211972e |
| inventory-119a.test.mjs | f99dfb57f4be870f64f0df83f210a628a0fb08cb |
| inventory-119b.cases.json | 38dc5689f785980f5a0d5e784b7ea31f0e0d4d91 |
| inventory-119b.test.mjs | e209e79f251169804d45544b525f002ce6996460 |
| inventory-119c.cases.json | 2db2d747a001cae8586e47f4864da512a764430f |
| inventory-119c.test.mjs | ac2257d6f36770f09cedfc32c2c2d341486f5b09 |
| inventory-119d.cases.json | 347f6860430993ab86cfe5312a653bcd8d197e78 |
| inventory-119d.test.mjs | 37948f8468cafad611a438d320ad8800a639cafa |

Desde raíz de la copia aislada, ejecutado:
```sh
node --test docs/lab/fixtures/inventory-119a.test.mjs docs/lab/fixtures/inventory-119b.test.mjs docs/lab/fixtures/inventory-119c.test.mjs
node --test docs/lab/fixtures/inventory-119d.test.mjs
node --test docs/lab/fixtures/inventory-119a.test.mjs docs/lab/fixtures/inventory-119b.test.mjs docs/lab/fixtures/inventory-119c.test.mjs docs/lab/fixtures/inventory-119d.test.mjs
```
Observado 89/89 anteriores, 45/45 nuevas, conjunto 134/134, salida0, sin fallos, skips, TODO ni cancelaciones. Las nuevas incluyen 5 nutrición, 10 acceso, 8 exportación, 5 proveedor, 7 negativas y 10 comprobaciones de metadatos/conciliación/fronteras/guardado de datos. Duración TAP conjunta 329.04 ms en esta copia (no benchmark del motor). No hay primer tick divergente real: no se avanzó una sesión.

Control negativo real en copia desechable:
```sh
tmp=$(mktemp -d)
cp docs/lab/fixtures/inventory-119a.json docs/lab/fixtures/inventory-119d.cases.json docs/lab/fixtures/inventory-119d.test.mjs "$tmp/"
sed -i 's/free-unreservedNeed-q.floor/free-q.localNeed-q.floor/' "$tmp/inventory-119d.test.mjs"
node --test "$tmp/inventory-119d.test.mjs"
status=$?
rm -rf "$tmp"
test "$status" -eq 1
```
Esperado detectar doble deducción de la necesidad protegida; observado 40/45, 5 fallos esperados, salida1, primero `export witness: partly-protected`: exportable y shipment esperados40, observados20. Otros fallos: fully-protected, zero-capacity, capacity-bound, demand-bound. Blobs originales conservados. Mutación del testigo aritmético, no del motor.

Regresión económica MARKET/MEDIEVAL y global #31, motor, guardado/replay, navegador y móvil no ejecutados: checkout por DNS bloqueado y sólo Node22.16.0 instalado, no Node24.24.0 fijado. El avance de main #153 añade regresiones de cartografía/empaquetado no ejercidas aquí. Repetir `node --test prototype/cabinet/market.test.mjs`, `node --test --test-isolation=none prototype/cabinet/medieval.test.mjs` y verificador #31 con toolchain fijada, sobre SHA revisado. CI-preview conserva filtro PR main/dot/62-mobile-map-prototype y push main; esta PR apilada no coincide. Validate-engine manual no se solicita; no se modifica workflow, publicación ni permisos.

## Entrega candidata y estado

| Consumidor | Referencia candidata | Condición pendiente |
| --- | --- | --- |
| #120 | Good/unidad/carga/versión, stock utilizable, reserva/Movement y límite exportable de #139/#141/#119d | Handoff de lotes, cupos, merma y transacciones reales aprobados |
| #121 | Good/unidad/versión, titular, reserva y recibo físico; presupuesto/contrapartida externos | Atomicidad de recepción y liquidación, no pago implícito por consumir |
| #118 | RecipeId/version y materiales/reservas, #154 | Trabajo/espacio/autoridad y progreso con consumo confirmado, sin saldo propio |
| #122 | Consumo físico por necesidad/periodo/cohorte, cantidades por unidad y métricas de ensayo separadas de renta | #47/#46, datos observados #105, cobertura y efectos de desarrollo no implementados |

Las cuatro casillas disponen de entregas preparatorias (#139/#141/#154 y esta PR), no de implementación aprobada. No fusionar, retarget a main, cerrar #119 ni marcar casillas. No iniciar #122 ni otro encargo desde esta entrega.
