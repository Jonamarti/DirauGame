# Población experimental · #46 a–c

La población de la campaña es de 78.600 personas. El ensayo aislado de #33 usa 1.000 y LAB-003 usa 100. No se mezclan las escalas. El identificador de cohorte une provincia, zona y situación principal. Cada persona aparece en una sola fila. Puede pertenecer al grupo territorial y a un colectivo transversal. Sumar afiliaciones duplicaría residentes.

La población activa de reglas 3 se reparte entre zonas por población mediante restos mayores, con desempate por orden de definición. Dentro de cada zona el 40 % de los inactivos son pensionistas, el 15 % de los ocupados funcionarios y el 4 % militares, truncando. El resto de ocupados trabaja en el sector local. Son supuestos sintéticos. El desempleo se reparte por activos, dando doble peso a la industria durante la escasez y al comercio durante la recesión. La exposición redistribuye los parados existentes. No añade desempleo al total nacional. En reglas 1 y 2 no se infiere empleo.

La encuesta de zona se aplica a todas sus filas. El apoyo agregado pondera residentes antes de redondear. Este desglose explica los resultados existentes, sin añadir votos ni modificar órdenes ni partidas. El primer cambio con suministro debe observarse en abril, de 2.400 a 2.900 desempleados. Con una orden de 25 t se conservan los 2.400. Verificar los dos territorios a 240 meses, incluidos recarga y cambio de gobierno.

## Uso y evidencia

Desde la raíz, ejecutar `node --test prototype/cabinet/population.test.mjs`. En la API, `game.census()` devuelve la situación actual y `game.census(true)` simula un único cierre en una copia. Las filas de `rows` se pueden sumar. Las claves de `memberships` se solapan. Los porcentajes de grupo son estimaciones derivadas de la encuesta de zona. No se modelan decisiones individuales, movilidad ni salarios sectoriales.

En la campaña inicial, cerrar tres meses. En Resumen, Ría pasa de 6 % a 9,61 % previsto sin contrato. Revisar suministro, autorizar 25 t y volver a Resumen. Tras cerrar abril, abrir Ría y elegir Desempleo. Deben aparecer 660 personas en paro. Desde la ficha se puede ir a Industria en la red social. En reglas 1 y 2 la capa y las cifras de empleo quedan ocultas.
