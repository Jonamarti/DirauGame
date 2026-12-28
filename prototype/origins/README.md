# Orígenes · primer poblamiento

Ensayo ficticio #115 para la entrada de la vista experimental. Sin fecha histórica. La unidad de tiempo es una estación de juego. Cuatro estaciones forman un ciclo. Cada aldea tiene habitantes, plazas, raciones estacionales y haces de madera enteros. Cada grupo parte de 50 personas, 55 plazas, 60 raciones y cero madera. Un territorio equivale a un emplazamiento, sin títulos provinciales.

Cada estación resuelve primero las llegadas y después la producción, consumo, pérdidas, crecimiento y aprendizaje. Cada habitante consume una ración. Hay crecimiento de dos personas con alimento suficiente de reserva y espacio. Una expedición de 15 personas sale de una aldea con 60 o más, 30 raciones y 10 haces. La mitad de la comida se consume en viaje y la madera se convierte en viviendas al llegar la estación siguiente. La población en tránsito sigue en el total, sin producir. Sólo se funda en un lugar explorado, libre y contiguo por un lado. El reconocimiento nunca transfiere control.

Los cuatro grupos usan la misma economía. Las otras tribus siguen un plan fijo sin acceso a las decisiones del jugador. La presencia se observa al explorar y al compartir frontera. La diplomacia básica se habilita con cada contacto. Se guarda la secuencia de órdenes para reproducir los movimientos en curso.

Verificación con Node 24 mediante `node --test prototype/origins/test.mjs` y la integración de #31. Las tasas son provisionales. No modela usos estacionales, tratados de soberanía, redes logísticas, lenguas (#217) ni guerras. El laboratorio conserva las partidas modernas y Los nueve pasos con guardados independientes.

## Primer recorrido

Pasa dos estaciones para descubrir las herramientas, construye cabañas en Alba y pasa otras tres. Elige Vega al sur y envía 15 personas. Guarda, avanza y comprueba la fundación. Al norte llega la expedición de Nara si nadie ocupa antes Manantial. Explorar un signo de interrogación gasta cinco raciones de Alba. Un acuerdo de paso permite explorar desde los poblados conocidos de la otra comunidad.

Los 35 emplazamientos comparten aristas. La geografía y los itinerarios de los otros tres grupos son fijos. El gris muestra suelo conocido libre, el gris oscuro terreno por explorar y «En ruta» una expedición observada. Los informes sobre lugares conocidos se actualizan cada estación. No se simula la caducidad de esos informes. El río es una referencia gráfica.

La producción base es 1,5 raciones por recolector o 1,8 con fuego, más tres por pradera. Cada dos leñadores recogen un haz, con herramientas uno por persona. El bosque aporta dos haces más. Se redondea hacia abajo. Tras el consumo se pierde un 10 % del sobrante, o un 2 % con conservación. Trabaja en madera el 20 % del poblado, ajustable al 10 % o 35 % al descubrir la división del trabajo. Cada saber tarda dos estaciones. Las cabañas dan 15 plazas por ocho haces. Con los cuatro saberes, 90 habitantes y 40 haces, una localidad puede convertirse en ciudad y ganar 40 plazas.
