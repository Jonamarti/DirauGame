# Dos mandatos · ensayo experimental 5

Protocolo aislado para explorar #54, #55, #57–#60. No acredita G5 ni G6. En #60 siguen pendientes el escenario con contratos definitivos y la matriz de evidencia de #61.

- Semilla 42, República, sin crisis. Dos listas estables con candidatura única. Mandatos de 24 meses civiles. En los primeros 18 meses se permite una promesa del gabinete al electorado por mandato. La apertura de campaña es el primer paso semanal que cruza el cierre 18. El último paso de campaña precede al cierre 24. La elección se resuelve en ese cierre antes de abrir el nuevo mandato.
- Prometer educación por encima de la última ejecución o defensa por debajo de ella. Antes del primer cierre se toma como base el presupuesto de apertura. Plazo inclusivo de tres cierres, usando unidades ejecutadas en el último, sin contar atrasos. Solo un dictamen, sin premio al anunciar. Cumplida +6, parcial −2, incumplida −8 en credibilidad del autor entre 0 y 100. LAB-004 con defensa de 12 a 8 cumple, 10 es parcial, 15 incumple. Sin revocación ni renegociación en este ensayo.
- En campaña elegir como máximo un sector de la coalición gobernante. El foco suma 3 puntos en sus zonas y resta 1 en las demás. El voto de gobierno pondera 75 % de apoyo medio del mandato y 25 % de encuesta local, más la cuarta parte de la diferencia de credibilidad y el ajuste de campaña. Redondear el porcentaje al entero más próximo y acotar a 0–100. La oposición recibe el resto. Ningún efecto cambia la encuesta.
- Electores sintéticos por cohorte disjunta, excluyendo inactivos no jubilados. Participa el 74 % y es válido el 96 % de los participantes. Redondear en cada cohorte al entero más próximo. Sin RNG electoral. Sumar votos de las cinco provincias, empate conserva gobierno. LAB-005 con 100 electores, 74 participantes, 71 válidos deja 26 abstenciones y 3 no válidos.
- Guion con reforma educativa, promesa cumplida, segunda incumplida y alternancia. Comparar semana a semana los estados con y sin recargas. Repetir con avance mensual. No se reinician finanzas, activos, compromisos ni reputación.

## Uso

Desde Resumen elegir «Preparar campaña electoral» e iniciar la partida en reglas 5. En Elecciones registrar una promesa y en Presupuesto financiarla. Si se desea reproducir el ensayo usar «Sin crisis» al iniciar. A partir del mes 19 se puede elegir un sector prioritario. Un cambio de gobierno mantiene las dotaciones vigentes hasta que el jugador las revise.

Ejecutar `node prototype/cabinet/campaign.mjs 23 > primera.json` o sustituir 23 por 47 para cargar desde Gobierno → Partida justo antes de las elecciones. El primer mandato sube el impuesto de renta al 55 % y cumple la promesa educativa de 85 u. El segundo restaura el tipo al 18 % y mantiene Defensa en 55 u pese a prometer 40. Para repetir el resultado cerrar el mes sin elegir prioridad. En el mes 24 Unión obtiene 15.159 votos y Pacto 24.217. En el 48 Pacto conserva el gobierno con 21.842 votos frente a 17.536.

La API recibe órdenes `{type:'promise',key:'education',value:85,id:'p1'}` y `{type:'campaign',key:'industry',id:'f1'}`. Consultar `game.view().politicalOptions` para conocer las acciones disponibles y `game.view().politics` para partidos, compromisos y elecciones. Las propuestas de partido son descriptivas. No existe aún un parlamento ni IA de campaña.
