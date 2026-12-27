# 119a · Catálogo y ledger físico de inventarios (propuesta P0)

Refs #119, #115, #1, #56, #30, #31. Base main b56a1930d3928a318f724306ed3e27e60bfc4a6b. G0 activa y #116/#12/#45/#46/#47 abiertas; #101 es evidencia experimental, no aprobación del dominio. Preparación exclusiva de 119a: contratos, fixture y testigos aritméticos. No se implementa una API de producto, stocks transaccionales (119b), producción (119c), dieta/consumo (119d) ni transporte o comercio.

## Inventario de evidencia y reutilización

| Fuente de main | Reutilizar conceptualmente | No trasladar sin revisión |
| --- | --- | --- |
| prototype/cabinet/MARKET.md y market.mjs | saldo por bien, existencias de proveedores finitos, movimientos origen/destino, separación de caja, capacidad de terminal; lote chips con 2 t de masa | toneladas agregadas, cierre mensual y entregas instantáneas de reglas 7; no equivalen a tránsito, lotes o reservas de producto |
| prototype/cabinet/MEDIEVAL.md y medieval.mjs | kg/litros/unidades diferenciados, recetas, consumo, merma, transferencias al granero, conciliación y hogares/talleres | perímetro de recetas sin vapor/gases, nutrientes y precios sintéticos, liquidación inmediata, ensayo sin persistencia; no es una simulación histórica validada |
| #101, POPULATION.md y docs/design/poblacion.md | diferenciar necesidades físicas, oferta y renta; cohortes disjuntas, operadores y trabajo agregado | no duplicar censo, saldos monetarios, puestos o cálculo de bienestar; no igualar los coeficientes sintéticos de escenarios distintos |

Revisadas las 21 PR abiertas al asumir el encargo y sus rutas: no hay solape con los tres archivos nuevos. #138 modifica MEDIEVAL.md, medieval.mjs, sus tests y visor; se lee main fijado, no se edita esa PR ni se trasladan sus reglas aún no integradas. #126/#135/#136/#137 son candidatos territoriales sin aprobar. Rama independiente de main para el contrato P0; consumir referencias lógicas de #116, no copiar sus fixtures ni suponerlas integradas. Ningún cambio a las reglas 1–7, UI, motor, workflows o archivos existentes.

## Tipos lógicos candidatos (no API aprobada)

Todos los IDs opacos, persistentes y tipados, referencias por ID. Cantidades en la unidad mínima del Good y catálogo explícitamente versionado. Las unidades no se deducen del nombre. Ningún ID depende del nombre visible, dueño, ubicación ni fecha.

| Tipo | Campos mínimos | Responsabilidad |
| --- | --- | --- |
| Good | id, unit, category, massGPerUnit, loadProfileRef o loadGPerUnit, expiryPolicy, nutrientProfile o null, catalogVersion | #119; definición versionada de unidad indivisible, conversión, conservación y nutrientes |
| Inventory | id, locationId, custodianId | #119; punto físico almacenado, referencia territorial #116; no es una cuenta de dinero |
| Lot | id, inventoryId, ownerId, goodId, catalogVersion, quantity, producedOrOriginDate, received, expires, provenanceRef | #119; cantidad física, titular económico distinto del custodio, trazabilidad; lote de entrada separado cuando cambian origen/fecha/caducidad/titular |
| Reservation | id, inventoryId, ownerId, beneficiaryId, goodId, purposeRef, activeQuantity, allocations[{lotId, quantity}], validUntil opcional, status | #119; reserva de mercancía concreta, no una copia del stock. El beneficiario no adquiere titularidad por reservar |
| Movement | id, causeCommandOrEventId, source, destination, goodId, catalogVersion, quantity, unit, lotRefs, ownerBefore/After cuando proceda, date, tick, phase, sequence, reason | #119 para su parte física; endpoints discriminados almacenado/tránsito/producción/consumo/pérdida explícita según causa, sin ID de almacén ficticio para una cuenta monetaria |
| LossCarry | streamId, goodId, catalogVersion, denominator, residual | estado candidato de redondeo por flujo de pérdida material; #119 en almacén, #120 en tránsito; nunca una cantidad adicional de bienes |

La fixture abrevia campos (massG/loadG por unidad; provenance/versión se fijan en el escenario; expiry es una política del catálogo). No es un esquema persistente ni un decoder de producto. Las ubicaciones/operadores son referencias sintéticas, no sustituyen #116/#46. Nutrientes expresados por unidad mínima (kcal y g de proteína en el banco), null = no aplicable/no definido para insumos no alimentarios de este ensayo; para alimento con dato desconocido no inferir cero: distinguirlo de valor cero en el catálogo aprobado. Categorías y políticas de conservación son parámetros, no balance universal. No se diseña la cesta ni la necesidad fisiológica aquí.

## Cantidades, masa y capacidad

Cantidad almacenada/reservada: entero no negativo en la unidad de Good. Solicitud material: entero positivo; cero sólo como saldo o resultado sin efecto. Para el primer candidato de representación numérica: enteros seguros hasta 2^53−1 por cantidad, descartar fracción, negativo, -0, NaN, infinito, unidad incompatible y referencia inexistente. Validar también sumas, diferencias, conversiones y productos; una cantidad válida por sí sola puede desbordar su masa. Calcular intermedios exactos (BigInt local o aritmética exacta acordada) y comprobar el rango de salida antes de confirmar; no persistir BigInt sin formato aprobado por #37. El límite de implementación definitivo puede ser más estricto; no es capacidad de juego ni dato calibrado.

Propuesta de transporte: masa física en gramos enteros y ocupación de carga en gramos equivalentes; #120 consume el catálogo y su perfil por modo/época, no recalcula kg a partir de litros o piezas sin coeficiente. Usar factores racionales versionados si se requiere otra granularidad, fijar un denominador común y redondear capacidad sólo con una política explícita y conservadora. Banco usa factores enteros exactos, no redondea. Ejemplos sintéticos: 1 l salmuera tiene masa 1200 g y ocupa 1500 g equivalentes; herramienta 2500 g/3000 g equivalentes por pieza; lote chips 2.000.000 g, acorde a las 2 t del ensayo MARKET. 3 l y 2 piezas pesan 8600 g, ocupan 10500 g equivalentes y no caben en un cupo de 10 kg equivalentes. No usar estos coeficientes como densidades/embalajes históricos; #120 debe validar perfil definitivo, incluyendo volumen y personas/equipaje.

## Stock, FEFO y caducidad

Por Inventory/Good/owner y fecha efectiva, sumar lotes activos una sola vez. Stock físico incluye lo que aún consta almacenado, no mercancía en tránsito (#120). Distinguir físicamente registrado antes del cierre de caducidad (incluye lote que vence), utilizable tras baja y conciliado. Propuesta: procesar vencimiento en su fecha efectiva antes de reservar, retirar o consumir; hasta confirmar baja, lote caducado nunca es utilizable. Baja por Movement de merma una sola vez, no descontarlo otra vez al cierre. En tránsito #120 es responsable de la pérdida y notifica recepción neta; no duplicarla en #119. Vence si fecha >= expires; null = sin vencimiento, no fecha desconocida. Fecha de recepción inclusiva; no rejuvenecer caducidad por transporte, división de lote o cambio de titular. No exigir que todo alimento expire: política explícita por Good.

En un snapshot con caducidad ya conciliada:
- S = suma de cantidades físicas utilizables por lote; R = suma de asignaciones activas sobre esos lotes; 0 <= R <= S por lote e inventario; libre = S − R.
- Una reserva no cambia S. Una retirada normal no reservada sólo usa libre. Retirada contra reserva reduce S y la asignación activa por la misma cantidad. Liberación sólo reduce R; no produce mercancía.
- FEFO (first expired/expiring, first out: primero el que antes caduca) por menor expires, null último, desempate por ID estable ordinal, no orden de llegada ni localeCompare. Filtrar primero inventario, titular/mandato, Good, vigencia de lote y cantidad libre positiva. Los lotes de otro titular quedan fuera aunque su caducidad sea anterior. Concesión de acceso/posesión física no implica permiso de venta.
- Dividir asignaciones por lote y mantener cantidad entera; no fusionar lotes de distinto titular, procedencia, versión o caducidad. Propuesta: tratar ID de lotes derivados y trazas con #35/#37 antes de aprobar mutaciones. La selección de un lote explícito, si se autoriza, debe satisfacer las mismas precondiciones y no saltarse una reserva ajena.
- Antes de exportar: exportable=max(0, libre − necesidad local protegida aún no reservada − suelo). No restar dos veces necesidades que ya están reservadas. Suelo de exportación no prohíbe consumo local en emergencia (#119d/#120). No se implementa esa política aquí.

Banco: titular A posee 19 kg de pescado, 3 vencen el 15/01; tras baja 16, 2 reservados, 14 libres. Solicitud 8: lot-a (5 libres) y lot-b (3); lot-later no se toca. lot-other (6 kg de B) no está disponible para A. FEFO de grano pone lote con fecha antes del lote sin vencimiento. Custodio warehouse-op no es A ni B.

## Contrato de operaciones (nombres lógicos de #115)

Todos consumen CommandEnvelope/recibos de #35 y snapshot inmutable de ejecución, no crean otro bus. Propuesta de preparación de cambios/validación completa y confirmación por el orquestador: referencias, autoridad, unidades y versión, cantidad, saldo libre/asignación válida, fecha, capacidad/rango de todos los resultados y procedencia. Rechazo sin efecto material/RNG, sin débitos parciales; ID admitido repetido con mismo payload retorna recibo previo, payload distinto conflicto. Recibo de rechazo se distingue del estado material. Consultas puras y trazables. Sin API ni clase implementada.

| Operación lógica | Entrada y precondición mínima | Postcondición / evento material |
| --- | --- | --- |
| reserve | scope de inventario/titular/Good, cantidad, beneficiario/motivo, fecha, autoridad; asignar lotes elegibles, libre suficiente | alta/asignaciones activas; R aumenta, S igual; no Movement físico |
| release | reserva existente y autoridad, cantidad activa o cierre explícito | libera asignación, R baja, S igual; no Movement físico |
| withdraw | origen/Good/cantidad, propósito y reserva si aplica, destino tipado y fecha; revalidar lotes y autoridad | debitar una vez, reducir reserva consumida; líneas de Movement y referencia de entrega de custodia. Si es transporte, #120 recibe exactamente las líneas en tránsito en la misma transacción |
| receive | destino, referencia de procedencia/entrega, líneas con Good, titular, fecha y caducidad conservadas; no aceptar recibo consumido ni añadir carga no acreditada | alta de lotes/entrada neta una sola vez; si viene de tránsito #120 debita su custodia atómicamente; propiedad sólo cambia si autorización/contrato lo exige |
| produce | receta/capacidad/recurso/trabajo autorizados por dominio, insumos y salidas con lotes/fecha y cantidades explícitas | débitos y créditos atómicos por bien, causa común, subproductos/mermas explícitos según perímetro; no creación por compra o ayuda |
| consume | necesidad/uso final o insumo con causa, stock utilizable libre o asignado a esa necesidad | débito una vez, Movement de salida del perímetro y datos físicos para #47/#122; sin movimiento financiero implícito |

Por almacén y bien: cierre = apertura + producción + recepciones − retiros − consumo − merma, clasificando cada línea una sola vez. Si una transformación retira insumos por withdraw, no volver a restarlos por consume; elegir causa y categoría exclusiva en el evento. Transferencia no es producción: a nivel global incluir almacenado + tránsito; una salida de A no aumenta B hasta recibir. El propietario económico puede conservar título durante transporte y cambio de custodio; #121 define condiciones de transferencia de título, pago e impuestos; #41 posee caja; #119 no contabiliza dinero. Intercambio, llegada y liquidación se preparan como conjunto indivisible cuando corresponda. #118 no mantiene su propio saldo de materiales.

Fases candidatas según #115/#34: compromisos (1), llegadas/pérdidas/devoluciones (2), extracción primaria (3), reserva/asignación (4), salidas (5), transformación/consumo (6), efectos/cierres (7), consultas/observación (8). Vencimientos por fecha civil efectiva y fase antes del uso; si el reloj cruza varias fechas, procesar cada vencimiento una sola vez en orden fecha/fase/ID. No fijar aquí frecuencia de consumo ni prioridad entre comandos simultáneos: #35 y scheduler aprobados. Bien producido después de salida no embarca hasta la siguiente fase de salida. Revalidación material no publica verdad oculta ni razones privilegiadas a UI/IA (#105).

## Redondeo de merma: alternativas para revisión

Para una exposición incremental q (unidades enteras realmente expuestas, no saldo histórico acumulado), tasa r en puntos básicos 0..10000, denominador D=10000, residuo entero 0 <= carry < D:
`n = q*r + carry; lost = floor(n/D); carryNext = n mod D`.
Calcular exacto, 0 <= lost <= q. Ejemplo q=3,3,4 a 10%: pérdidas 0,0,1; residuos 3000,6000,0. Redondear cada exposición por separado produciría 0,0,0. Recomendación candidata: conservar residuo para evitar sesgo por fragmentación, no cerrar esta regla hasta acordar con #120/#37. Una exposición cero no consume residuo; tasa 0 no genera pérdida, tasa 10000 pierde todo lo expuesto. Es un oráculo aritmético, no dinámica de deterioro ni prueba de supervivencia de un mismo lote durante varias fases.

Decisiones pendientes, con resultados alternativos explícitos:
1. Residuo por flujo homogéneo de mismo bien/versión, titular, custodio/perfil y causa, persistido y transferido únicamente bajo regla explícita. Si se divide lote/cambia titular o se cierra flujo, A = preservar/proporcionar residuo con reparto determinista por ID acordado; B = cerrar flujo y registrar fracción no material sin arrastrarla a un tercero. No crear un bien fraccionario o cobrarlo dos veces; #120/#37 deben aprobar perímetro y tratamiento antes de código. Ejemplo anteriores 3+3+4: en un solo flujo carry produce 1; si se cierra y descarta cada fracción produce 0; el banco no autoriza fragmentar para eludir pérdida.
2. Vencimiento con reserva activa: retirar disponibilidad y dar resultado de reserva insuficiente/caducada, notificar al dueño; decidir si libera toda reserva o sólo asignación afectada (si R=5, caducan 2: R=0 con liberación completa, o R=3 con liberación parcial), sin añadir stock. Nunca reponer automáticamente mercancía ni conceder otra reserva sin autorización.
3. Identidad y propiedad de lote en tránsito: #120 custodia línea con procedencia y titular, #121 define cuándo cambia título. No crear un segundo lote almacenado mientras esté en tránsito. Si el catálogo cambia, preservar versión/conversión de la línea o migrar explícitamente; no reinterpretar cantidades antiguas con el nuevo catálogo.

## Evidencia reproducible de preparación

Fixture `../lab/fixtures/inventory-119a.json`, seed 119, versión 1. Node v22.16.0 / Git 2.47.3. Comando ejecutado en una copia aislada de dos archivos (no checkout completo):

```sh
node --test docs/lab/fixtures/inventory-119a.test.mjs
```

Observado 23/23, salida 0, sin fallos, skips, TODO ni cancelaciones: 1 referencias, 1 stock/custodia/caducidad, 1 orden FEFO, 1 asignación FEFO, 4 conversiones, 1 capacidad, 9 cantidades válidas/inválidas, 1 overflow intermedio, 1 merma acumulada y 3 fronteras. Son comprobaciones de datos y aritmética, no llamadas a operaciones reales.

Control negativo real en copia desechable:
```sh
tmp=$(mktemp -d)
cp docs/lab/fixtures/inventory-119a.json docs/lab/fixtures/inventory-119a.test.mjs "$tmp/"
sed -i 's/f.date < lot.expires/f.date <= lot.expires/' "$tmp/inventory-119a.test.mjs"
node --test "$tmp/inventory-119a.test.mjs"
status=$?
rm -rf "$tmp"
test "$status" -eq 1
```
Esperado detectar fecha final inclusiva incorrecta. Observado 20/23, 3 fallos esperados, salida 1: stored quantity, FEFO order y allocation; primer fallo: esperado 3 kg caducados, observado 0, fecha 2026-01-15. No se avanzó un motor ni se mutó el original.

`git hash-object` de los archivos locales cotejado con fetch GitHub del commit de pruebas 3cb8fb8d8b7e3bc3ceed4f2964d9fbdefc346a4b:
- inventory-119a.json: cfce5ba9415d562cf6d4defe8920931ea211972e.
- inventory-119a.test.mjs: f99dfb57f4be870f64f0df83f210a628a0fb08cb.

Regresiones #31 y económicas no ejecutadas: `git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main` salida 128 (DNS: Could not resolve host), checkout completo no disponible; falta versión fijada Node 24.24.0. Se revisaron las pruebas y dependencias de market.test.mjs/medieval.test.mjs, no se reportan como pasadas. Repetir en entorno autorizado con versiones del repo `node --test prototype/cabinet/market.test.mjs`, `node --test --test-isolation=none prototype/cabinet/medieval.test.mjs`, verificador #31 y su perfil navegador. No se ejecutó motor, integración, guardado/replay, móvil ni #119b–d. PR a main puede activar unit/browser de CI-preview en Linux estándar autorizado, no Pages; validate-engine manual no se solicita; no se modifican workflows. No hay evidencia de esa CI en esta entrega local.

## Handoff P0 y bloqueos

#120a consume Good/unidad/carga y recibo de custodia; #121a consume referencia de reserva y entrega, sin duplicar título/caja; #118a consume referencias de materiales y reservas, no inventario propio; #123a consume autoridad territorial, no un registro de bienes. Coordinar con #116/#105 identidad y publicación, #35/#37 idempotencia/persistencia, #47/#122 necesidades; no exigir terminar esos paquetes para preparar contratos. Antes de integrar aprobar unidades, precisión, pérdida, autoridad, caducidad/reserva y política de lotes; verificar todos los casos transaccionales reales en 119b–d. No fusionar, cerrar ni marcar #119. No iniciar otra casilla desde esta entrega.
