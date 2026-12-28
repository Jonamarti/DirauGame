# Economía local de Orígenes v4

Escenario ficticio aislado para #119–120 y #122. Usa los saldos y reservas de `stock.mjs` y la agenda del escenario. Las cifras son parámetros del prototipo. Las entregas, su capacidad y el tránsito se resuelven mediante los portes.

## Jornada y cosecha

La jornada se ejecuta después de las llegadas vencidas, la construcción y el estudio. `day(t, workers)` recibe un entero entre cero y la población libre tras esas asignaciones. Los campamentos tienen producción cero y consumen según su población. La producción por trabajador en una localidad operativa combina terreno y herramientas libres.

| Terreno | Raciones diarias | Haces diarios | Cosecha por 30 días |
| --- | ---: | ---: | ---: |
| Pradera | 2 por trabajador | 1 por cada 8 trabajadores completos | 4 raciones por residente libre |
| Bosque | 3 por cada 4 trabajadores, redondeadas hacia abajo | 2 por trabajador | 0 |

Cada trabajador puede usar una herramienta libre para añadir una unidad al producto principal, raciones en pradera o haces en bosque. Las herramientas son existencias físicas reutilizables y su saldo queda igual. La cosecha es una entrada estacional de la pradera operativa. `harvest(t)` calcula esa entrada con los residentes libres al vencimiento, después de la jornada que coincide a las 720 h. El orquestador agenda los vencimientos y resuelve cada uno una vez.

Después de producir, se descuenta una ración por residente hasta agotar la comida libre. Las personas reservadas siguen siendo residentes y comen, las personas en tránsito se contabilizan fuera del poblado. `t.deficit` guarda la demanda de la última jornada que quedó sin cubrir en raciones, y `t.deficitDays` cuenta jornadas seguidas con déficit. El contador vuelve a cero al cubrir toda la demanda. Ni la carencia ni su recuperación cambian por sí solas el saldo de personas.

La prosperidad demográfica se expresa en jornadas consecutivas con alimentación completa, una plaza de vivienda disponible y al menos dos raciones libres por residente contando un posible nacimiento. Solo una localidad operativa y habitada puede acumular `t.prosperity`. Si falla una condición, el contador vuelve a cero. La séptima jornada consecutiva añade una persona y reinicia el contador. La nueva persona demanda su primera ración en la próxima jornada. En localidades creadas con `stock.town`, ambos contadores adicionales comienzan implícitamente en cero.

## API y balances

- `day(t, workers)` devuelve `{food, wood, consumed, births, deficit}`. Las dos primeras cantidades son producción bruta. `consumed` son las raciones efectivamente retiradas y `births` el número de nacimientos (cero o uno). `deficit` coincide con `t.deficit`.
- `harvest(t)` devuelve `{food}` con las raciones añadidas al stock en el vencimiento estacional.
- `outlook(t)` consulta sin mutar y devuelve `{days, deficit, prosperity, deficitDays}`. `days` es el cociente entero de raciones libres entre población residente, o `null` para población cero. Expresa autonomía con stock disponible y demanda constante, sin contabilizar nuevas entradas. `deficit` mide la última jornada, aun si llegan raciones después.

En cada jornada, la comida de cierre es apertura más `food` menos `consumed`, la madera de cierre es apertura más `wood` y la población de cierre es apertura más `births`. La cosecha solo incrementa la comida. Los saldos reservados siguen dentro de los saldos físicos y el consumo toma únicamente comida libre. Para la conciliación del escenario se suman también las entradas de cosecha, los movimientos por viaje y las erogaciones de construcción o fabricación. Los rendimientos y la demanda dependen de condiciones locales con la misma regla para cada titular.

## Oráculos del escenario

- Origen con 100 raciones y 30 habitantes, 10 trabajadores en pradera y una salida de 40 raciones. Producción 20, consumo 30, cierre 50. La exportación reservada puede competir con el consumo de la comida libre y una reserva liberada vuelve a estar disponible sin alterar el stock físico.
- Campamento con 20 raciones y 10 personas. Tres jornadas sin entregas cierran con 10, 0 y 0 raciones y déficit 0, 0 y 10. Diez raciones entregadas antes de cada jornada mantienen el saldo inicial y cubren toda la demanda.
- Alba y Pinar con 8 habitantes cada uno y sin herramientas. Alba genera 8 raciones netas y 1 haz por jornada. Pinar genera 16 haces, consume 2 raciones del stock libre y cubre toda su demanda durante 24 estaciones si recibe 2 raciones de Alba antes de cada jornada.
- Una pradera operativa con 8 residentes, 3 de ellos reservados, recibe 20 raciones de cosecha. Campamento y bosque reciben 0 en el mismo vencimiento.
- Siete jornadas de prosperidad generan una persona si hay vivienda y comida suficiente. Si falta plaza o suministro, el contador vuelve a cero y el nacimiento se retrasa.

Con Node 24.22.3, `node prototype/origins/v4/economy.test.mjs` pasó sus 10 pruebas. Antes de implementar, el comando falló al importar el módulo aún ausente. La regresión `node --test prototype/origins/test.mjs prototype/origins/v4/stock.test.mjs prototype/origins/v4/clock.test.mjs` pasó en los tres archivos.

Los oráculos ejecutan el módulo y `stock.mjs` en memoria con cifras fijas y sin semilla. La prueba de abastecimiento entrega con `take` y `give`. El tiempo de viaje, la agenda integrada y la conciliación en tránsito corresponden a la prueba del escenario completo.
