# Orígenes · Mundo continuo

Campaña experimental de [#115](https://github.com/Jonamarti/DirauGame/issues/115). Para jugar en local, ejecuta `python3 -m http.server 3000 --directory prototype/origins` desde la raíz y abre [el atlas](http://localhost:3000/continuo/).

## Qué se integra de cada versión

Consulta la [matriz de paridad, evidencias y dependencias](PARIDAD.md).

| Referencia | En la campaña continua | Pendiente |
| --- | --- | --- |
| Mundo moderno | Balance por recurso y ámbito, historial, desglose de entradas y salidas | Precios, presupuesto público, instituciones, elecciones y políticas |
| Orígenes v4 | Motor de reloj y agenda, viajes, personas y carga fuera del campamento, obras y conocimiento por fases | Aprendizaje por individuo y difusión entre localidades |
| Mundo continuo | Atlas por semilla, fundación libre, logística, control territorial y comunidades vecinas | Navegación marítima, fronteras políticas y conquista territorial |

Las ediciones anteriores se conservan como referencia. Esta campaña usa la clave local `dirau.origins.continuo.civil.v1` y permite exportar e importar sus propios archivos JSON. Las campañas civiles anteriores conservan sus plazos, su censo y su modelo de natalidad. Las nuevas partidas de la interfaz usan el ritmo 2. Para reproducirlas desde el laboratorio usa `start(seed, tribe, 2)`. Sin tercer argumento se mantienen los escenarios de referencia.

## Primera fundación y exploración

Las nuevas partidas comienzan con 40 adultos, 20 alimentos y 10 maderas. El primer campamento dispone de 48 plazas. En las siguientes fundaciones elige entre 6 y 24 adultos (10 por defecto). Deben quedar al menos seis adultos y mantenerse los puestos ocupados en origen. El traslado reserva diez maderas y ocho alimentos más uno por pareja, redondeando al alza. Cada asentamiento secundario comienza con 24 plazas. Los menores permanecen en origen.

La semilla y el pueblo determinan el punto de partida interior. El rombo dorado indica la posición de la tribu y el círculo señala la selección. La vista inicial presenta la aptitud en rojo, amarillo y verde. «Ver mi tribu» vuelve al punto de partida. La agenda permite localizar el destino y consultar la fase actual, sus horas pendientes y la fecha prevista de fundación. Al terminar el primer campamento, la capa de aptitud cambia a relieve.

La tribu observa diez celdas a su alrededor. Las zonas desconocidas quedan oscuras y las ya recorridas se conservan atenuadas. Es posible intentar una fundación a ciegas si existe una ruta terrestre y el emplazamiento está libre. Tras fundar, selecciona una zona oscura o recordada y elige un radio de 1 a 10 celdas para dos exploradores. El recorrido revela hasta cuatro celdas de radio. Al terminar el reconocimiento se descubre el círculo completo, con dos celdas extra si la altitud central alcanza 60. Cada celda terrestre del círculo elegido cuesta un punto, con uno adicional en bosque, dos adicionales en montaña y uno adicional por río. La pareja cubre ocho puntos por hora y consume una ración por cada 24 horas o fracción de la misión completa. El campamento reserva sus plazas. El avistamiento de una comunidad queda fechado y permite intentar el primer contacto al regresar, sujeto a alcance, conexión terrestre y suministros. Con 24 residentes abastecidos el radio visual es de trece celdas. La población y los caminos lo amplían hasta dieciséis. Las celdas urbanizadas propias permanecen visibles.

## Prueba de suministros en Albor

1. Con la semilla `dirau-115`, selecciona (158, 26) y funda **Vega**. Avanza hasta cada evento de la agenda. Al viaje le siguen 12 horas de reconocimiento y 24 de obra.
2. Avanza dos días. En Economía, abre Madera para consultar la producción diaria de Vega y sus movimientos.
3. Funda **Mina** en (147, 23). Elige ocho adultos para reproducir el ejemplo. Salen doce raciones y diez maderas del campamento conectado con recursos y menor esfuerzo de viaje. La primera expedición de la partida recibe su dotación del exterior.
4. Programa tres raciones diarias de Vega a Mina. Al cierre salen del almacén de Vega. Consulta la carga en tránsito y avanza hasta su llegada. Quitar la ruta cancela las siguientes salidas y deja terminar los viajes en curso.

## Tiempo y economía

La barra permite pausar, cambiar la velocidad, avanzar una hora o un día y saltar al próximo evento conocido. Sin eventos previstos, el salto es de cinco días. El selector Más también permite avanzar 30 días de una vez. El calendario gregoriano comienza el 1 de enero del año 1. Los plazos de viaje se miden en horas. A medianoche se contabiliza el día anterior, se despachan suministros y avanzan obras, estudios y relaciones. Después se resuelven los encargos de taller, las entregas y regresos y las misiones de esa hora. Una escasez interrumpe el avance por lotes.

Los almacenes usan unidades enteras. Las rutas buscan el camino terrestre de menor esfuerzo y consumen madera. Cada viaje de mercancías tarda seis horas más una por cada tres puntos de esfuerzo o fracción. El historial conserva 90 días. Se puede consultar la campaña, una región o una localidad en períodos de uno, siete o treinta días. El detalle separa previsiones de movimientos efectivos. Los traslados dentro del ámbito elegido se distinguen del intercambio con el exterior.

## Natalidad y ayuda familiar

Las partidas nuevas agrupan a las mujeres por tiempo restante hasta los 43 años, hijos nacidos y límite de hijos. Los 40 adultos iniciales incluyen 20 mujeres en cinco grupos de cuatro. Los límites varían entre uno y cinco hijos. Cada nacimiento pasa una mujer al grupo siguiente, dando prioridad a quienes tienen menos hijos y, en empate, mayor edad. El límite es un máximo experimental, sin garantía de alcanzarlo.

Cada mujer de 18 a 42 años con margen aporta 200 unidades al día. Al alcanzar 365 000 se registra un nacimiento y se conserva la fracción. Con cinco mujeres elegibles se tarda un año y con veinte se tardan 92 días. Se necesitan dos adultos, vivienda libre y dos días de alimento. Si faltan, se pausa el progreso y continúa el envejecimiento. Las expediciones trasladan una fracción proporcional de los grupos y conservan sus límites e hijos previos. El progreso parcial queda en la localidad. Las mujeres en misión envejecen sin aportar nacimientos. Los nuevos adultos se incorporan a las cohortes de forma alterna. A los 43 años dejan de aportar nacimientos y siguen en el censo adulto.

En guardados anteriores se acumulan 40 unidades por residente y día. Estos guardados carecen de historial de hijos por mujer.

En Economía, cada localidad puede financiar la ayuda a la natalidad. Cada 30 días subvencionados se pagan por adelantado tantas raciones como grupos de diez residentes, redondeando hacia arriba. Se respeta la reserva de dos días. El pago aparece en el libro. Cada día de ayuda eleva la tasa a 250 por mil mujeres elegibles (50 por mil residentes en campañas anteriores) 270 días después. La previsión supone que la población y las condiciones se mantienen. Cada nacimiento añade un menor que come y ocupa vivienda. Tras 5 840 cierres diarios pasa a la población adulta, incluso si la vivienda está llena. Es una edad laboral de 16 años de 365 días elegida para el prototipo. Los residentes iniciales y los de guardados sin edades se consideran adultos. Faltan vejez, mortalidad natural y hogares.

## Censo y reparto de oficios · #229

En **Economía → Censo y reparto de oficios**, selecciona una localidad. Los presentes se dividen en menores, adultos reservados para obra, estudio, taller o guardia y adultos disponibles para producir. Los residentes incluyen también a quienes van a regresar, separando a los heridos de los demás ausentes. Las bajas mortales quedan fuera. Los colonos en viaje dejan el censo de origen al partir, salvo si se cancela la fundación y regresan. Al volver, los heridos se reincorporan de inmediato.

Para reproducir el caso de Albor, completa los tres primeros pasos de la prueba de suministros. En Mina elige Manual, asigna ocho agricultores y deja los demás oficios a cero. Aplica el reparto. Obtienes dos raciones por día para ocho personas. En Guerra, asigna cuatro a la guardia. Quedan cuatro agricultores y falta una ración diaria. Comprueba la reserva prevista, programa el envío de Vega y retira la ruta tras el primer despacho. Al liberar la guardia vuelves a producir dos raciones diarias. La prueba `labor-campaign.test.mjs` también envía exploradores y compara el avance por horas con una recarga en tránsito.

- El modo equilibrado conserva la rotación de generalistas y los rendimientos anteriores, multiplicados por adultos disponibles / 24. Las partidas sin `camp.labor` usan este modo.
- Las prioridades automáticas y los cupos manuales se ajustan al censo con el método de Webster. El desempate sigue el orden de los oficios. Se guarda la proporción original para recuperar los puestos al regresar. Si todos los cupos eran cero, se usan pesos iguales.
- En estos repartos, doce agricultores o recolectores producen el alimento base de la parcela. Seis agricultores aportan además la bonificación alimentaria completa. Seis leñadores o seis mineros obtienen el rendimiento de referencia de su recurso. La escasez del día anterior reduce el cobre. El cálculo diario original redondea hacia abajo al cierre. Con jornadas activadas se conserva el resto.
- La comparación previa muestra la reserva tras las raciones locales. Consulta el balance para los transportes. Activa las jornadas para aplicar estaciones, reservas y aprendizaje.

### Taller y transporte

[Campaña reproducible de Vega a Mina](CICLO.md) · [Pruebas, límites y rendimiento](EVIDENCIA-229.md)

En **Economía → Censo y reparto de oficios**, selecciona **Automático · Taller y transporte** o reparte los adultos disponibles en manual. Los pesos automáticos de agricultura, recolección, tala, minería, artesanía y transporte son 6, 6, 4, 2, 3 y 3. En manual se añaden a los cupos guardados los especialistas ya comprometidos y se descuentan antes de repartir los libres. La guardia, las expediciones, las obras y el estudio solo pueden tomar adultos libres. El modo equilibrado permite a los generalistas salir tras contabilizar el día. Las prioridades exclusivas de alimento, madera y cobre carecen de porteadores. Cambiar el reparto conserva todos los encargos activos.

**Fabricar tablón** requiere investigar Herramientas y construir un Cobertizo forestal. El conocimiento permite construirlo. Cada localidad admite un lote simultáneo aunque tenga varios cobertizos. Un adulto y dos unidades de madera quedan comprometidos durante 12 horas de referencia. Con jornadas se muestra la duración ajustada antes de encargar. La salida de madera se anota al reservar, con asiento inverso si se cancela antes del vencimiento. Al terminar se acredita un tablón y se libera al artesano. Se puede transportar. No otorga bonificaciones.

En **Rutas de suministro** se indica la capacidad de cada ruta aislada con el inventario actual. A medianoche se atienden en orden de registro tras producción y raciones. Cada expedición toma la mayor carga entera posible según pedido, existencias, madera de transporte y cinco unidades por porteador libre. Requiere el techo de carga / 5 adultos. El coste en madera es techo(esfuerzo / 24) × techo(carga / 8), con divisores 32 y 12 si hay caminos. Los bienes salen una vez y pasan a destino tras 6 + techo(esfuerzo / 3) horas. El regreso recorre el camino inverso durante el mismo plazo. Cancelar elimina los próximos despachos. Los viajes en curso continúan. La agenda y el mapa muestran ambos trayectos.

El personal de porte conserva residencia, plaza y ración en origen. El censo físico lo contabiliza como ausente hasta su regreso. La demografía sigue usando la población administrativa de la localidad. Los vencimientos horarios, carga, personas y camino permiten reconstruir la posición y la agenda al cargar. La versión 2 admite campos opcionales. Un inventario antiguo sin tablones equivale a cero, los cupos manuales antiguos conservan cuatro oficios y las cargas anteriores sin dotación terminan sin crear trabajadores. No se toca la recuperación de expediciones fundacionales de la PR #228.

Los pesos, la receta y la capacidad son valores de prueba en `labor.mjs`, `craft.mjs` y `logistics.mjs`. No tienen valor histórico ni fijan el equilibrio final.

### Jornadas por horas

En **Economía → Censo y reparto de oficios**, selecciona una localidad y pulsa **Activar jornadas por horas**. La decisión es permanente para esa localidad. A las 00 h empieza de inmediato. Si el día está en curso, se conserva su cierre diario y el nuevo cálculo empieza a la medianoche siguiente. Las localidades sin activar mantienen las reglas anteriores.

Prueba de referencia en Vega, con el ritmo anterior y 24 adultos, antes de fundar Mina. A medianoche asigna los 24 a agricultura. Al mediodía ya han acumulado diez raciones. Cambia a 24 leñadores. El cierre conserva las diez raciones y añade ocho de madera antes de restar consumos. En modo equilibrado, movilizar cuatro adultos a mediodía da nueve raciones y deja un sexto para el día siguiente. La previsión usa el trabajo ya hecho y supone que el reparto actual continuará. Una llegada o una orden posterior puede cambiarla.

La simulación integra el tiempo transcurrido entre eventos. Cada hora computa 1/24 del rendimiento diario de alimento, madera y cobre, con los trabajadores y las condiciones vigentes durante ese tramo. Es una distribución del rendimiento durante el día, sin turnos de descanso individuales. La tarifa diaria se redondea a 1/120 000 de bien y se multiplica por las horas en enteros. Cada 2 880 000 puntos producen una unidad al cierre. El resto queda en `camp.shift`, separado del almacén y del libro hasta que se completa una unidad. Guardar durante la jornada conserva el acumulado. El taller mantiene sus propios vencimientos.

Los regresos de porteadores guardan la cantidad entregada para validar la dotación. Se mantienen los archivos de main anteriores a #230. Los archivos de prueba de esa rama con un regreso activo sin cantidad deben terminar el regreso en la versión de origen antes de importarse.

### Estación, recursos y carreras

Con jornadas activas, abre **Estación, recursos y carreras**. El panel muestra las reservas naturales antes de la próxima hora, los límites de producción, la práctica local y el requisito del siguiente rango. Al modificar el reparto, consulta **Efecto del reparto en los oficios** antes de aplicar. El cambio no altera las horas ya trabajadas.

Cada oficio acumula una hora colectiva por hora de actividad en la localidad, independientemente del tamaño del equipo. Taller y porte cuentan el tiempo de encargo y viaje real, incluido el regreso. Las plazas libres de esos oficios no generan práctica. La extracción se interrumpe al agotarse la reserva. Se guarda la experiencia del grupo y se separa a quienes están adaptándose por horas restantes. No hay historiales personales.

| Rango | Horas acumuladas | Requisito adicional a los anteriores | Mejora |
|---|---:|---|---:|
| Generalista | 0 | Ninguno | 0 % |
| Aprendiz | 24 | Ninguno | 0 % |
| Especialista | 120 | Tecnología del oficio | 5 % |
| Maestro | 360 | Un edificio terminado | 10 % |
| Encargado | 720 | Dos edificios terminados | 15 % |
| Oficial | 1 440 | Tres edificios, 40 plazas y Cargas y caminos | 20 % |

Agricultura requiere Siembra, recolección requiere Fuego y minería requiere Cobre trabajado. Tala, construcción e investigación requieren Herramientas. Artesanía requiere Carpintería, transporte requiere Cargas y caminos y milicia requiere Lanzas.

Las primeras 24 horas de actividad consolidan el reparto inicial. A partir de entonces, cada incorporación por cambio de reparto a un oficio extractivo rinde un 20 % menos durante 12 horas de práctica. El efecto se pondera por la proporción de recién incorporados. Al reducir una dotación se retiene al personal más experimentado. Los regresos sin cambio de reparto mantienen el oficio. Las tareas discretas aplican la adaptación durante las primeras 12 horas acumuladas del oficio, incluso si se interrumpen.

**Prueba en Vega con el ritmo anterior.** Con el reparto equilibrado, tras un día de jornadas cambia los 24 adultos a tala. Se adaptan los 18 que se incorporan. Durante medio día el equipo rinde al 85 %. En invierno, sin herramientas y con bosque suficiente, se obtienen 14 unidades de madera y se conserva la fracción de 0,8. Para llegar a oficial en agricultura, mantén agricultores, estudia Herramientas, Siembra y Cargas y caminos y construye cabañas, cobertizo y parcela. Con 60 días efectivos de agricultura puedes comprobar el 120 % en el informe. La prueba `productivity.test.mjs` recorre esa progresión y el cambio de estación.

Los porcentajes se aplican al rendimiento del oficio antes de los límites. Con al menos 105 % efectivo, los porteadores ahorran una madera por viaje (mínimo una), construcción e investigación ahorran un día (mínimos de uno y dos) y la guardia reduce un punto adicional de presión de hostigamiento. El plazo del lote se fija al encargar. Se divide la duración base de 12 h por el factor artesanal, la alimentación (50–100 %), el rendimiento de verano (95 %, resto del año 100 %) y la mejora de Carpintería (110 %). Se redondea hacia arriba a horas completas.

#### Extracción y reservas

Las reservas pertenecen al terreno de la sede de cada localidad. Las instalaciones amplían los topes. Se mantiene la fórmula de rendimientos del terreno y edificios. Con Herramientas, alimento y cobre ganan un 5 % además de la mejora de tala existente. Según las raciones cubiertas en el cierre anterior, el alimento rinde entre el 60 y el 100 %, la madera entre el 50 y el 100 % y el cobre entre el 0 y el 100 %. El taller de cobre gasta una unidad de carbón vegetal o, si falta, una de madera del almacén en la primera hora del día en que mejora la extracción. Sin combustible solo queda la extracción básica. El libro registra el gasto una sola vez.

| Bien | Reserva máxima según potencial de la celda | Recuperación diaria antes de ajustar por estación | Tope diario |
|---|---|---|---|
| Alimento | 4 × alimento + agua | 0,12 × alimento + 0,04 × agua | 20 + 8 por parcela |
| Madera | 4 × madera | 0,08 × madera | 16 + 6 por cobertizo |
| Cobre | 4 × cobre | Ninguna | 12 + 5 por taller |

A las 00 h, antes de la primera extracción, se recuperan los renovables hasta su máximo. Cada hora se obtiene el mínimo entre la reserva restante, 1/24 del tope y 1/24 del rendimiento ajustado, en puntos enteros. En orden alimento, madera y cobre, los factores estacionales de producción y regeneración son 100/100/100 % en invierno (diciembre a febrero), 110/100/95 % en primavera, 85/95/110 % en verano y 105/110/105 % en otoño. Son parámetros de juego. El agotamiento por parcela, la rotación de cultivos y las cadenas industriales detalladas corresponden a P0.2.

### Cuando faltan alimentos o vivienda

Economía muestra las plazas disponibles después de reservar los regresos y proyecta 30 cierres. Mantiene fijos el reparto, los conocimientos y la alimentación iniciales y suma únicamente las entregas ya en camino. Con jornadas, cada cierre proyectado arrastra sus fracciones y contempla las estaciones, la experiencia y las reservas naturales. Una entrega a medianoche se contabiliza después de las comidas de ese cierre. La previsión incluye nacimientos y ayudas, pero no anticipa futuras salidas, guerras ni cambios de empleo.

La moderación voluntaria sustituye a la ayuda y viceversa. Cada día de moderación programa una tasa de 150 por mil mujeres elegibles para 270 días después, frente a los 200 normales o 250 con ayuda (30, 40 y 50 en guardados anteriores). Cambiar de política respeta los días ya programados. El límite de vivienda y las reservas mínimas interrumpen la acumulación de nacimientos sin quitar habitantes. Una escasez inmediata requiere suministro o producción adicional, pues la moderación no reduce la demanda de quienes ya viven allí.

## Parcelas y barrios

El núcleo inicial dispone de 48 plazas en el ritmo nuevo y 24 en el anterior. Cada obra reserva una parcela y cada conjunto de cabañas terminado añade 16 plazas. Construcción muestra el suelo compartido, el número total de edificios de cada clase y el cupo independiente en la celda propuesta. Pulsa las coordenadas para verla en el atlas.

| Terreno | Parcelas por celda | Con Cargas y caminos |
| --- | ---: | ---: |
| Montaña o costa | 4 | 5 |
| Bosque | 5 | 6 |
| Estepa | 6 | 7 |
| Llanura | 8 | 10 |
| Valle fluvial | 7 | 9 |

Cada cobertizo requiere un mínimo local de 30 de madera, cada cultivo 40 de alimento y cada taller 45 de cobre. Cada 25 puntos adicionales permiten otro del mismo tipo hasta tres en esa celda. La vivienda puede ocupar todas las parcelas libres. Cuando falta un solar apto, se buscan primero celdas ya ocupadas por la localidad y después celdas contiguas por un lado bajo su control. Se excluyen mar, cauces, centros vecinos, otras localidades y fundaciones en curso. En Construcción, Celda de obra permite elegir cualquier candidato válido antes de contratar. Automática usa el primer candidato. El núcleo vuelve a comprobar terreno, control, reservas y cupos al confirmar. Las rutas pueden cruzar celdas urbanizadas. La ubicación de edificios se guarda por separado de los caminos y los movimientos militares.

Prueba con `dirau-115` en (94, 64). Al construir ocho conjuntos de viviendas sin investigar caminos, el octavo se sitúa en una segunda celda. La población sigue necesitando tiempo para ocupar las plazas libres.

## Desarrollo y relaciones

Cada localidad puede mantener una obra. El catálogo muestra los edificios cuya tecnología ya se conoce. Al asignar más personas se acorta el trabajo y se reduce la mano de obra disponible para producir. Las quince tecnologías del grafo tienen fases de experimentación y difusión. El conocimiento adquirido se comparte en toda la campaña.

Las delegaciones viajan, negocian durante 48 horas y regresan. La respuesta se resuelve con las condiciones del momento y la carga vuelve con la delegación. Las comunidades permiten exploración, trueque, alianzas, guerra, incursiones y paz. En Guerra, una incursión directa envía cuatro residentes, deja al menos cuatro adultos en el asentamiento y requiere dos de madera, dos raciones operativas y una ración por cada 24 horas de viaje de ida y vuelta o fracción. La incursión básica no exige cobre ni declaración previa. Con Cobre trabajado aparece una segunda opción. Carga una unidad de cobre al salir y la consume al entrar en combate. Las alianzas y treguas impiden el ataque. La guerra comienza al llegar y la guardia local entra en combate. La agenda permite localizar a los expedicionarios en el mapa real. El informe queda en Guerra. No se dan órdenes tácticas individuales.

### Investigación continua

En las nuevas partidas, cada unidad de estudio del catálogo equivale a 45 días. Dos investigadores se reparten los ensayos y comparten el último día de difusión. Sin bonificaciones, Herramientas requiere 90 días con una persona y 46 con dos. Con dos personas y recursos suficientes se alcanza Bronce en 386 días siguiendo su ruta directa. Las obras mantienen su duración.

En Economía, abre Investigación automática, elige pueblo, rama, uno o dos adultos y una reserva mínima equivalente a 2, 5 o 10 días de raciones. El plan inicia un estudio al activarlo si hay medios y vuelve a evaluar el siguiente después del cierre diario, incluidas las consecuencias diplomáticas. Los materiales se cargan una vez en el libro. Los investigadores consumen las raciones normales y salen del equipo productivo. La reserva se comprueba al gastar y no inmoviliza alimento frente a otras órdenes. Una orden manual en curso termina antes de aplicar el nuevo plan. Volver a manual conserva el trabajo contratado.

Agricultura, producción y defensa persiguen su rama y los requisitos de acceso. Necesidades actuales prioriza alimento si queda para menos de cinco días, después defensa si hay guerra y producción en paz. La prioridad de rama vale 100, las demás 50 en el plan general. Los requisitos heredan un punto menos por salto. Se elige entre opciones asequibles por prioridad, duración base y orden estable de catálogo. Los bloqueos se vuelven a comprobar a diario. No se usa un generador aleatorio.

El grafo admite rutas alternativas y requisitos simultáneos. Piedra, agricultura temprana, Bronce, Hierro y Acero dependen de conocimientos, sin fecha mínima ni penalización de calendario. Se puede llegar al Hierro mediante Carpintería, Hornos y Cobre trabajado sin pasar por Bronce. La notificación de fin recoge también los estudios completados en saltos largos. Las obras terminadas indican localidad y coordenadas.

Sin jornadas activas, la práctica local se acumula por jornada abastecida con cultivo y productores, con cobertizo o taller y productores, o con guardia activa. A los cinco días, las técnicas relacionadas ahorran una jornada de investigación, con mínimo de dos. Con jornadas activas, cada 24 horas de práctica de agricultura, artesanía o milicia cuentan para esa bonificación sin perder los días ya acreditados. La experiencia es colectiva. La elección de áreas y la valoración de oportunidades toman como referencia los dominios y rutas de aprendizaje de [Dynasty Game](https://github.com/Jonamarti/dynasty_game/tree/HEAD/src/sim/knowledge).

## Incursiones sobre el atlas

Para probarlo con la semilla `dirau-115`, funda Vega en (158, 26), abre Guerra y elige la comunidad de (158, 28). Moviliza la incursión, avanza al siguiente evento y pulsa Localizar incursión. Los indicadores verde y rojo cuentan combatientes disponibles. Puedes esperar, ordenar un asalto para la siguiente ronda o retirarte. La retirada inicia el viaje de vuelta y mantiene la guerra. El botín entra en el almacén al regreso.

- El reloj de la interfaz se detiene al contacto y al cierre de cada ronda, incluso al saltar 30 días. El motor sin interfaz permite resolver todo el intervalo solicitado.
- La marcha y la exploración usan el esfuerzo acumulado de la ruta logística. La duración de cada tramo es proporcional a su coste. Cambiar entre cauce y tierra añade dos puntos. La carga, las misiones y la cámara usan la misma posición. La milicia observa un radio de cuatro celdas, dos en bosque y seis desde altura 60. Es un radio local, sin oclusión por rayos.
- La guardia inicial es 8 más la parte entera de la altura dividida entre 15, con máximo de 12. No se recupera ni hostiga a distancia durante el encuentro. La defensa suma un punto por cobertura de bosque o montaña, otro al subir 12 o más en el último paso y otro si se entra desde un río.
- Hay hasta tres rondas de seis horas. Presión propia = 2 × efectivos + herramientas (1) + equipo de taller (1 a 4) + parte entera de moral / 20. Defensa = guardia + terreno + fortificación + parte entera de moral rival / 20. Un asalto por encuentro suma dos de presión y cuesta 18 de moral adicional. El margen es presión menos defensa.
- La moral inicial es 80 y 65. Cada ronda se pierden 9 y 8 respectivamente, más cuatro por punto de margen adverso. Margen ≤ 0 causa una herida propia y ≥ 0 una rival. Con margen ≤ −6 o ≥ 5 hay además una muerte en el bando perjudicado, sin superar sus efectivos. Se resuelve simultáneamente. Con moral propia ≤ 25 o sin efectivos se vuelve, incluso en empate. Si la rival cae a 20 o pierde su guardia, se cargan hasta cuatro raciones. Los heridos dejan de combatir y se reincorporan al regresar. La guardia es agregada y el hostigamiento entre encuentros sigue siendo abstracto.
- La partida guarda los plazos, la orden de asalto y el estado de cada encuentro. La carga reproduce las rondas desde el estado inicial y rechaza resultados incoherentes.

### Guardia y material de combate

Guerra permite asignar cero, dos o cuatro adultos a la guardia del asentamiento seleccionado en Desde. Cada pareja abastecida absorbe un punto de presión en el primer hostigamiento con amenaza efectiva del día. Esos adultos quedan excluidos del resto de trabajos y viajes. La guardia protege el asentamiento sin reclamar celdas adicionales.

Una incursión fija su preparación al salir. Lanzas evita la primera herida no mortal del encuentro y Arco reduce la moral inicial rival de 65 a 57. La opción equipada utiliza la mejor técnica disponible. Cobre, Hierro y Acero cuestan provisionalmente 1, 2 y 3 unidades de cobre y suman 1, 3 y 4 de presión. En Bronce, la partida lleva un equipo fabricado en el taller y gana 2 de presión. El equipo se consume al entrar en combate. Una incursión de bronce ya enviada en un guardado anterior conserva el cobre pagado y su preparación.

Tras una incursión, si sigue en guerra, la comunidad puede invertir cuatro de madera de sus propias reservas en una fortificación. Reserva un cierre para pagar y otro para terminar. El combate interrumpe la obra y durante la obra no hostiga. Cada incursión permite una mejora hasta +4 de defensa. Sólo se conoce el estado actualizado dentro de la visión.

### Escala y siguiente ampliación

La unidad actual es una expedición y el encuentro ocupa una celda. La ruta usa coordenadas fraccionarias entre centros. Dibujar más cerca no crea recursos, parcelas ni soldados adicionales. Sólo las misiones activas tienen plazos. La búsqueda de ruta conserva hasta 128 trayectos por mundo.

Posponer la subdivisión hasta tener maniobras dentro de una celda. Para ese paso, generar bajo demanda coordenadas locales (celda, u, v) desde semilla e identificador, asociar vados y puentes a la arista compartida y mantener población e inventarios en la localidad. Guardar sólo cambios persistentes y fuerzas activas. Separar las huellas de edificios de la transitabilidad permitirá que caminos y unidades atraviesen barrios. Una muralla sí deberá modificar las aristas de acceso.

## Qué se genera

El contorno y los 25 centros de v4 permanecen fijos. El mundo ocupa 200 × 130 celdas. La coordenada visible empieza en (1, 1) y el identificador interno en cero. Cada celda terrestre pertenece al centro más cercano. La semilla determina el relieve, el drenaje, la humedad y los recursos. Los ríos se calculan sobre toda la superficie antes de presentar las fronteras. Cambiar de escala conserva la misma celda, sus recursos y sus vecinos.

La aptitud es una recomendación de 0 a 100. Pondera alimento (43 %), agua (33 %), madera (17 %) y cobre (7 %), con descuentos por inundación, salinidad y relieve. La capa de cobre permite buscar oportunidades que la puntuación general penaliza. Se puede ocupar cualquier celda libre fuera del mar y de los cauces si se dispone de provisiones. La fundación ocupa una sola celda y deja intactas las fronteras.

La capa Territorio dibuja sólo el control civil, que permite ampliar barrios en celdas contiguas. La visión indica qué se puede observar ahora. Fuera de visión queda el terreno atenuado con un marcador gris para las comunidades conocidas y su último estado fechado. Se conservan las observaciones de los viajes aunque se salten varias horas. Un guardado antiguo sin fecha muestra información desconocida. Para actualizar datos y volver a actuar sobre una comunidad, envía exploradores y detén el reloj al llegar. La geografía permanece fija. Los asentamientos propios tienen información directa.

El alcance exterior, antes llamado influencia, se mantiene como cálculo interno de apoyo entre poblaciones. No se presenta como un tercer tipo de posesión.

Los vecinos se muestran en malva y compiten por las mismas celdas. La fórmula es común. Con p habitantes abastecidos se calcula g = máximo(0, √p − 1). El presupuesto de control es 2 + ⌊1,55g⌋ y el de influencia 5 + ⌊3,1g⌋. Cargas y caminos aplica un factor 1,15 antes de redondear hacia abajo y limitar a 16 y 30 puntos respectivamente. Se estima en 24 el censo de las comunidades sin población simulada. Cada centro conserva su control local. La proyección penaliza ascensos, bosque, montaña y cruces fluviales. La logística usa sus propios costes. Dos campamentos próximos pueden convertir parte de su influencia compartida en control en el corredor que los comunica. La ficha identifica las celdas reforzadas. Esta cooperación no amplía el perímetro exterior. En áreas solapadas se prioriza el control, luego el menor esfuerzo y por último el menor identificador de asentamiento.

## Comprobaciones desde la raíz

- `node prototype/origins/continuo/campaign-stress.mjs` ejecuta 730 días con 1, 8 y 24 localidades abastecidas, hasta nueve incursiones y recarga al año. El escenario a capacidad completa aísla los costes del calendario y no prueba el equilibrio de subsistencia.
- `node --test --test-isolation=none prototype/origins/continuo/*.test.mjs` para generación y simulación.
- `node --test ci/preview.test.mjs` para el paquete y la regresión del repositorio.
- `node prototype/origins/continuo/browser.mjs` con Playwright y Chromium disponibles. Se pueden indicar las rutas del módulo ESM y el ejecutable mediante `PLAYWRIGHT_MODULE` y `CHROMIUM_EXECUTABLE`.

### Muestra de equilibrio

`node prototype/origins/continuo/raid-balance.mjs` prueba desde la sede recomendada de doce semillas, con reservas suficientes y sin arrastrar daños entre frentes. En 108 encuentros sin tecnología hubo 74 victorias, 17 resistencias y 17 retiradas. Asaltar en la primera ronda redujo los fallecidos de 17 a 1 sin cambiar el reparto de victorias. Herramientas elevó las victorias a 91 y equipar cobre a 107. Sigue pendiente contrarrestar la ventaja tecnológica con el desarrollo de los vecinos y medir el coste de reponer equipo en campañas sin reservas artificiales.

## Campaña continua · novedades de #229 desde P0.1

- En **Economía → Censo y reparto de oficios → Producto**, elige **Carbón vegetal**. El cobertizo reserva dos de madera y un artesano durante 12 horas base. Produce tres unidades de combustible. Cada una puede abastecer un día de mejora de cobre con jornadas horarias. Cancelar devuelve la madera. Los encargos antiguos sin producto siguen dando un tablón y la ausencia de carbón equivale a cero.
- En **Economía** ordena el balance y abre un bien para consultar fechas y contrapartes. El cierre libre excluye la madera reservada. El compromiso y el tránsito son actuales, incluso al consultar días anteriores. Las entregas del período ya están incluidas en los movimientos. No las sumes de nuevo al cierre.
- En **Población**, la capacidad alimentaria equivale a cuatro personas por unidad entera de producción media diaria prevista a 30 días. El margen descuenta residentes y retornos de la menor capacidad entre comida y vivienda. No garantiza suministro diario. Revisa también la fecha de déficit.
- En **Registro** puedes activar la pausa al cierre por reservas inferiores a dos raciones diarias de la localidad. Los avisos priorizan los déficits y llevan al mapa. La preferencia dura hasta recargar. La pausa por falta efectiva de alimento sigue activa siempre.
- En **Investigación automática → Prioridad**, elige un objetivo. Se comparan vías alternativas por duración nominal, se omiten conocimientos adquiridos y se respetan el personal y la reserva elegidos. El plan espera si no puede financiar el siguiente estudio. Al alcanzar la meta deja de iniciar estudios.
- En guerra se puede ofrecer una paz de tres días por tres de alimento o diez días por ocho. La delegación lleva la carga además de sus raciones y entrega los bienes al acordar la paz. No hay contraofertas todavía.

### Fundir cobre

Con **Hornos**, jornadas por horas y un taller de cobre, al cierre se recupera una unidad de mineral por cada dos unidades enteras de cobre extraído ese día. Se descarta el resto impar. El mineral representa material aprovechable de la misma extracción. La veta se descuenta una sola vez. La fundición no genera más mineral.

En **Economía → Censo y reparto de oficios → Producto → Fundir cobre**, un artesano del taller transforma dos minerales y un carbón vegetal en una unidad de cobre. El lote tiene la misma duración base y ajustes que los demás encargos. El taller exige Cobre trabajado y Hornos. Reservar aparta ambos insumos del almacén, cancelar los devuelve y completar acredita solo el metal. Puedes enviar el mineral por las rutas habituales. Los guardados anteriores empiezan sin mineral.

Son proporciones experimentales. El cobre nativo sigue disponible. La extracción sigue limitada por la veta de cobre.

### Del mineral de estaño a la incursión

En el mismo taller con Hornos y jornadas activas, cada cuatro cobres enteros extraídos en un día se recupera también un mineral de estaño. El resto diario se descarta. El mineral procede de la veta compartida y se agota con ella. Si el reparto automático no alcanza cuatro cobres diarios, aumenta la minería. En la prueba de Albor funcionan siete mineros y un artesano en Mina con alimento y carbón enviados desde Vega.

En Economía → Censo y reparto de oficios → Producto, encarga estos lotes con un artesano y un taller de cobre. Cada lote dura 12 horas de base, antes de ajustes.

| Producto | Reserva | Entrega | Investigación adicional a Hornos y Cobre trabajado |
| --- | --- | --- | --- |
| Fundir estaño | 2 minerales de estaño y 1 carbón vegetal | 1 estaño | Ninguna |
| Alear bronce | 3 cobres, 1 estaño y 1 carbón vegetal | 4 bronces | Bronce |
| Fabricar equipo de bronce | 1 bronce | 1 equipo | Bronce |

Los cuatro bienes nuevos admiten rutas. Si envías el equipo a otra localidad, espera la entrega antes de lanzar desde allí la incursión equipada. Mientras Bronce sea la mejor técnica, cada nueva salida equipada requiere otra unidad. La incursión básica sigue disponible. El desgaste gradual y los equipos físicos de hierro y acero quedan pendientes.
