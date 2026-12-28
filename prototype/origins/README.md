# Orígenes · primer poblamiento

Ensayo ficticio #115 para la entrada de la vista experimental. Sin fecha histórica. La unidad de tiempo es una estación de juego. Cuatro estaciones forman un ciclo. Cada aldea tiene habitantes, plazas, raciones estacionales y haces de madera enteros. Cada grupo parte de 50 personas, 55 plazas, 60 raciones y cero madera. Un territorio equivale a un emplazamiento, sin títulos provinciales.

Cada estación resuelve primero las llegadas y después la producción, consumo, pérdidas, crecimiento y aprendizaje. Cada habitante consume una ración. Hay crecimiento de dos personas con alimento suficiente de reserva y espacio. Una expedición de 15 personas sale de una aldea con 60 o más, 30 raciones y 10 haces. La mitad de la comida se consume en viaje y la madera se convierte en viviendas al llegar la estación siguiente. La población en tránsito sigue en el total, sin producir. Sólo se funda en un lugar explorado, libre y contiguo por un lado. El reconocimiento nunca transfiere control.

Los cuatro grupos usan la misma economía. Las otras tribus siguen un plan fijo sin acceso a las decisiones del jugador. La presencia se observa al explorar y al compartir frontera. La diplomacia básica se habilita con cada contacto. Se guarda la secuencia de órdenes para reproducir los movimientos en curso.

Verificación con Node 24 mediante `node --test prototype/origins/test.mjs` y la integración de #31. Las tasas son provisionales. No modela usos estacionales, tratados de soberanía, redes logísticas, lenguas (#217) ni guerras. El laboratorio conserva las partidas modernas y Los nueve pasos con guardados independientes.

## Primer recorrido

Pasa dos estaciones para descubrir las herramientas, construye cabañas en Alba y pasa otras tres. Elige Vega al sur y envía 15 personas. Guarda, avanza y comprueba la fundación. Al norte llega la expedición de Nara si nadie ocupa antes Manantial. Explorar un signo de interrogación gasta cinco raciones de Alba. Un acuerdo de paso permite explorar desde los poblados conocidos de la otra comunidad.

Los 35 emplazamientos comparten aristas. La geografía y los itinerarios de los otros tres grupos son fijos. El gris muestra suelo conocido libre, el gris oscuro terreno por explorar y «En ruta» una expedición observada. Los informes sobre lugares conocidos se actualizan cada estación. No se simula la caducidad de esos informes. El río es una referencia gráfica.

La producción base es 1,5 raciones por recolector o 1,8 con fuego, más tres por pradera. Cada dos leñadores recogen un haz, con herramientas uno por persona. El bosque aporta dos haces más. Se redondea hacia abajo. Tras el consumo se pierde un 10 % del sobrante, o un 2 % con conservación. Trabaja en madera el 20 % del poblado, ajustable al 10 % o 35 % al descubrir la división del trabajo. En las versiones 1 y 2, cada saber inicial tarda dos estaciones. Las cabañas dan 15 plazas por ocho haces. Con los cuatro saberes, 90 habitantes y 40 haces, una localidad puede convertirse en ciudad y ganar 40 plazas.

## Selección y primer cruce de tecnologías

Las partidas nuevas usan el [explorador de tecnología y aprendizaje de los habitantes](KNOWLEDGE.md). La versión 3 guarda la semilla, la tribu y la secuencia de órdenes. Las partidas anteriores conservan la versión original.

El selector cambia de territorio, hogar y nombre al iniciar partida. Dirau habita Alba, Ardan Ocaso, Lume Aurora y Nara Nevero. El jugador ocupa siempre la posición interna cero y el resto conserva sus rutas geográficas. Los guardados v1 se reproducen con Dirau, mantienen su repertorio de cuatro saberes sin ahumado manual y se exportan con el formato v1 (sin tribu). La versión 2 registra también la tribu. Las pruebas comparan cada orden contra las [implementaciones históricas originales](fixtures/README.md).

En la versión 2, la primera merma real sugiere el ahumado. Para ensayarlo se necesita fuego y además herramientas o conservación. La aldea inicial debe disponer de ocho haces y de doce raciones por encima de una reserva de una por habitante. Se descuentan los insumos una vez. Pueden seguir los otros estudios mientras transcurren dos estaciones de ensayo. Desde la estación posterior al cierre de la prueba, la merma baja al 1 %. Las cuatro tecnologías anteriores aún tienen aprendizaje automático.

## Entrega para la siguiente sesión

- #21 · El explorador y diez nodos están implementados en v3. Pendiente modelar profesiones productivas completas y separar perfiles por era con #219. Para el ferrocarril, exigir disponibilidad real de hierro y tracción compatible antes de probarlo. No introducir tecnologías electrónicas en la etapa inicial.
- #11 y #115 · Reemplazar los 35 polígonos sobre cuadrícula por cuencas y divisorias de relieve con aristas compartidas. Derivar la vecindad de esas aristas, nunca de las esquinas. Mantener identificadores y geometría históricos para las partidas guardadas.
- #1 · Separar era de inicio y tribu. Definir perfiles de Piedra y Bronce con saberes coherentes, recursos y vivienda por grupo. Conservar el acceso a la época moderna mediante ?version=principal. No trasladar automáticamente guardados entre motores.
- #217 · Lenguas e intérpretes después del contacto. #215 · Validación física en Android pendiente.

## Orígenes v4 · Expediciones

En la entrada de la vista experimental elige **Jugar a Orígenes v4**. Es una campaña separada en Alba. El enlace anterior y la época moderna siguen disponibles. Para jugar en local desde la raíz ejecuta `python3 -m http.server 8000 --bind 127.0.0.1` y abre http://127.0.0.1:8000/prototype/origins/v4/index.html (el enlace de regreso requiere el paquete de preview).

1. En **Región**, elige Pinar en el mapa y pulsa **Fundar en Pinar**. En **Viajes** pulsa Planificar, Reservar y Salir con la carga inicial. El último botón de la barra salta al próximo evento, la llegada en 12 horas.
2. Vuelve a **Región**, pulsa Preparar suministros y repite esos tres pasos. Avanza cinco días para ver la obra terminada.
3. En Región pulsa Ampliar Pinar. Prepara otro porte, marca Repetir y dale salida. Tras doce días comprueba la quinta persona y los viajes de retorno. El transporte a pie admite ocho unidades por persona.
4. En **Tecnología** elige Alba, pulsa Herramientas en el árbol, asigna personas y prioriza. Espera la difusión y encarga su fabricación en Alba. Los nodos oscuros permiten consultar requisitos pendientes.

La barra muestra estación, día y hora. 0× pausa, 1× avanza una hora por segundo y Más permite elegir ½×, 2×, 4× o 10×. El menú **Partida** agrupa Guardar, Cargar, Reiniciar y el regreso al laboratorio.

[Contratos](v4/README.md) · [Jornada y archivo v4](v4/game.md) · [Saberes](v4/learning.md) · [Viajes](v4/travel.md) · [Economía](v4/economy.md). El archivo de esta campaña usa una única ranura local v4, separada de las importaciones históricas. Los parámetros son de prueba.

Las campañas v4 nuevas incorporan [contacto civil con Nara](v4/contact.md). Mantén presencia en Pinar hasta el cierre diario, dedica una persona de Alba al aprendizaje y negocia el paso. Una unión voluntaria requiere otra decisión del consejo. Los primeros guardados v4 conservan el escenario sin Nara.

## Mapa del mundo de Orígenes v4

En **Región**, pulsa **− Mundo** para alejarte. Hay 25 regiones y 100 emplazamientos. Toca una región para abrir su mapa o elígela en el selector y pulsa **Acercar**. **Alba** devuelve la vista al valle. La escala y la selección no avanzan el reloj. El mapa muestra el relieve, la presencia propia y las rutas activas. Un informe de la comunidad exterior requiere residentes propios en la región.

Para probar un recorrido, abre **Sur**, pulsa **Fundar en Delta**, planifica, reserva y sal. El viaje desde Alba dura 32 h pasando por Runa. Vuelve a Región y pulsa Mundo para seguir la ruta. Avanza un día y salta al próximo evento. Ahora puedes consultar Delta, enviar suministros y observar a la comunidad local. En guardados v4 anteriores, el primer acceso al mundo pide confirmar la ampliación. La ranura guardada solo se sustituye al pulsar Guardar.

[Escenario de escala, reglas y límites](v4/world.md).
