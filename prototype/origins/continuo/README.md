# Orígenes · Mundo continuo

Campaña experimental de [#115](https://github.com/Jonamarti/DirauGame/issues/115). Para jugar en local, ejecuta `python3 -m http.server 3000 --directory prototype/origins` desde la raíz y abre [el atlas](http://localhost:3000/continuo/).

## Qué se integra de cada versión

| Referencia | En la campaña continua | Pendiente |
| --- | --- | --- |
| Mundo moderno | Balance por recurso y ámbito, historial, desglose de entradas y salidas | Precios, presupuesto público, instituciones, elecciones y políticas |
| Orígenes v4 | Motor de reloj y agenda, viajes, personas y carga fuera del campamento, obras y conocimiento por fases | Aprendizaje por individuo y difusión entre localidades |
| Mundo continuo | Atlas por semilla, fundación libre, logística, control territorial y comunidades vecinas | Navegación marítima, fronteras políticas y conquista territorial |

Las ediciones anteriores se conservan como referencia. Esta campaña usa la clave local `dirau.origins.continuo.civil.v1` y permite exportar e importar sus propios archivos JSON. Empieza una partida nueva. No se migran los archivos anteriores.

## Primera fundación y exploración

La semilla y el pueblo determinan el punto de partida interior. El rombo dorado indica la posición de la tribu y el círculo señala la selección. La vista inicial presenta la aptitud en rojo, amarillo y verde. «Ver mi tribu» vuelve al punto de partida. La agenda permite localizar el destino y consultar la fase actual, sus horas pendientes y la fecha prevista de fundación. Al terminar el primer campamento, la capa de aptitud cambia a relieve.

La tribu observa diez celdas a su alrededor. Las zonas desconocidas quedan oscuras y las ya recorridas se conservan atenuadas. Es posible intentar una fundación a ciegas si existe una ruta terrestre y el emplazamiento está libre. Tras fundar, selecciona una zona oscura y envía a dos exploradores. Consumen una ración por día de viaje de ida y vuelta, redondeado hacia arriba. El campamento les reserva alojamiento. Viajeros y cargas descubren un radio de cuatro celdas siguiendo su recorrido. El alcance visual del campamento es al menos de trece celdas y crece con su población y sus caminos.

## Prueba de suministros en Albor

1. Con la semilla `dirau-115`, selecciona (158, 26) y funda **Vega**. Avanza hasta cada evento de la agenda. Al viaje le siguen 12 horas de reconocimiento y 24 de obra.
2. Avanza dos días. En Economía, abre Madera para consultar las cuatro unidades diarias iniciales de Vega y sus movimientos.
3. Funda **Mina** en (147, 23). El campamento conectado de menor esfuerzo con al menos 16 residentes y provisiones envía ocho personas, doce raciones y diez de madera. La primera expedición de la partida recibe su dotación del exterior.
4. Programa tres raciones diarias de Vega a Mina. Al cierre salen del almacén de Vega. Consulta la carga en tránsito y avanza hasta su llegada. Quitar la ruta cancela las siguientes salidas y deja terminar los viajes en curso.

## Tiempo y economía

La barra permite pausar, cambiar la velocidad, avanzar una hora o un día y saltar al próximo evento conocido. Sin eventos previstos, el salto es de cinco días. El calendario gregoriano comienza el 1 de enero del año 1. Los plazos de viaje se miden en horas. A medianoche se contabiliza el día anterior, se despachan suministros y avanzan obras, estudios y relaciones. Después se resuelven las llegadas y misiones de esa hora. Una escasez interrumpe el avance por lotes.

Los almacenes usan unidades enteras. Las rutas buscan el camino terrestre de menor esfuerzo y consumen madera. Cada viaje de mercancías tarda seis horas más una por cada tres puntos de esfuerzo o fracción. El historial conserva 90 días. Se puede consultar la campaña, una región o una localidad en períodos de uno, siete o treinta días. El detalle separa previsiones de movimientos efectivos. Los traslados dentro del ámbito elegido se distinguen del intercambio con el exterior.

## Parcelas y crecimiento

El núcleo inicial dispone de 24 plazas. Los edificios comparten las parcelas de ampliación del asentamiento. Cada obra reserva una al empezar y cada conjunto de cabañas terminado añade 16 plazas. Para crecer hacen falta reservas para dos días y ausencia de escasez. La ficha del mapa muestra la disponibilidad antes de fundar y Construcción indica lo que admite cada tipo.

| Terreno | Parcelas | Plazas si todas se dedican a vivienda |
| --- | ---: | ---: |
| Montaña o costa | 4 | 88 |
| Bosque o estepa | 5 | 104 |
| Llanura | 6 | 120 |
| Valle fluvial | 7 | 136 |

Las parcelas productivas compiten con la vivienda. Una explotación requiere un mínimo de potencial local de 30 para madera, 40 para alimento o 45 para cobre. Cada 25 puntos por encima del umbral permiten otra del mismo tipo, hasta tres. Son valores iniciales de diseño para probar el equilibrio entre especialización y población.

## Desarrollo y relaciones

Cada localidad puede mantener una obra. El catálogo muestra los edificios cuya tecnología ya se conoce. Al asignar más personas se acorta el trabajo y se reduce la mano de obra disponible para producir. Las seis tecnologías del grafo tienen fases de experimentación y difusión. El conocimiento adquirido se comparte en toda la campaña.

Las delegaciones viajan, negocian durante 48 horas y regresan. La respuesta se resuelve con las condiciones del momento y la carga vuelve con la delegación. Las comunidades permiten exploración, trueque, alianzas, guerra, incursiones y paz. El combate afecta a las reservas y defensas locales.

## Qué se genera

El contorno y los 25 centros de v4 permanecen fijos. El mundo ocupa 200 × 130 celdas. La coordenada visible empieza en (1, 1) y el identificador interno en cero. Cada celda terrestre pertenece al centro más cercano. La semilla determina el relieve, el drenaje, la humedad y los recursos. Los ríos se calculan sobre toda la superficie antes de presentar las fronteras. Cambiar de escala conserva la misma celda, sus recursos y sus vecinos.

La aptitud es una recomendación de 0 a 100. Pondera alimento (43 %), agua (33 %), madera (17 %) y cobre (7 %), con descuentos por inundación, salinidad y relieve. La capa de cobre permite buscar oportunidades que la puntuación general penaliza. Se puede ocupar cualquier celda libre fuera del mar y de los cauces si se dispone de provisiones. La fundación ocupa una sola celda y deja intactas las fronteras.

La capa «Territorio» emplea el color de la tribu y se puede ocultar en las tres vistas del atlas. Un contorno continuo indica control local. El área de influencia exterior se ve más clara y con borde discontinuo. La ficha identifica el campamento de referencia. Los límites son una estimación del alcance actual. No conceden derechos de uso o soberanía regional ni alteran los guardados.

Los vecinos se muestran en malva y compiten por las mismas celdas con presupuestos de seis puntos de control y trece de influencia. Cada pueblo conserva su centro. El alcance se calcula en ocho direcciones. Se penalizan los ascensos, el bosque, las montañas y los cruces fluviales. La logística de mercancías conserva sus costes propios. Con p habitantes abastecidos, el control llega a 2 + ⌊p/4⌋ puntos de esfuerzo y la influencia a 5 + ⌊p/2⌋. Cargas y caminos amplía estos presupuestos en un tercio. El déficit del último día reduce p proporcionalmente. El mar y las comunidades vecinas bloquean el avance. Dos campamentos próximos pueden convertir parte de su influencia compartida en control en el corredor que los comunica. La ficha identifica las celdas reforzadas. Esta cooperación no amplía el perímetro exterior. En áreas solapadas se prioriza el control, luego el menor esfuerzo y por último el menor identificador de asentamiento.

## Comprobaciones desde la raíz

- `node --test prototype/origins/continuo/*.test.mjs` para generación y simulación.
- `node --test ci/preview.test.mjs` para el paquete y la regresión del repositorio.
- `node prototype/origins/continuo/browser.mjs` con Playwright y Chromium disponibles. Se pueden indicar las rutas del módulo ESM y el ejecutable mediante `PLAYWRIGHT_MODULE` y `CHROMIUM_EXECUTABLE`.
