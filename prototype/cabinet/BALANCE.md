# Ensayo fiscal y de inversión · #39, #41–45 y #62

## Protocolo

Comparar dos economías con el mismo escenario, semilla y órdenes durante 120 meses. Registrar riqueza financiera final (caja + títulos a precio de cierre + participaciones al precio de recompra − deuda − facturas vencidas), actividad, apoyo y servicios medios, presión militar y meses con atrasos. No asignar valor de reventa a activos que no se pueden vender. Un mayor saldo conseguido aplazando facturas no constituye ahorro. El informe separa riqueza y liquidez.

La referencia anterior es c7ccad2 (reglas 1). La revisión nueva usa reglas 2. Conservar lectura y continuación de archivos v1 con su simulación original. No migrar sus resultados al nuevo equilibrio.

## Criterios antes de ajustar

1. **Ciclo fiscal**. Comparar tipos constantes de 30 % con las dos fases de la alternancia 0/60 en los tres impuestos. La primera subida no puede recaudar sobre toda la actividad expandida durante el mes de tipos bajos. La primera bajada tampoco restaura de golpe la actividad perdida. La reacción al tipo incluye una contracción inmediata de bases y una recuperación diferida. Mantener el retardo de las inversiones. Comparar también oscilaciones de menor amplitud.
2. **Mercado**. Una proyección puede mostrar dividendos sobre títulos y precio ya observados, pero no la siguiente cotización. Proyectar no altera la secuencia ni las órdenes. El replay determinista no ofrece secreto frente a quien simule una copia. Evitar crecimiento mecánico sin límite por mantener una sola política.
3. **Deuda**. Las fracciones del 1 % mensual se acumulan en centésimas hasta el siguiente entero exigible. El crédito automático del cierre empieza a devengar al mes siguiente. Un préstamo de 99 u durante 100 meses cuesta exactamente 99 u, incluso si se alternan emisión y amortización.
4. **Inversión**. Probar costes recurrentes, riesgo de caja y rendimientos de ampliar la flota, la red de clínicas o la capacidad militar. Mantener visible su contribución. Las pruebas deben detectar si una inversión sigue rindiendo al superar su límite físico.
5. **Decisión**. Se considera que una estrategia domina a otra en una muestra si no empeora ninguna métrica escogida y mejora al menos una. El informe identifica comparaciones concretas y no acredita equilibrio global del juego.

## Hipótesis de la revisión 2

- Renta, consumo y sociedades gravan bases distintas. Por cada 100 puntos de diferencia frente a los tipos iniciales de 18, 10 y 20, la actividad varía en sentido opuesto en 100, 65 y 25 puntos respectivamente. Se trunca una vez la suma ponderada. La base imponible usa la menor de la actividad al abrir y la que admite la capacidad anterior con los tipos decididos. Los beneficios privados realizados se añaden por separado.
- Las primeras cuatro unidades de flota están en el contrato de partida. Cada camión extra requiere 20 u mensuales, cada clínica 4 y cada equipo militar 2, incluso si hay capacidad ociosa. Cada 6 u de diferencia de educación mueven un punto de actividad diferida. Para la bolsa la corrección por mes es la diferencia entre actividad/4 y precio, dividida por 6 y truncada, más el movimiento del índice de −3 a +3.
- Capacidad administrativa en puntos de participación gestionable. Las tres empresas suman 150 inicialmente. Con 95 u en sueldos pagados se cubren esos 150. Por cada 5 puntos sin cubrir se resta uno de servicios y por cada 10 uno de actividad potencial. Una mayor plantilla puede absorberlo. No se cobra dos veces por personal.
- Mantener separados los resultados según escenario y plazo. El balance no exige que todas las decisiones sean igualmente rentables. Las constantes son supuestos de esta prueba, no estimaciones fiscales reales.

## Resultado reproducible

Desde la raíz, con Node 24.24.0, ejecutar `node prototype/cabinet/benchmark.mjs > balance.csv`. El comando `node --test prototype/cabinet/balance.test.mjs` ejecuta la misma matriz en memoria, también incluida en CI por ci/preview.test.mjs. En Laboratorio elegir dos políticas con el mismo escenario, semilla, plazo y versión. No se altera la partida activa.

La matriz final consta de 15 políticas × 2 escenarios × 2 versiones × 8 semillas × 120 cierres. Son 480 campañas y 57.600 meses. La primera tanda de 14 políticas se amplió con la rebaja electoral. La semilla solo cambia la trayectoria bursátil. Los resultados sin títulos son repeticiones de control, no ocho economías independientes. Cada cierre verifica caja, deuda y facturas pendientes.

| República, semilla 42, diez años | Patrimonio v1 | Patrimonio v2 | Apoyo medio v2 |
| --- | ---: | ---: | ---: |
| Continuidad | 6.570 | 6.570 | 54,0 % |
| Tres tipos al 30 % | 4.059 | 24.389 | 34,0 % |
| Alternar 0 % y 60 % | 116.196 | −31.444 | 32,0 % |
| Sociedades al 0 % | 13.409 | 2.580 | 56,0 % |
| Energía pública | 12.090 | 4.950 | 53,0 % |
| Energía pública y sueldos a 127 | 8.250 | 8.250 | 55,0 % |
| Operar mirando el próximo precio | 50.727 | 6.570 | 54,0 % |

Con la rebaja al 0 % solo en los meses electorales, los gobiernos se renovaban cinco veces de cinco pese a un apoyo medio del 35,6 %. Las reglas 2 comparan el promedio de los 24 cierres, sin redondearlo, con el 50 %. La misma estrategia ya no renueva ningún mandato. Se informa de las renovaciones por separado para no contar dos veces el apoyo. Las partidas v1 aún usan el último mes. La política que intentaba leer el próximo precio se abstiene si la previsión no lo publica.

En la autonomía alternativa, quitar sociedades elevó el apoyo del 54 al 56 % al cabo de dos años. La transferencia mensual continuó. El primer impago llegó en el mes 90 y el apoyo medio de los diez años bajó al 48,9 %. La revisión comprueba ambos horizontes.

### Interpretación

Para cada fila se compara solo con las de la misma versión, país y semilla. Más patrimonio, apoyo, actividad, servicios y fuerza son preferibles, y menos meses con impagos son preferibles. La caja mínima observada al inicio, después de cada orden y al cierre informa de la exposición a corto plazo, fuera del criterio de dominancia. Ninguna de las 15 políticas domina a todas las demás. Dos sí superan la continuidad en las seis métricas sin empeorar ninguna en ambas campañas de reglas 2, en las ocho semillas ensayadas. Nacionalizar la energía reforzando la plantilla inmoviliza 600 u al inicio. Mantener 40 acciones inmoviliza 1.000 u y depende del precio de liquidación. En la República, esta segunda estrategia termina entre 6.851 y 7.422 u de patrimonio. No se han simulado ventas forzosas, crisis externas ni un mercado multiactivo.

Como control de compatibilidad se reprodujeron localmente los 30 historiales originales de la semilla 42 de c7ccad2 (dos escenarios por quince políticas). Coincidieron todos los campos originales de cada cierre y el registro de órdenes serializado. Las reglas 2 agregan datos de diagnóstico y mantienen la lectura del formato anterior.
