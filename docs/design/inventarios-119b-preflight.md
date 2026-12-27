# 119b · Preparación de stocks y reservas (sin motor)

Refs #119, #115, #1, #56, #30, #31. G0 activa y #116/#12/#45/#46/#47 pendientes de aprobación. #101 es evidencia experimental. #139 (119a) permanece en borrador, sin revisiones. Base main b56a1930d3928a318f724306ed3e27e60bfc4a6b; base inmediata #139 b28568e5c58f67d849a726a5afa40c439f123d0e. PR apilada para consumir la misma fixture de catálogo, sin modificarla. Revisadas 22 PR abiertas y sus rutas al asumir el encargo: sin solapes con los tres archivos nuevos. No se toca #138, MARKET/MEDIEVAL, ni reglas 1–7.

## Alcance y dependencias

Reutilizar propuesta 119a: #119 posee catálogo, lotes, stock y reservas; #120 custodia tránsito y cupo; #121 obligaciones comerciales y #41 caja; #35 comandos, autoridad, recibos e idempotencia; #37 persistencia; #116 identidad/ubicación y derechos. #118 sólo mantiene referencias de reservas y cargas, no otro saldo. No crear un nuevo ledger, API ejecutable, motor de transporte ni esquema de guardado. No adelantar 119c/d. Los nombres de operaciones y de motivos de rechazo son candidatos, no formato de producto.

`../lab/fixtures/inventory-119b.cases.json` es un banco independiente de snapshots y oráculos seed 119 v1; fija el blob del catálogo de 119a y reutiliza sus referencias y testigos de lotes caducados y de otro dueño. No agrega los 100 kg de grain-100 al stock de 119a: son escenarios distintos. Los snapshots agregados de la variante de grano no son un SaveEnvelope ni un ScenarioFixture ejecutable. Los cambios se declaran como entradas y postcondiciones; no se ejecutan comandos ni se simula el tránsito.

Unidades: kg enteros de grain y piezas enteras de tool, sin sumarlos; cantidades materiales positivas y saldos no negativos, rango candidato de 119a de enteros seguros hasta 2^53−1. Validar también sumas y productos exactos antes del commit; sin redondeo en estos casos. Fecha civil efectiva y vencimiento exclusivo según 119a/#34. La reserva no es consumo. Si la caducidad ocurre antes de retirar, revalidar y no servir lote caducado; el tratamiento de la parte restante de una reserva sigue pendiente. No asignar mercancía ajena por compartir custodio.

## Oráculos de stock y reserva

Las siete variantes positivas comparan pares de snapshots independientes. Stock libre = físico utilizable − reservado; 0 <= reservado <= stock por lote y ámbito. Para el escenario principal de grano sin pérdida, stock origen + tránsito + stock destino = 100. No sumar reservas a la cantidad física.

| Caso | Origen físico | Reservado | Libre | Tránsito | Destino |
| --- | ---: | ---: | ---: | ---: | ---: |
| Apertura | 100 | 0 | 100 | 0 | 0 |
| Reservar R=30 | 100 | 30 | 70 | 0 | 0 |
| Repetir R | 100 | 30 | 70 | 0 | 0 |
| Reservar los 70 libres con otro ID | 100 | 100 | 0 | 0 | 0 |
| Retirar R completo para envío | 70 | 0 | 70 | 30 | 0 |
| Recibir sin pérdidas en fecha posterior | 70 | 0 | 70 | 0 | 30 |
| Cancelar R antes de partir (rama independiente) | 100 | 0 | 100 | 0 | 0 |
| Retirar sólo 10 de R (rama independiente) | 90 | 20 | 70 | 10 | 0 |

Rechazos esperados desde el snapshot held (salvo testigos específicos de catálogo): reservar 71 o retirar 71 sin reserva con sólo 70 libres; retirar 31 contra R=30; negativo, cero, fracción, cantidad fuera de rango y unidad incorrecta; reservar lote que vence el 15/01 o lote de otro dueño. El banco verifica que las entradas tienen esas propiedades, no que un decoder o una API las rechaza. Repetir comando admitido con mismo ID/payload conserva recibo y no produce otro efecto; otro payload con el mismo ID debe producir conflicto sin alterar material ni RNG. Se comprueban las entradas distintas y el oráculo declarado; no se ejecuta idempotencia real.

Balance independiente: apertura100, producción20 (fase 3), salida40 (fase 5), consumo30 (fase 6), cierre50. Tras cada fase el stock es 120,80,50; tránsito40, destino0. Global físico al cierre 90 = 100+20−30. Producción y consumo son flujos suministrados por fixture, no fórmulas de 119c/d. Un mismo movimiento se clasifica una sola vez; la salida no se registra también como consumo.

Transferencia multibien: grano100 kg con 30 reservados, 4 herramientas. Solicitar 30 kg contra R y 5 piezas libres. Primera línea factible, segunda no. Postcondición de rechazo: ambos stocks, reservas, tránsito y destino exactamente iguales a antes. En el motor comprobar también lotes, cupos, obligaciones, eventos materiales y RNG; no basta con el total agregado. Caso de overflow: stock 9007199254740991 y recepción 1, entradas individuales dentro de rango, suma exacta 9007199254740992 fuera de rango candidato; no permitir wrap, redondeo ni commit parcial.

## Handoff y protocolo pendiente

En salida t1 (fase 5), el orquestador prepara y confirma conjuntamente retiro y custodia de #120, sin doble stock. En llegada posterior t2 (fase 2), recepción y baja de tránsito forman una transacción; si procede se añade liquidación #121/#41. Conservar en línea GoodId, unidad, versión, sourceLotId, fecha de origen, caducidad y ownerId; custodia store-a -> shipment-1 -> store-b. La fixture no incluye merma ni transferencia de título; no exige que un transporte comercial conserve siempre el titular, sino que cualquier cambio sea explícito y autorizado. No registrar recepción por adelantado. No fijar orden de cambios simultáneos antes de aprobar scheduler y #35.

Para #120a se ha respondido en #119 que loadG de 119a es el factor base sintético por unidad; perfiles por modo, redondeo de línea/carga, personas y equipaje quedan por acordar. La reserva/retirada no presupone cupo suficiente ni derecho territorial. #121 y #118 consumen referencias de reserva y entrega, sin acceso de escritura al ledger. No se declara acuerdo entre responsables. No se modifica la rama de otro agente.

Al aprobar dependencias: adaptar a los contratos de #35/#37/#38, repetir los casos contra las operaciones reales de #119 y #120. Comparar por fase estado físico, reservas/IDs, recibos, eventos, RNG y ausencia de efectos parciales ante errores. Verificar expiración de una reserva activa según política aprobada (liberar toda o sólo asignación caducada), y repetir comandos y recibos después de guardar/restaurar. Inyectar fallo en segunda línea después de preparar la primera; verificar que no hay efecto, incluida ocupación de transporte. Comparar con el control sin orden al mismo tick, distinguiendo recibos y avance del reloj del estado material. Estos checks quedan not-exercised; la evidencia de datos no los aprueba.

## Evidencia reproducible

Entorno local Node v22.16.0 y Git 2.47.3. Comando `git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main` terminó 128 (Could not resolve host: github.com). Se reconstruyeron los dos archivos de 119a y se añadieron los dos de 119b en una copia aislada; no checkout completo. Los cuatro blobs locales obtenidos con `git hash-object` coinciden con fetch GitHub del commit de pruebas 21cbff0a4a5a6aef591fbd22c4b336c93a6b15c0:

| Archivo | Blob |
| --- | --- |
| inventory-119a.json | cfce5ba9415d562cf6d4defe8920931ea211972e |
| inventory-119a.test.mjs | f99dfb57f4be870f64f0df83f210a628a0fb08cb |
| inventory-119b.cases.json | 38dc5689f785980f5a0d5e784b7ea31f0e0d4d91 |
| inventory-119b.test.mjs | e209e79f251169804d45544b525f002ce6996460 |

Desde la raíz de la copia aislada, se ejecutó:
```sh
node --test docs/lab/fixtures/inventory-119a.test.mjs docs/lab/fixtures/inventory-119b.test.mjs
```
Observado 48/48, salida 0, sin fallos, skips, TODO ni cancelaciones (duración TAP 114.05 ms, no benchmark). 23 de 119a repetidas y 25 nuevas: 2 metadatos/conciliación, 7 pares de snapshots, 10 contraejemplos y 6 comprobaciones de identidad, balance, handoff, atomicidad, overflow y estado pendiente. No se ejecutó ningún tick del motor; no hay primer tick divergente real.

Control negativo real, en copia desechable:
```sh
tmp=$(mktemp -d)
cp docs/lab/fixtures/inventory-119a.json docs/lab/fixtures/inventory-119b.cases.json docs/lab/fixtures/inventory-119b.test.mjs "$tmp/"
node --input-type=module - "$tmp/inventory-119b.cases.json" <<'JS'
import {readFileSync,writeFileSync} from 'node:fs';
const p=process.argv[2]; const x=JSON.parse(readFileSync(p)); x.atomic.expectedAfter.grain.stock=70; writeFileSync(p,JSON.stringify(x));
JS
node --test "$tmp/inventory-119b.test.mjs"
status=$?
rm -rf "$tmp"
test "$status" -eq 1
```
Esperado detectar un débito parcial pese a faltar una herramienta. Observado 24/25, 1 fallo esperado, salida 1, primera divergencia `multi-good atomic rejection oracle: feasible first line and infeasible second line`: grain.stock esperado 100, observado 70. Blobs originales conservados. Es una mutación de la postcondición, no una prueba de rollback del motor.

Regresión local 119a efectivamente repetida: 23/23. No ejecutadas regresiones MARKET/MEDIEVAL ni global #31, motor, persistencia, navegador o móvil: DNS impide checkout y falta Node 24.24.0 fijado. Se revisó evidencia de MARKET.md y MEDIEVAL.md, no se acredita su integración. Repetir los comandos económicos y verificador #31 con toolchain aprobada. CI-preview sólo filtra PR a main/dot/62-mobile-map-prototype; esta PR apilada no coincide. Validate-engine manual no se solicita; no se modifica CI ni publicación.

## Bloqueos y estado

119a pendiente de aprobación; G0 y dependencias pendientes. Confirmar con dueños: autoridad de retirada, IDs de lote/recibo, versión y rango, vencimiento de reservas, handoff y perfil de carga. El caso real de atomicidad e idempotencia es condición de aceptación de 119b, no cubierto por esta preparación. Mantener la PR apilada hasta revisar #139; sin merge, retarget a main, cierre de issue, marcado de casillas ni inicio de 119c/d.
