# Orígenes · conocimiento v3

Ensayo ficticio #21 en la vista experimental. Un nodo es una práctica, no una orden. El grafo se consulta sin modificar el turno. Una tribu puede conservar una idea aunque todavía carezca de los medios para aplicarla. Cada estación resuelve primero la economía. Después registra observaciones, actualiza la experiencia de los grupos de trabajo, evalúa las ideas locales y termina o inicia como máximo un ensayo por comunidad. Los beneficios comienzan con la producción siguiente.

Cada fila de requisitos contiene alternativas. Para poder aplicar la técnica hay que satisfacer todas las filas, disponer de materiales y mantener una ración por residente al gastar comida. El fuego se observa en la naturaleza o practicando con materiales comunes. No se contabilizan ramitas ni piedras. Cantidades por poblado en raciones estacionales y haces, tiempo en estaciones, población en personas. Prueba reproducible mediante semilla, identidad de tribu, estación y nodo. Guardados v1/v2 mantienen sus reglas.

Pruebas de aceptación: rechazo de ciclos, ausencia de órdenes de descubrimiento directo, oficio y experiencia con influencia medible, idea retenida sin aplicar, reservas no negativas, progreso local sin pactos, límites de la difusión y reproducción exacta durante un ensayo.

## Uso y límites

En Tecnología pulsa un nodo o uno de sus requisitos. Verde indica dominio, azul ensayo, dorado idea y gris una práctica desconocida. Las líneas discontinuas son alternativas. Al ver un nodo no se consume tiempo. Los diez nodos cubren la etapa inicial. El ferrocarril y la electrónica quedan fuera del horizonte de esta época.

Los grupos de aprendizaje se reparten entre artesanía, cultivo, caza y vigilancia (20, 55, 15 y 10 %, con el resto en cultivo). Son grupos agregados de práctica dentro de la población residente, sin añadir personas ni alterar directamente los empleos de producción. Priorizar una disciplina mueve el 10 % de residentes desde cultivo o, si se elige cultivo, desde artesanía. La experiencia crece uno por estación o tres con prioridad, hasta 16. Al dominar la técnica de referencia mejora la especialización. Con 12 de experiencia aparece el responsable del grupo. No se simulan biografías, alfabetización individual ni un ejército de época moderna.

La probabilidad local parte de 12 puntos porcentuales. Suma la mitad entera del grupo hasta 14, experiencia hasta 16, seis por especialización, dos por técnica dominada hasta diez, dos por nivel de enseñanza hasta doce y seis por ocasión fallida. Hay un máximo normal de 95 %. Después de ocho ocasiones fallidas, la siguiente observación válida da una idea. La talla usa materiales comunes. El fuego se inspira en rayos o incendios (16 puntos cada uno) o en fricción con el resto de la probabilidad local escalada al 68 %. Perder comida sugiere el ahumado, sin autorizarlo. La rotación exige haber practicado la siembra para imaginarla y las patrullas requieren conocer las señales. Las condiciones de aplicación pueden ser más estrictas que las de inspiración.

Se ensaya primero la idea viable más antigua y, en empate, según el orden del catálogo. La talla y el fuego tardan una estación de práctica y el resto tres. Una idea conservada al menos dos estaciones ahorra una. Tener enseñanza de nivel cuatro, una explicación externa o un equipo experimentado con prioridad ahorra otra, con mínimo de una. No se inicia otro ensayo la misma estación en que termina el anterior. La enseñanza oral cuesta cuatro raciones por nivel, hasta seis, respetando la reserva.

El trueque entrega tres raciones de la aldea inicial a cambio de un haz del socio. Requiere pacto y da hasta tres puntos de inspiración, sin acumulación entre socios. Seis estaciones de confianza permiten autorizar o retirar la enseñanza recíproca. Las explicaciones sólo proceden de conocimientos dominados por el emisor y no saltan requisitos. La observación encubierta ofrece una pista posible cada cuatro estaciones por seis raciones. Tiene un 40 % de éxito o un 70 % con patrullas. En caso de fallo se pierden hasta cuatro puntos de confianza y se suspende la enseñanza. Es una abstracción de juego. Las tribus vecinas no envían sus propios observadores.

## Comparación reproducible

Ejecutar `node prototype/origins/compare.mjs` para repetir 320 partidas en 64 semillas de Dirau, con horizonte de 42 estaciones. La modalidad cerrada evita pactos, la de caza concentra aprendices, la de enseñanza invierte desde el principio y las otras dos pactan con Nara. Los escenarios económicos y de población son sintéticos. Estas medias no son una predicción histórica.

| Estrategia | Estación media de la primera idea de trampas | Estaciones para dominar los diez nodos |
| --- | ---: | ---: |
| Sin pactos | 3,56 | 28,28 |
| Priorizar caza | 3,09 | 27,44 |
| Enseñanza oral | 3,27 | 20,86 |
| Trueque | 3,55 | 28,27 |
| Enseñanza recíproca | 3,56 | 25,59 |
