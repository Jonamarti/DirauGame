# #229 · Artesanos y porteadores en Mundo continuo

Base `ffd1f9ac8bad6d381e4a5ac9aff9296c2341e8ce` de main, rama `issue-229-oficios`. Vista experimental de #115. La [guía del ciclo](CICLO.md) y el [contrato](README.md#taller-y-transporte) delimitan la aportación a #119 y #120. Las puertas siguen abiertas.

## Matriz de aceptación

Cada identificador sigue el orden de los criterios de la solicitud. C significa completado en el prototipo. Las agrupaciones comparten evidencia.

| Criterio | Estado | Evidencia |
|---|---|---|
| A1 asignar y retirar artesanos | C | jobs, economic-cycle, browser |
| A2 transformar, A3 requisitos | C | craft, economic-cycle |
| A4 exclusión laboral, A5 exclusión de material | C | jobs, craft, economic-cycle |
| A6 entrega diferida, A7 movimientos | C | craft, economic-cycle |
| A8 liberación, A9 cancelación reversible | C | craft, browser |
| A10 recarga durante el lote | C | economic-cycle, browser |
| P1 asignación, P2 capacidad, P3 límite | C | logistics, economic-cycle |
| P4 salida y tránsito, P5 espera hasta la llegada | C | ledger, logistics, economic-cycle |
| P6 ausencia, P7 agenda, P8 retorno | C | logistics, economic-cycle, browser |
| P9 cancelar recurrencia | C | logistics, ledger, browser |
| P10 reducción de capacidad | C | logistics, economic-cycle |
| P11 recuperación de camino, carga y plazos | C | logistics, economic-cycle, visibility |
| P12 balance de personas y mercancías | C | economic-cycle |
| C1 conciliación, C2 exclusión, C3 menores | C | census, jobs, logistics, demography |
| C4 reservas existentes, C5 movilización | C | census, labor-campaign, missions, economic-cycle |
| C6 reajuste, C7 rechazo inmutable, C8 reservas no liberadas | C | labor, labor-campaign, jobs, craft |
| I1 acciones, I2 cifras, I3 motivos | C | economy-ui, browser, craft, logistics |
| I4 actualización, I5 foco y selección | C | browser, avance horario en formulario manual |
| I6 integración en Economía, I7 cuatro anchos | C | browser, Chromium a 320, 360, 390 y 1280 px |

Los nombres de las pruebas remiten a `*.test.mjs` y `browser.mjs`. El escenario de motor recorre las dos fundaciones y todas las órdenes. El de navegador carga una campaña generada con los comandos reales hasta construir el cobertizo y ejercita la interfaz desde ahí. La navegación previa tiene pruebas independientes. No se realizó una sesión manual completa ni se dispuso de Android físico. La validación física G0 sigue pendiente.

## Reproducción desde la raíz · #31

Linux, Node 24.22.3, Chromium 156.0.8078.79. El sandbox denegó inicialmente la escucha en 127.0.0.1. Se permitió el servidor local de pruebas. Los casos nuevos empezaron con módulos o exportaciones ausentes. Se mantuvo la comparación completa del envío de ledger añadiendo su dotación esperada.

```sh
node --test --test-isolation=none prototype/origins/continuo/*.test.mjs
node prototype/origins/continuo/campaign-stress.mjs
node prototype/origins/continuo/raid-balance.mjs
node ci/preview.test.mjs
PLAYWRIGHT_MODULE=/workspace/dirau-tools/node_modules/playwright-core/index.mjs CHROMIUM_EXECUTABLE=/usr/bin/chromium node prototype/origins/continuo/browser.mjs
```

La ruta de Playwright corresponde al entorno de la sesión. En instalaciones con Playwright y su Chromium basta ejecutar el último comando sin esas variables. La prueba de incursiones conserva las seis variantes, con 74, 91 y 107 victorias de 108 para base, herramientas y trabajo del cobre respectivamente, con y sin asalto. No se modificaron umbrales. Esta evidencia se limita a la vista experimental. Quedan fuera la certificación de la toolchain de #31 y la validación completa de producto.

## Decisiones y límites

- Una sola agenda v4 reconstruida desde plazos absolutos. El censo deriva reservas del encargo, de las expediciones de carga y de los retornos. No se mantiene otro contador laboral persistido.
- El libro de continuo conserva entradas por localidad y bien como en los balances de Cabinet. La reserva de madera se descuenta por anticipado. La prueba comprueba cada hora el saldo inicial más los movimientos y la suma de presentes, ausentes e incapacitados. No se detectó una primera hora divergente.
- El regreso usa el camino inverso y la duración de ida. La duración simétrica es provisional aunque la pendiente sea direccional. El transporte anterior a esta integración no reservaba adultos. Solo las cargas heredadas pueden llegar sin reservarlos. La rama de laboratorio sin reloj civil mantiene su liquidación diaria existente.
- El producto mínimo sirve para comprobar transformación y suministro. Quedan pendientes el uso industrial de tablones, los vehículos y las cadenas completas. La recuperación de fundaciones antiguas pertenece a la PR #228. Los cambios aquí preservan tablones al modificar el inventario de misiones.
- Pendiente al cierre de la rama original, antes de la integración horaria. Calcular horas efectivas, productividad, herramientas, alimentación, terreno, estaciones, experiencia y fracciones. Después, aprendizaje y especialización.

## Resultados locales del código ebd8f1d

| Ejecución | Resultado |
|---|---|
| Continuo | 123/123 en 2,80 s |
| Dos años | Tres tamaños con recarga al año y equivalencia exacta |
| Incursiones | Seis variantes, salida 0 |
| Preview | 293/293 en 128,68 s |
| Chromium | 12/12 en 65,33 s |

El parche textual de #228 no se aplicaba directamente al final del registro de pruebas de CI porque partía de 9144b92. La simulación de tres vías con `git merge-tree --write-tree ebd8f1d 4e1d294` produjo el árbol dd92dd1 sin conflictos. En una copia temporal de ese árbol pasaron 6/6 casos de `legacy-foundation.test.mjs`. No se incorporó la PR a la rama.

## Dos años de simulación

Medianas de tres pares alternados base → rama con la misma versión instrumentada de campaign-stress.mjs en ambos árboles, Node 24.22.3 y semilla dirau-115. Para repetir, extraer `git archive ffd1f9a prototype/origins` en una carpeta temporal, copiar allí solo el script de estrés de la rama y alternar ambos comandos en procesos nuevos. Tiempo transcurrido y CPU de proceso (usuario + sistema) cubren dos años con guardado y recarga intermedia. RSS es la memoria residente al muestrear tras comprobar equivalencia, no el pico.

| Localidades | Habitantes | Tiempo ms | CPU ms | RSS MiB | Guardado en bytes en ambos |
|---:|---:|---:|---:|---:|---:|
| 1 | 24 | 818 → 795 | 1065 → 1023 | 113 → 114 | 51613 |
| 8 | 192 | 1080 → 1026 | 1329 → 1246 | 190 → 191 | 389508 |
| 24 | 576 | 1102 → 1168 | 1245 → 1267 | 201 → 199 | 954141 |

Los escenarios comienzan con 1, 8 y 9 misiones. Al final de cada ejecución hay cero encargos, cero transportes y cero vencimientos pendientes de misión, porte o taller. El cierre diario se programa al avanzar. El banco histórico evalúa el coste de mantener estos sistemas en reposo. El escenario económico cubre un lote, un envío y un regreso, sin medir saturación logística.

En una serie inicial, ocho localidades pasaron de 1106 a 1278 ms. Se eliminó una reconstrucción del stock y un segundo recorrido de encargos. Esa diferencia no se repitió. Para 24 localidades la mediana final sube un 6 % y la CPU un 1,8 %. Los tiempos por par fueron 1293/1295, 1041/946 y 1102/1168 ms. La diferencia cambia de signo entre pares. Conviene seguir observándola sin inferir una causa estable ni introducir umbrales.

## Integración de #230 con jornadas horarias

Sobre `55e2f88`, la activación por localidad conserva el modo diario de partidas anteriores. [Reglas, ejemplo y compatibilidad](README.md#jornadas-por-horas). La vuelta de un porteador se valida contra la cantidad entregada.

- `shifts.test.mjs` comprueba el acumulador entero y los límites de guardado. `shifts-campaign.test.mjs` verifica el cambio de oficio a mediodía, una guardia parcial, el pronóstico de 30 días y el primer tramo productivo tras el regreso. Compara avance en bloque, por horas y tras restaurar.
- `node prototype/origins/continuo/campaign-stress.mjs --shifts` activa todas las localidades durante dos años. Con Node 24.22.3 y otras pruebas concurrentes, 1, 8 y 24 localidades terminaron con 24, 192 y 576 habitantes. Se midieron 2 971, 4 375 y 4 058 ms de CPU, 114, 190 y 200 MiB de RSS del proceso y 60 518, 398 772 y 964 068 bytes de guardado. Son mediciones puntuales. Este escenario no satura rutas ni talleres.
- La siguiente entrega debe limitar la producción por insumos, capacidad y recursos naturales, integrar estaciones y experiencia, y comprobar que la práctica local refleje el oficio ejercido. El aprendizaje y la adaptación siguen abiertos.

## Cierre de P0.1 sobre 39fe716

[Reglas, parámetros y guía de juego](README.md#estación-recursos-y-carreras). Las jornadas se activan en la localidad. Al cargar jornadas anteriores sin historial, las reservas empiezan llenas y el aprendizaje parte de cero. El acumulado de producción previo se mantiene.

| Comprobación | Resultado esperado |
|---|---|
| `careers.test.mjs` | Seis rangos según práctica, tecnología y organización. Adaptación solo para incorporaciones y validación de grupos pendientes. |
| `resources.test.mjs` | Cuatro estaciones, topes ampliables, recuperación de alimento y madera, cobre finito y rechazo de reservas fuera de rango. |
| `productivity.test.mjs` | Ascenso a oficial en Vega con órdenes de campaña. Previsión, recarga al cambiar de oficio, coste único del taller, bloqueo por agotamiento, porte experto, construcción, estudio y alimentación. |
| `browser.mjs` | A 320, 360, 390 y 1280 px, abrir el informe de los nueve oficios, consultar estación y reservas y comparar un nuevo reparto sin aplicarlo. Se mantienen los recorridos de taller, transporte, campaña y varias pestañas. |

Con `node prototype/origins/continuo/campaign-stress.mjs --shifts` y Node 24.22.3, dos años con 1, 8 y 24 localidades terminaron con 24, 192 y 576 habitantes. En esa ejecución se midieron 2 624, 4 124 y 5 708 ms de CPU, 113, 192 y 205 MiB de RSS del proceso y 51 930, 381 860 y 901 325 bytes de guardado. Son mediciones puntuales de una campaña con excedentes iniciales. La prueba sin jornadas mantuvo las 576 personas en el caso mayor. El banco de incursiones de referencia sigue en 74, 91 y 107 victorias por 108 casos. No mide el impacto de una milicia especialista frente a hostigamientos.

El siguiente bloque de #229 es P0.2. Elegir un bien con consumo efectivo en una receta, conciliar los inventarios y reservar su capacidad de transporte. La regeneración actual es local y no modela parcelas compartidas. El aprendizaje es colectivo por oficio. El ensayo de navegador usa Chromium de escritorio con tamaños y entrada táctil simulados. Falta la comprobación en Android físico.

## Continuación sobre c9e42b4 · rama continuo-229

Node 24.22.3. Comandos desde la raíz de la copia local.

```bash
node --test --test-isolation=none prototype/origins/continuo/*.test.mjs
node prototype/origins/continuo/century-lab.mjs
node prototype/origins/continuo/campaign-stress.mjs
node prototype/origins/continuo/campaign-stress.mjs --shifts
node prototype/origins/continuo/raid-balance.mjs
node ci/preview.test.mjs
PLAYWRIGHT_MODULE=/workspace/dirau-tools/node_modules/playwright-core/index.mjs CHROMIUM_EXECUTABLE=/usr/bin/chromium node prototype/origins/continuo/browser.mjs
```

- 157 pruebas de Continuo y 13 de Chromium superadas. La entrega de carbón se probó a 375 px y los tablones a 320, 360, 390 y 1280 px. Falta Android físico.
- En Albor, alimentar Mina desde Vega permite terminar el taller. Se compararon 96 horas con avance en bloque y recargas durante fabricación y transporte. Se conciliaron todas las existencias cada hora. El lote produce tres unidades, salen tres, llegan tres y se registra consumo en Mina. Sin divergencias.
- Dos localidades aisladas con cabañas, una con alimento y otra sin producción alimentaria. El laboratorio diario dio 35 y 24 habitantes a diez años, 40 y 24 a veinte, cincuenta y cien años. Se comparó el cierre tras recargar en cada corte. La prueba no incluye viajeros, guerra, muertes naturales ni migración.
- Dos años con 24 localidades, 576 residentes finales y nueve expediciones iniciales. Sin jornadas, 1659 ms de CPU, 199 MiB RSS y 954141 bytes guardados. Con jornadas, 3696 ms de CPU, 207 MiB RSS y 901325 bytes. Mediciones locales únicas con reservas iniciales artificiales.
- En 108 encuentros por variante se mantuvieron 74 victorias básicas, 91 con herramientas y 107 con cobre. No se midió una economía autónoma de los vecinos.
- La tregua extendida se verificó con la entrega al concluir las conversaciones y el retorno sin la carga. Quedan abiertas las fases de #229, incluida la cadena metalúrgica y la fabricación física de equipos.

## Fundición sobre 6cf9e0e

El laboratorio de productividad compara la previsión con el cierre de Mina, verifica la veta agotada y contrasta el lote de 24 horas con la recarga a las seis horas. El ensayo de taller verifica la devolución completa y el rechazo sin tecnología e insumos. Chromium a 360 px carga una localidad equipada, reserva mineral y carbón, recarga y avanza al vencimiento. Se usan existencias iniciales de carbón controladas para aislar la receta.

## Bronce sobre 87a0ece

- Node 24.24.0, desde la raíz, `node ci/preview.test.mjs` pasó 334/334. Después de ampliar la comprobación de entrega, `node prototype/origins/continuo/economic-cycle.test.mjs` pasó 3/3.
- En Albor se fundaron Vega y Mina sin añadir existencias. Tras investigar Bronce, cuatro lotes de carbón en Vega abastecieron la fundición. Mina fundió cobre y estaño, aleó cuatro bronces y convirtió uno en equipo. Quedaron tres bronces y el equipo llegó a Vega. Se comparó avance en bloque con recargas y conciliación horaria. La prueba militar separada verifica que falta de equipo bloquea la salida equipada, que se descuenta una unidad y que una incursión antigua con cobre sigue siendo válida.
- Chromium pasó 14/14 en Continuo. El taller a 360 px usa ocho carbones iniciales, minerales extraídos y recarga por lote. Falta móvil físico.
- En una copia aparte, la PR #228 se aplicó sin conflictos y sus seis pruebas de expedición inicial pasaron. Esta rama no incluye esa migración.

## Ritmo de campaña y exploración sobre 8631446

- Node 24.24.0, desde la raíz, `node ci/preview.test.mjs` pasó 347/347. Chromium pasó 14 comprobaciones en Continuo y se repitieron cuatro tras filtrar las edades en pantalla. Sin móvil físico.
- En Vega, 40 adultos iniciales y 48 plazas dieron el primer nacimiento al cierre 92 y cuatro en 365 cierres. Se probó el traslado de 6, 10 y 24 adultos con recarga, conservación de menores y reparto de cohortes. La simulación aislada de growCamp con 500 plazas y alimento abundante dio 44, 72, 86 y 162 habitantes al cabo de 1, 10, 20 y 50 años. No incluyó mortalidad, viajes ni consumo económico.
- Herramientas requirió 90 o 46 días. Con dos investigadores y existencias controladas, Bronce se alcanzó tras 386 días y completar el catálogo llevó más de tres años.
- Desde Vega (5157) hacia 3282 en dirau-115, los radios 2, 6 y 10 costaron 42, 72 y 128 horas y 2, 3 y 6 alimentos. La altura amplió la visión a 4, 8 y 12. Tras el radio 10 y recargar, la delegación a 1281 estableció una relación neutral y regresó en la hora 273 de campaña.
