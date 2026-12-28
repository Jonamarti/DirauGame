# Orígenes · Mundo continuo

Experimento local de [#115](https://github.com/Jonamarti/DirauGame/issues/115) para comparar el atlas de cuatro emplazamientos por región con un territorio continuo. Se puede jugar desde la entrada experimental empaquetada o ejecutar `python3 -m http.server 3000 --directory prototype/origins` desde la raíz y abrir [el atlas](http://localhost:3000/continuo/). La campaña [v4](../v4/index.html) conserva sus reglas y partidas.

## Una partida de prueba en Albor

1. Usa la semilla `dirau-115` y acerca la vista a Albor, al nordeste. Explora la capa de cobre.
2. Funda **Mina** en (147, 23). El campamento produce tres raciones y consume seis por turno. Sus doce raciones iniciales cubren la diferencia durante cuatro turnos.
3. En (158, 26) funda **Vega**. El valle produce diez raciones y cuatro unidades de madera por turno.
4. Crea una ruta de Vega a Mina con tres raciones por turno. Pasar por las laderas cuesta una unidad de madera por envío. Avanza seis turnos y compara las reservas de ambos campamentos con las de una mina aislada.

## Qué se genera

El contorno y los 25 centros de v4 permanecen fijos. El mundo ocupa 200 × 130 celdas. La coordenada visible empieza en (1, 1) y el identificador interno en cero. Cada celda terrestre pertenece al centro más cercano. La semilla determina el relieve, el drenaje, la humedad y los recursos. Los ríos se calculan sobre toda la superficie antes de presentar las fronteras. Cambiar de escala conserva la misma celda, sus recursos y sus vecinos.

La aptitud es una recomendación de 0 a 100. Pondera alimento (43 %), agua (33 %), madera (17 %) y cobre (7 %), con descuentos por inundación, salinidad y relieve. La capa de cobre permite buscar oportunidades que la puntuación general penaliza. Se puede ocupar cualquier celda libre fuera del mar y de los cauces. La fundación ocupa una sola celda y deja intactas las fronteras.

## Límites de la simulación

Después de seis turnos, Mina aislada conserva cero raciones y acumula 22 unidades de cobre. Con tres raciones de Vega por turno conserva doce y acumula 24 unidades de cobre. El déficit de alimento reduce el rendimiento minero del turno siguiente en proporción a las raciones que faltaron.

El ensayo parte de un territorio ficticio sin otras comunidades y con el mapa conocido. Los campamentos reciben existencias iniciales externas. Cada turno calcula cantidades enteras. Las rutas buscan el camino terrestre de menor esfuerzo en cuatro direcciones, con recargos por altura, pendiente, montaña y cruce de ríos. Cada bloque de ocho unidades de carga consume una unidad de madera por cada tramo de 24 puntos de esfuerzo o fracción. Las entregas llegan en el turno y no se reenvían en cadena.

La pesca, los pastos y las crecidas se expresan mediante la aptitud, los recursos y la información del terreno. No hay flotas, ganadería independiente, desastres dinámicos ni investigación de transportes. El ensayo no importa población, diplomacia, tecnologías o inventarios de v4. El navegador guarda la partida en `dirau.origins.continuo.v1`.

## Comprobaciones desde la raíz

- `node --test prototype/origins/continuo/*.test.mjs` para generación y simulación.
- `node --test ci/preview.test.mjs` para el paquete y la regresión del repositorio.
- `node prototype/origins/continuo/browser.mjs` con Playwright y Chromium disponibles. Se pueden indicar las rutas del módulo ESM y el ejecutable mediante `PLAYWRIGHT_MODULE` y `CHROMIUM_EXECUTABLE`.
