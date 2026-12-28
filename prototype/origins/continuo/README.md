# Orígenes · Mundo continuo

Experimento local de [#115](https://github.com/Jonamarti/DirauGame/issues/115) para comparar el atlas de cuatro emplazamientos por región con un territorio continuo. Se puede jugar desde la entrada experimental empaquetada o ejecutar `python3 -m http.server 3000 --directory prototype/origins` desde la raíz y abrir [el atlas](http://localhost:3000/continuo/). La campaña [v4](../v4/index.html) conserva sus reglas y partidas.

## Una partida de prueba en Albor

1. Usa la semilla `dirau-115` y acerca la vista a Albor, al nordeste. Explora la capa de cobre.
2. Funda **Mina** en (147, 23). El campamento produce tres raciones y consume seis por turno. Sus doce raciones iniciales cubren la diferencia durante cuatro turnos.
3. En (158, 26) funda **Vega**. El valle produce diez raciones y cuatro unidades de madera por turno.
4. Crea una ruta de Vega a Mina con tres raciones por turno. Pasar por las laderas cuesta una unidad de madera por envío. Avanza seis turnos y compara las reservas de ambos campamentos con las de una mina aislada.

## Qué se genera

El contorno y los 25 centros de v4 permanecen fijos. El mundo ocupa 200 × 130 celdas. La coordenada visible empieza en (1, 1) y el identificador interno en cero. Cada celda terrestre pertenece al centro más cercano. La semilla determina el relieve, el drenaje, la humedad y los recursos. Los ríos se calculan sobre toda la superficie antes de presentar las fronteras. Cambiar de escala conserva la misma celda, sus recursos y sus vecinos.

La aptitud es una recomendación de 0 a 100. Pondera alimento (43 %), agua (33 %), madera (17 %) y cobre (7 %), con descuentos por inundación, salinidad y relieve. La capa de cobre permite buscar oportunidades que la puntuación general penaliza. Se puede ocupar cualquier celda libre fuera del mar y de los cauces si se dispone de provisiones. La fundación ocupa una sola celda y deja intactas las fronteras.

## Límites de la simulación

Después de seis turnos, Mina aislada conserva cero raciones y acumula 22 unidades de cobre. Con tres raciones de Vega por turno conserva doce y acumula 24 unidades de cobre. El déficit de alimento reduce el rendimiento minero del turno siguiente en proporción a las raciones que faltaron.

El ensayo parte de un territorio ficticio con el mapa conocido. Cada turno calcula cantidades enteras. Las rutas buscan el camino terrestre de menor esfuerzo en cuatro direcciones, con recargos por altura, pendiente, montaña y cruce de ríos. Cada bloque de ocho unidades de carga consume una unidad de madera por cada tramo de 24 puntos de esfuerzo o fracción. Las entregas llegan en el turno y no se reenvían en cadena.

La pesca, los pastos y las crecidas se expresan mediante la aptitud, los recursos y la información del terreno. No hay flotas, ganadería independiente, desastres dinámicos ni navegación marítima. El ensayo no importa población, diplomacia, tecnologías o inventarios de v4. El navegador guarda la partida en `dirau.origins.continuo.v1`.

## Comprobaciones desde la raíz

- `node --test prototype/origins/continuo/*.test.mjs` para generación y simulación.
- `node --test ci/preview.test.mjs` para el paquete y la regresión del repositorio.
- `node prototype/origins/continuo/browser.mjs` con Playwright y Chromium disponibles. Se pueden indicar las rutas del módulo ESM y el ejecutable mediante `PLAYWRIGHT_MODULE` y `CHROMIUM_EXECUTABLE`.

## Campaña de Orígenes · versión 2 del guardado continuo

Antes de fundar, elige Dirau, Ardan, Lume o Nara. Cada tribu propone una ubicación libre en su región de origen y un nombre para el primer hogar. La sugerencia no impone el emplazamiento. Tras fundar se conserva la identidad. El control de tiempo de v4 permite avanzar manualmente o cada ocho, cuatro o dos segundos. Se pausa al ocultar la pestaña, cargar la partida o detectar escasez en modo automático.

Cada uno de los dos primeros campamentos recibe 24 habitantes, 24 plazas, doce raciones y ocho unidades de madera. Desde el tercero, el campamento con provisiones más cercano aporta doce raciones y diez de madera. Dos unidades de madera se gastan al fundar. La población llega de fuera de la simulación. Cuatro habitantes consumen una ración por turno, redondeando el consumo total hacia arriba. Las cabañas permiten crecer de cuatro en cuatro hasta 40 personas cuando quedan dos turnos de alimento.

Cada localidad puede mantener una obra en curso. Al iniciar se descuentan las existencias locales una sola vez. Las cabañas y el cobertizo tardan dos turnos, la parcela tres y el taller cuatro. El edificio aporta sus beneficios al terminar. Las obras de distintas localidades avanzan a la vez y se guardan con la partida. Las seis tecnologías se estudian de una en una y se comparten entre todos los asentamientos. Investigar herramientas abre la siembra, la mejora del transporte y el trabajo del cobre. Cargas y caminos mejora también las rutas existentes a doce unidades de carga por cada 32 puntos de esfuerzo o fracción.

Nueve comunidades ocupan emplazamientos elegidos según el terreno. El contacto tiene un alcance de 95 celdas. Dos intercambios aumentan la confianza necesaria para negociar una alianza. En guerra se interrumpe el comercio. La población, el cobre, el conocimiento y las carencias influyen en las incursiones. El vecino puede hostigar cada dos turnos al campamento expuesto. La paz inicia una tregua de tres turnos. Las acciones afectan a reservas y defensas, sin conquistar regiones enteras.

El guardado local anterior del atlas se actualiza al cargar. La exportación JSON permite trasladar una partida de esta campaña entre navegadores. Las ediciones históricas de Orígenes conservan sus propios guardados. Las jornadas por horas, los viajes con portadores y el aprendizaje individual de v4 siguen disponibles en Expediciones.

## Tiempo y territorio · #115, #123 y #132

La barra de tiempo permanece sobre las seis pestañas. El avance manual pausa el reloj. El último botón avanza hasta terminar la primera obra o investigación pendiente. Si no hay proyectos avanza cinco turnos. El avance se detiene si falta alimento. En «Partida» se administran la semilla y los archivos.

La capa «Territorio» emplea el color de la tribu y se puede ocultar en las tres vistas del atlas. Un contorno continuo indica control local. El área de influencia exterior se ve más clara y con borde discontinuo. La ficha identifica el campamento de referencia. Los límites son una estimación del alcance actual. No conceden derechos de uso o soberanía regional ni alteran los guardados.

El alcance se calcula en ocho direcciones. Se penalizan los ascensos, el bosque, las montañas y los cruces fluviales. La logística de mercancías conserva sus costes propios. Con p habitantes abastecidos, el control llega a 2 + ⌊p/4⌋ puntos de esfuerzo y la influencia a 5 + ⌊p/2⌋. Cargas y caminos amplía estos presupuestos en un tercio. El déficit del último turno reduce p proporcionalmente. El mar y las comunidades vecinas bloquean el avance. Dos campamentos próximos pueden convertir parte de su influencia compartida en control en el corredor que los comunica. La ficha identifica las celdas reforzadas. Esta cooperación no amplía el perímetro exterior. En áreas solapadas se prioriza el control, luego el menor esfuerzo y por último el menor identificador de asentamiento.
