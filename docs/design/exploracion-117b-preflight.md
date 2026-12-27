# 117b · Preparación del ciclo de reconocimiento (sin motor)

Refs #117, #115, #1, #56 y #31. G0 activa y #116/#105–107/#11/#16/#34–40 pendientes; #159 sigue en borrador sin revisiones. Base inmediata #159 16b18c0d9736cbf27eccdeb668508d5967a6ca51, base histórica de la cadena 7170f20aaddcbf19a73826f7914d1233945a8ef9. Main observado al preparar y publicar 18ce8647f2ff60ea0512ca75609f3b789724f50a (#158, MapLab; no rebase ni prueba de esa nueva main). Revisadas las rutas de 30 PR abiertas al asumir, sin solapes con los tres archivos nuevos. PR apilada para reutilizar sin cambiar fixture y contratos de 117a. No tocar producto, MapLab, UI, CI ni otras casillas.

## Contratos reutilizados y límites

El documento 117a y su fixture seed 117 v1 son la referencia candidata. #46/#118 conservan identidad, reservas de personas y ubicación única; #119 almacén, reservas y consumo; #120 custodia en tránsito y cupo cuando esté aprobado; #11/#16 ejecución material abstracta y #116 autorización territorial. #105–107 son dueños del conocimiento, geometría, entrega y vigencia. #117 conserva estado de misión y referencias de grupo, recibos y borradores, no un censo, almacén, ruta, archivo de informes ni evaluador propio. El contrato de #114 es diseño; no hay motor CW integrado. No usar la verdad material para decidir admisión pública, ni importar las ramas ajenas.

En planificación y admisión de comandos, comprobar autoridad y conocimiento publicado, referencias y compromisos propios autorizados. Mismo conocimiento/orden y recursos propios equivalentes => misma admisión pública; no validar con topología oculta ni revelar causa/IDs/ETA privilegiados. Ejecución material revalida autoridad, paso, disponibilidad y capacidad. #35 posee recibos, idempotencia y rechazo sin efecto material/RNG. Preparar conjuntamente operaciones de los dueños antes de confirmar. En esta entrega sólo se comparan entradas, recibos suministrados y postcondiciones, no se invoca esa API ni se afirma ausencia de fugas reales.

Unidades de fixture: personas enteras, grain en kg enteros, tool en piezas enteras (nombres/unidades de #139, no catálogo nuevo), distancia en metros enteros, tiempo en ticks semanales de #34, fases candidatas #115. Cantidades y saldos no negativos, reserva como subconjunto, límites de enteros seguros; sumas/productos exactos y comprobación de rango en el producto futuro. Sin redondeo, conversión geográfica, velocidad, dieta, merma, precios ni cálculo de ruta en este banco. Los dos consumos de 3 kg son recibos exógenos de ensayo, no raciones de ocho personas, periodicidad fisiológica ni costes calibrados. Preservar el presupuesto candidato de 117a de ida+vuelta: 2000 m y 5 ticks desde salida, sujeto a revisión. No equiparar semanas y meses.

## Oráculos de fases y recursos

La fixture `../lab/fixtures/exploration-117b.cases.json` fija el blob de 117a y añade una traza de datos independientes en fases explícitas. No es un ScenarioFixture ejecutable ni un SaveEnvelope. Los valores de suministros se refieren a un único escenario de prueba, no se agregan a los inventarios de #119. Cada fila es una muestra fechada, no necesariamente cierre de tick. Para personas: origen+tránsito+sitio=100 (población de origen del grupo, no todos los habitantes del mundo). Por bien: origen físico + tránsito + sitio + consumido acumulado = apertura; reservado es una parte del origen, no se suma de nuevo. El campo site representa mercancía del grupo en custodia acreditada/ubicación provisional; no presupone Settlement ni crea inventario de misión. El campo consumed es una salida acumulada del perímetro, no stock. Conciliar ambos por dueño en la integración real.

| Momento | Grupo origen/tránsito/sitio | Grano origen/tránsito/sitio/consumido (kg) | Informe |
| --- | --- | --- | --- |
| t0 p8 plan | 100/0/0 | 20/0/0/0 | ninguno |
| t1 p4 reservar | 100/0/0 | 20/0/0/0; 12 reservados | ninguno |
| t1 p5 salir | 92/8/0 | 8/12/0/0 | ninguno |
| t2 p6 consumir | 92/8/0 | 8/9/0/3 | ninguno |
| t3 p1 retorno condicionado | 92/8/0 | 8/9/0/3 | ninguno |
| t3 p2 llegar/observar | 92/0/8 | 8/0/9/3 | F1 capturado, no recibido |
| t3 p5 partir de vuelta | 92/8/0 | 8/9/0/3 | no recibido |
| t4 p6 consumir | 92/8/0 | 8/6/0/6 | no recibido |
| t5 p2 regresar | 100/0/0 | 14/0/0/6 | recibido, no publicado |
| t5 p7 | 100/0/0 | 14/0/0/6 | recibido, no publicado |
| t5 p8 | 100/0/0 | 14/0/0/6 | sólo F1 a A |

De las tres herramientas de apertura se reservan y trasladan dos, ambas retornan sin consumo; el total físico final es tres. Reserva y retirada de suministros no son consumo. Salida/llegada coordinan custodia y ubicación de personas sin doble débito. Al cancelar antes de partir se liberan sólo asignaciones activas, sin movimiento. Cancelación después de consumo en t2 expresa retorno solicitado; conserva 92 en origen, 8 en tránsito, 3 kg consumidos y el resto de custodia. No devolución de recursos usados ni teletransporte. El retorno real espera disponibilidad y recibo físico; el informe no se publica por el mero retorno ni por cancelar.

Variante de retorno bloqueado: t3 p5 grupo permanece en sitio, mismos bienes e informe pendiente de la llegada; se suministra nueva salida t4 p5 y llegada t6 p2. Cinco ticks transcurridos desde salida, justo el límite candidato. No se calcula consumo durante espera ni se acredita que el nuevo viaje sea sostenible; se necesita la política de recursos y capacidad aprobada. No seleccionar ruta óptima ni inferir tiempos reales en la vista.

Variante de informe retrasado: grupo regresa t5, observación t3 y recepción t6. En t5 p8 y t6 p7 A no recibe F1; t6 p8 sí, B no. Se declara como alternativa independiente de la traza principal, no pérdida de informe, espionaje ni otra red. #105 conserva el contenido capturado y sus fechas; #107 no debe rejuvenecer por recibir tarde. No se calcula vigencia. La traza principal mantiene F1 en A a partir de t5 p8, sin F2 ni B. Se comprueba la proyección declarada de nuevos fragmentos, no todos los campos de ReadModel ni geometría real.

## Negativas, decisiones y handoff

Seis testigos: autoridad revocada entre plan y ejecución, 11 kg para una salida de 12, grupo ajeno, recibo anterior a observación, receptor B no autorizado y retorno que excede presupuesto temporal. Los primeros cinco esperan ausencia de efecto de la operación inválida; el último necesita resolución material, no pérdida automática de población ni prohibición absoluta de evacuar. El banco comprueba la condición concreta y el oráculo declarado; no hay decoder, recibo de rechazo ejecutado ni rollback real. Las reservas existentes ante fallo siguen sujetas al contrato de liberación, no se destruyen por el rechazo.

Mantener las decisiones de 117a: retorno condicionado en t3 p1 puede ejecutarse t3 p5 tras llegada acreditada y guardas (traza principal), o exigir una nueva intención en t4 (variante con t6); no fijar una transición general sin #34/#35/#11/#16. Presupuesto total vs por tramo, consumo durante espera y custodia de borradores siguen pendientes. El consumo en tránsito exige un recibo de su custodio y ajuste físico coordinado #119/#120, no un débito del almacén de origen otra vez; en sitio se acuerda custodia por #116/#118. Consulta publicada en #119 comentario 8121884296. Consultas anteriores #105/#11/#118 siguen sin aprobación. No duplicar contratos ni asumir que la entrega de las observaciones siempre coincide con el retorno.

Al habilitar producto, adaptar estos casos a #35/#38 y API común: aplicar órdenes, verificar la misma admisión con conocimiento equivalente, comparar los recibos de movimiento y consumo en cada fase; validar que ninguna salida parcial ocurre si falla una guarda y que el gasto se concilia con los lotes. Verificar cancelación antes/después, retorno retrasado y publicación sólo por #105. Comparar control sin orden al mismo tick ante rechazo, y comprobar RNG, eventos causales e idempotencia real; no filtrar estado por costes/tiempos/errores. La observación y contacto fundacional de 117c, y CW-LAB-01/02/03 y guardado/replay de 117d son tareas posteriores, no se ejecutan ni se dan por cubiertas aquí.

## Evidencia reproducible de preparación

Node v22.16.0 y Git 2.47.3. `git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main` terminó 128 (Could not resolve host: github.com). Copia aislada de cuatro archivos, no checkout completo. Los dos archivos de 117a proceden de la copia previa; `git hash-object` de los cuatro se cotejó con fetch GitHub del commit de pruebas 4e2cf3fa85177e58390df7a09b771f3731c8dc6e:

| Archivo | Blob |
| --- | --- |
| exploration-117a.json | 42bbc4b666689b35a82a2d6bc62088649f749633 |
| exploration-117a.test.mjs | 478f42371a2cd42d6e4beacd3037c2a116063524 |
| exploration-117b.cases.json | 86df397129d506fc66f73ce70f9b10b2d1b7e625 |
| exploration-117b.test.mjs | 0274953bb04490243ca1d0f7eedf80263fdee46d |

Comandos desde raíz de la copia:
```sh
node --test docs/lab/fixtures/exploration-117a.test.mjs
node --test docs/lab/fixtures/exploration-117a.test.mjs docs/lab/fixtures/exploration-117b.test.mjs
```
Observado 32/32 de 117a y después 70/70 (38 nuevas +32 anteriores repetidas), salida 0, sin fallos, skips, TODO ni cancelaciones. Nuevas: 2 metadatos/admisión, 11 snapshots, 10 deltas, 1 fases, 1 consumos, 2 cancelaciones, 1 retorno bloqueado, 3 entrega retrasada, 6 negativas y 1 estado pendiente. No se ejecutó motor; no hay primer tick divergente real.

Controles negativos reales, independientes, sobre copia desechable:
```sh
tmp=$(mktemp -d)
cp docs/lab/fixtures/exploration-117a.json docs/lab/fixtures/exploration-117b.cases.json docs/lab/fixtures/exploration-117b.test.mjs "$tmp/"
node --input-type=module - "$tmp/exploration-117b.cases.json" <<'JS'
import {readFileSync,writeFileSync} from 'node:fs';
const p=process.argv[2];const x=JSON.parse(readFileSync(p));x.cancelAfter.after.grain[0]+=3;x.cancelAfter.after.grain[4]=0;writeFileSync(p,JSON.stringify(x));
JS
node --test "$tmp/exploration-117b.test.mjs"
status=$?
test "$status" -eq 1
cp docs/lab/fixtures/exploration-117b.cases.json "$tmp/"
sed -i 's/tick:q.receivedTick,phase:a.receipt.publicationPhase/tick:q.physicalReturnTick,phase:a.receipt.publicationPhase/' "$tmp/exploration-117b.test.mjs"
node --test "$tmp/exploration-117b.test.mjs"
status=$?
rm -rf "$tmp"
test "$status" -eq 1
```
Primero esperado detectar devolución indebida de 3 kg consumidos al cancelar; observado 37/38, salida 1, fallo esperado `cancel after departure is return intent, not refund or teleport` (variante t2, grain alterado). Segundo esperado detectar publicación por regreso físico en vez de recepción; observado 36/38, salida 1, dos fallos esperados, primero `delayed delivery: t5/p8`, segundo t6/p7. Originales conservan hashes. Son mutaciones de datos y del testigo temporal, no del motor.

## Estado y bloqueos

Regresión local 117a repetida 32/32. No se ejecutaron motor, CW, guardado/replay, regresión global #31, #116/#119 ni navegador/móvil. Checkout bloqueado por DNS, Node 24.24.0 fijado ausente; puertas y contratos aún sin aprobar. Repetir verificador #31 con entorno autorizado tras integrar. La PR apilada apunta a docs/117a-exploration-contract, fuera de filtros automáticos de CI-preview (main/dot/62-mobile-map-prototype); validate-engine manual no se solicita. No afirmar CI de producto, sin cambios de workflows, publicación, costes ni permisos. Sin fusionar, retarget a main, cerrar #117, marcar casillas ni iniciar 117c/d.
