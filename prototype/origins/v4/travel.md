# Viajes civiles de Orígenes v4

Fixture aislada para #115, #118 y #120. Las cantidades son sintéticas y no se extrapolan a reglas de producto.

## Unidades y transiciones

- Personas, plazas, raciones, haces y herramientas son enteros. Cada bien ocupa una unidad de carga. Cada caminante puede cargar hasta ocho unidades en cada tramo. Los viajes que comparten origen compiten por las mismas personas libres. Alba está a 12 horas de Pinar y a 18 de Vega, con seis horas entre Pinar y Vega.
- `plan` registra una solicitud y devuelve su ID. `reserve` comprueba el stock libre del origen y reserva el grupo y sus bienes juntos. `depart` es la única transición que retira la reserva inicial del stock. Una fundación reserva su sitio entre la reserva y la llegada. Un lugar ocupado requiere un porte de suministro entre dos localidades propias.
- `outbound` y `returning` mantienen los bienes y viajeros físicos en `cargo`. En cualquier otra fase `cargo` es nulo. Durante el trayecto aislado no hay merma ni consumo. La llegada se resuelve en la hora exacta con prioridad 0 y comprueba el ID de evento de la agenda. Una repetición de la misma entrega no modifica el estado.
- Los fundadores descargan personas y bienes en `arrived`, en un asentamiento aún sin plazas. Cuatro horas después comienza `recognition`; seis horas más tarde comienza `camp`. El campamento utiliza su primera jornada para preparar la obra. El estado `building` utiliza la mano de obra libre hasta completarla y `operational` empieza con una plaza por colono.
- La obra requiere cuatro haces y 24 horas de trabajo por colono. Cada haz financia seis horas y se consume al iniciar ese trabajo; las horas parciales pagadas se conservan. Pinar dedica cuatro horas a recolectar un haz por jornada de obra cuando tiene esas horas libres y aún le falta madera para terminar. Vega no recolecta madera. Si falta madera, el progreso se conserva hasta que haya madera libre. Las herramientas son bienes físicos que no se consumen en esta receta. No se requiere producción local de comida.
- Un porte descarga raciones, madera y herramientas al llegar. Recoge hasta el mínimo entre la madera de retorno solicitada, la madera libre del destino y la capacidad del mismo grupo. Los porteadores regresan sin pasar por la mano de obra local. Un recurrente intenta otro viaje 24 horas después de volver. Si falta stock para otro ciclo, espera 24 horas sin prometer ni transferir bienes.
- Cancelar un plan o reserva libera sus compromisos. Un grupo aún de ida retorna con toda su carga, empleando las horas recorridas con un mínimo de una hora. Un grupo ya de vuelta termina el tramo y deja de repetir. Antes de acabar la obra, los residentes pueden volver con herramientas, raciones y madera por orden de carga. El sitio conserva la madera instalada y los bienes que excedan la capacidad. Para evacuar deben estar resueltos los portes activos al sitio y las demás reservas. Los eventos sustituidos permanecen en la cola y no aplican efectos al vencer.

## API y comprobación

`plan(s, {from, to, people, food, wood, tools, backWood, repeat})`, `reserve(s, id)`, `depart(s, id)`, `cancel(s, id)`, `travelEvent(s, event)` y `build(s)`. Los comandos operan sobre el borrador privado de la orden. `build(s)` se llama una vez por jornada.

`phase` distingue plan, reserva, ida, llegada, reconocimiento, campamento, obra, operación, vuelta, espera, fin y cancelación. `eta` es la hora absoluta de su siguiente evento o nulo. `runs` cuenta portes entregados. `deliveredWood` representa la carga de vuelta recogida en el último viaje. `workDone`, `workRequired`, `woodBuilt` y `woodRequired` describen la obra acumulada. `gathered` cuenta los haces recolectados por el campamento. `blocked` indica si falta madera o stock para trabajar o repetir. `cancelled` indica que se ha pedido cancelar, incluso si hay un retorno pendiente.

Ejecutar `node prototype/origins/v4/travel.test.mjs` en la raíz. La fixture usa un reloj e inventario deterministas, sin semilla. Comprueba conservación salvo insumos instalados y recolección explícita, competencia por portadores, recepción a la hora debida, guardado en cada fase, cancelación y replay.

En Node v24.22.3 pasan las 11 pruebas directas y las suites de reloj, stock y viaje con `node --test prototype/origins/v4/{clock,stock,travel}.test.mjs`. La comparación horaria y diaria coincide durante diez jornadas. Base de trabajo `3bc8f54`.
