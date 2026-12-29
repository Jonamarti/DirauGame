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

La tribu observa diez celdas a su alrededor. Las zonas desconocidas quedan oscuras y las ya recorridas se conservan atenuadas. Es posible intentar una fundación a ciegas si existe una ruta terrestre y el emplazamiento está libre. Tras fundar, selecciona una zona oscura y envía a dos exploradores. Consumen una ración por día de viaje de ida y vuelta, redondeado hacia arriba. El campamento les reserva alojamiento. Viajeros y cargas descubren un radio de cuatro celdas siguiendo su recorrido. Con 24 residentes abastecidos el radio visual es de trece celdas. La población y los caminos lo amplían hasta dieciséis. Las celdas urbanizadas propias permanecen visibles.

## Prueba de suministros en Albor

1. Con la semilla `dirau-115`, selecciona (158, 26) y funda **Vega**. Avanza hasta cada evento de la agenda. Al viaje le siguen 12 horas de reconocimiento y 24 de obra.
2. Avanza dos días. En Economía, abre Madera para consultar las cuatro unidades diarias iniciales de Vega y sus movimientos.
3. Funda **Mina** en (147, 23). El campamento conectado de menor esfuerzo con al menos 16 residentes y provisiones envía ocho personas, doce raciones y diez de madera. La primera expedición de la partida recibe su dotación del exterior.
4. Programa tres raciones diarias de Vega a Mina. Al cierre salen del almacén de Vega. Consulta la carga en tránsito y avanza hasta su llegada. Quitar la ruta cancela las siguientes salidas y deja terminar los viajes en curso.

## Tiempo y economía

La barra permite pausar, cambiar la velocidad, avanzar una hora o un día y saltar al próximo evento conocido. Sin eventos previstos, el salto es de cinco días. El selector Más también permite avanzar 30 días de una vez. El calendario gregoriano comienza el 1 de enero del año 1. Los plazos de viaje se miden en horas. A medianoche se contabiliza el día anterior, se despachan suministros y avanzan obras, estudios y relaciones. Después se resuelven las llegadas y misiones de esa hora. Una escasez interrumpe el avance por lotes.

Los almacenes usan unidades enteras. Las rutas buscan el camino terrestre de menor esfuerzo y consumen madera. Cada viaje de mercancías tarda seis horas más una por cada tres puntos de esfuerzo o fracción. El historial conserva 90 días. Se puede consultar la campaña, una región o una localidad en períodos de uno, siete o treinta días. El detalle separa previsiones de movimientos efectivos. Los traslados dentro del ámbito elegido se distinguen del intercambio con el exterior.

## Natalidad y ayuda familiar

Cada cierre acumula 40 unidades por residente presente. Al alcanzar 365 000 se registra un nacimiento y se conserva la fracción restante. Equivale a 40 nacimientos anuales por mil habitantes en un año de 365 días. Con al menos dos residentes, alojamiento libre y reservas de dos días, una localidad de 20 personas necesita 457 días para crecer a 21. Una de 40 necesita 229. El progreso se pausa si faltan esas condiciones. Los viajeros con regreso previsto conservan su alojamiento.

En Economía, cada localidad puede financiar la ayuda a la natalidad. Cada 30 días subvencionados se pagan por adelantado tantas raciones como grupos de diez residentes, redondeando hacia arriba. Se respeta la reserva de dos días. El pago aparece en el libro. Cada día de ayuda eleva la tasa a 50 por mil 270 días después. La previsión supone que la población y las condiciones se mantienen. El modelo abstrae las edades, la mortalidad y los hogares individuales.

## Parcelas y barrios

El núcleo inicial dispone de 24 plazas. Cada obra reserva una parcela y cada conjunto de cabañas terminado añade 16 plazas. Construcción muestra el suelo compartido, el número total de edificios de cada clase y el cupo independiente en la celda propuesta. Pulsa las coordenadas para verla en el atlas.

| Terreno | Parcelas por celda | Con Cargas y caminos |
| --- | ---: | ---: |
| Montaña o costa | 4 | 5 |
| Bosque | 5 | 6 |
| Estepa | 6 | 7 |
| Llanura | 8 | 10 |
| Valle fluvial | 7 | 9 |

Cada cobertizo requiere un mínimo local de 30 de madera, cada cultivo 40 de alimento y cada taller 45 de cobre. Cada 25 puntos adicionales permiten otro del mismo tipo hasta tres en esa celda. La vivienda puede ocupar todas las parcelas libres. Cuando falta un solar apto, se buscan primero celdas ya ocupadas por la localidad y después celdas contiguas por un lado bajo su control. Se excluyen mar, cauces, centros vecinos, otras localidades y fundaciones en curso. La ubicación se asigna automáticamente. Las rutas pueden cruzar celdas urbanizadas. La ubicación de edificios se guarda por separado de los caminos y los movimientos militares.

Prueba con `dirau-115` en (94, 64). Al construir ocho conjuntos de viviendas sin investigar caminos, el octavo se sitúa en una segunda celda. La población sigue necesitando tiempo para ocupar las plazas libres.

## Desarrollo y relaciones

Cada localidad puede mantener una obra. El catálogo muestra los edificios cuya tecnología ya se conoce. Al asignar más personas se acorta el trabajo y se reduce la mano de obra disponible para producir. Las seis tecnologías del grafo tienen fases de experimentación y difusión. El conocimiento adquirido se comparte en toda la campaña.

Las delegaciones viajan, negocian durante 48 horas y regresan. La respuesta se resuelve con las condiciones del momento y la carga vuelve con la delegación. Las comunidades permiten exploración, trueque, alianzas, guerra, incursiones y paz. En Guerra, una incursión directa envía cuatro residentes, deja al menos cuatro en el asentamiento y requiere dos de madera, dos raciones operativas y una ración por cada 24 horas de viaje de ida y vuelta o fracción. No exige cobre ni declaración previa. Las alianzas y treguas impiden el ataque. La guerra comienza y el combate se resuelve al llegar. La agenda permite localizar a los expedicionarios en el mapa real. El informe queda en Guerra. No se dan órdenes tácticas individuales.

## Qué se genera

El contorno y los 25 centros de v4 permanecen fijos. El mundo ocupa 200 × 130 celdas. La coordenada visible empieza en (1, 1) y el identificador interno en cero. Cada celda terrestre pertenece al centro más cercano. La semilla determina el relieve, el drenaje, la humedad y los recursos. Los ríos se calculan sobre toda la superficie antes de presentar las fronteras. Cambiar de escala conserva la misma celda, sus recursos y sus vecinos.

La aptitud es una recomendación de 0 a 100. Pondera alimento (43 %), agua (33 %), madera (17 %) y cobre (7 %), con descuentos por inundación, salinidad y relieve. La capa de cobre permite buscar oportunidades que la puntuación general penaliza. Se puede ocupar cualquier celda libre fuera del mar y de los cauces si se dispone de provisiones. La fundación ocupa una sola celda y deja intactas las fronteras.

La capa «Territorio» emplea el color de la tribu y se puede ocultar en las tres vistas del atlas. Un contorno continuo indica control local. El área de influencia exterior se ve más clara y con borde discontinuo. La ficha identifica el campamento de referencia. Los límites son una estimación del alcance actual. No conceden derechos de uso o soberanía regional ni alteran los guardados.

Los vecinos se muestran en malva y compiten por las mismas celdas. La fórmula es común. Con p habitantes abastecidos se calcula g = máximo(0, √p − 1). El presupuesto de control es 2 + ⌊1,55g⌋ y el de influencia 5 + ⌊3,1g⌋. Cargas y caminos aplica un factor 1,15 antes de redondear hacia abajo y limitar a 16 y 30 puntos respectivamente. Se estima en 24 el censo de las comunidades sin población simulada. Cada centro conserva su control local. La proyección penaliza ascensos, bosque, montaña y cruces fluviales. La logística usa sus propios costes. Dos campamentos próximos pueden convertir parte de su influencia compartida en control en el corredor que los comunica. La ficha identifica las celdas reforzadas. Esta cooperación no amplía el perímetro exterior. En áreas solapadas se prioriza el control, luego el menor esfuerzo y por último el menor identificador de asentamiento.

## Comprobaciones desde la raíz

- `node --test prototype/origins/continuo/*.test.mjs` para generación y simulación.
- `node --test ci/preview.test.mjs` para el paquete y la regresión del repositorio.
- `node prototype/origins/continuo/browser.mjs` con Playwright y Chromium disponibles. Se pueden indicar las rutas del módulo ESM y el ejecutable mediante `PLAYWRIGHT_MODULE` y `CHROMIUM_EXECUTABLE`.
