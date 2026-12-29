# De Vega a Mina · escenario de #229

Usa la campaña continua con semilla `dirau-115` y la tribu Dirau. Si hay una partida que quieras conservar, expórtala antes de iniciar la prueba. Para repetir los tiempos exactos, pausa el reloj y usa **+1d** para avanzar 24 horas y **+1h** para ajustar las horas restantes.

1. Funda Vega en (158, 26). Avanza hasta completar la fundación, espera dos días y funda Mina en (147, 23). Al terminar hay 16 residentes en Vega y 8 en Mina.
2. En Vega investiga **Herramientas** con un adulto y avanza dos días. Construye un **Cobertizo forestal** con un adulto en la celda central y avanza otros dos días. El almacén sigue sin tablones.
3. En Economía, abre el reparto manual de Vega. Asigna 4 agricultores, 3 recolectores, 3 leñadores, 1 minero, 1 artesano y 4 porteadores. Aplica y avanza un día. Comprueba el aumento de madera en Vega y la extracción de cobre en Mina.
4. Encarga un tablón. Deben salir dos unidades de madera y quedar 15 adultos disponibles. Avanza seis horas, exporta la partida e importa esa copia. En Guerra moviliza cuatro adultos para la guardia de Vega. Quedan 11 disponibles. Avanza cinco horas y comprueba que aún no hay tablón. Una hora después debe haber uno y quedar 12 disponibles. Retira la guardia.
5. Programa un tablón diario desde Vega hasta Mina. Avanza cinco horas hasta medianoche. Cancela la ruta tras la salida. Los dos almacenes quedan sin tablones y hay uno en tránsito con un porteador. A las siete horas exporta e importa de nuevo.
6. Avanza otras seis horas. Mina aún no tiene el producto. Una hora después debe recibir exactamente un tablón. El porteador sigue ausente. El regreso dura otras 14 horas. Al acabar, Vega recupera sus 16 adultos disponibles y los cuatro porteadores.
7. Moviliza cuatro adultos en Vega. Comprueba la reducción de capacidad logística y retira la guardia para recuperar las 20 unidades de capacidad.

Desde la raíz, ejecuta `node --test --test-isolation=none prototype/origins/continuo/economic-cycle.test.mjs`. Tras las fundaciones, la prueba contrasta cada tramo de avance en bloque con una recarga seguida de pasos horarios. Cada hora concilia las existencias de cada bien y localidad con los movimientos desde el inicio del tramo económico y comprueba que el censo suma 24 residentes.
