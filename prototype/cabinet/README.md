# Gabinete · simulación experimental 7

[Los nueve pasos](TRIBES.md) añade un experimento opcional de diplomacia y guerra tribal en Laboratorio → Gobierno con reglas 7.

Prototipo jugable en la PR #93, aislado de los contratos de producto de #89. Refs #1, #39, #41–#49, #56 y #62. El alcance solicitado anticipa diplomacia, instrumentos financieros y autonomía para contrastarlos con la misma caja. No aprueba puertas ni cambia las reglas del motor de producción.

## Equilibrio

El navegador abre una campaña con [reglas 7](MARKET.md), que amplían el [gabinete de reglas 6](COUNCIL.md), y crisis combinada. En Partida se elige otro escenario de crisis. El Laboratorio y la API mantienen las reglas 2 por defecto para reproducir los ensayos anteriores. Ver [empleo, precios y transporte](CRISIS.md).

Para reproducir las reglas 1 usar el tercer argumento de `createGame('republic',42,1)`. Al cargar una partida se mantiene su versión. Las reglas 2 acumulan la fracción de intereses, limitan la base gravable y cobran mantenimiento por los activos nuevos. Las previsiones omiten la cotización de cierre. Ver [protocolo y resultados](BALANCE.md) y el comparador de Hacienda en Laboratorio.

## Acuerdos antes de la prueba

- Unidad monetaria ficticia indivisible (u). Tipos en puntos porcentuales enteros. Redondear hacia abajo primero la cuota y luego el cobro. Base 2000, tipo 10, cumplimiento 90 da 200 previstos y 180 en caja. La diferencia es evasión estimada, sin derecho de cobro futuro.
- Inicio el 1 de enero de 2028. Cada semana mueve siete días civiles. Una liquidación por mes vencido. Las órdenes se aplican al recibirlas y las dotaciones vigentes al cierre. Un cambio de política no mueve caja por sí mismo.
- Saldo de caja = apertura + cobros − pagos + crédito neto + ventas de activos − compras de activos. Saldo corriente de caja separado del resultado devengado (incluye facturas del periodo, no pagos de atrasos). Sin dinero negativo. Crédito hasta 3000, interés mensual del 1 % del principal al comenzar el cierre, sin interés sobre el rescate del mismo cierre. Pagar atrasos por antigüedad y después compromisos nuevos en el orden del libro. Una partida no pagada no presta servicio en ese mes. LAB-007 con 20 en caja, 80 exigibles y 40 de margen deja 20 pendientes.
- El Estado puede comprar o vender participaciones de sanidad, energía y transporte en cuartos de empresa a precio fijo. La caja paga la compra. Separar ventas públicas, costes operativos y beneficios privados sujetos a impuesto. Privada, mixta y pública equivalen a 0, 1–99 y 100 % del capital estatal. Una aportación sanitaria privada no implica cobertura universal.
- Las operaciones de bolsa cambian efectivo por títulos a precio conocido. La cotización futura depende de actividad y una perturbación con semilla. No contar plusvalías latentes ni ventas de títulos como recaudación. Una compra de equipamiento incrementa capacidad una vez. No vender activos inexistentes.
- Se calculan primero los flujos y después los efectos. Solo la ejecución real mueve servicios, defensa y pedidos. La actividad afecta a la siguiente base tributaria. Las señales sociales parten del periodo anterior para evitar ciclos instantáneos. Comparar siempre con el mismo estado, incluida la semilla.
- Autonomía vasca alternativa. Nombres geográficos reales, actores, recursos, competencias, umbrales y tratados inventados. No representa el derecho, el cupo, las instituciones ni las preferencias políticas reales. El aval exterior no sustituye la negociación con la contraparte. Los convenios son bilaterales, el historial persiste tras la paz y la protección impide exigir un tributo a un tercero protegido.

## Uso sin navegador

Desde la raíz, con Node 24.24.0, ejecutar `node --test prototype/cabinet/check.mjs` y `node prototype/cabinet/example.mjs > partida.json`. El ejemplo muestra doce cierres por stderr y escribe en stdout una partida que puede cargarse en Gobierno → Partida. Para la prueba conjunta del paquete y Chromium usar los comandos de [LAB](../ui-map/LAB.md). La página fuente del atlas es independiente. El empaquetador de Pages incrusta el mismo módulo ESM, el adaptador y los controles en un único documento.

```js
import {createGame,restore} from './prototype/cabinet/engine.mjs';
const game=createGame('republic',42);
const proposal={type:'budget',key:'health',value:120};
const comparison=[game.preview(),game.project(proposal)];
game.dispatch({id:'sanidad-1',...proposal});
game.dispatch({id:'enero',type:'month'});
const report=game.report(0);
const copy=restore(game.save());
console.log(comparison.map(x=>x.services),report.cash,copy.view().support);
```

El método dispatch exige un id único de hasta 60 letras ASCII, números, guiones o guiones bajos. Repetir el mismo contenido devuelve duplicate. Una orden inválida o en conflicto lanza un error sin mutar el estado. read devuelve una copia del historial completo. view entrega el estado actual y el último cierre. report recibe el índice empezando en cero. preview y project devuelven un cierre hipotético sin adelantar la partida. El archivo contiene la versión de reglas, el escenario (republic o autonomy), semilla uint32 y hasta 10.000 órdenes. restore reproduce el registro en un juego nuevo y valida el formato canónico generado por save. No detecta la sustitución por otra secuencia válida. Los ensayos de Ría y la configuración del visor no se guardan.

| type | key | value o action |
| --- | --- | --- |
| week, month | sin clave | sin valor. Avanzar una semana o hasta cruzar el siguiente fin de mes |
| rates | income, consumption, corporate | 0–60 % |
| budget | pensions, wages, health, education, defense, borders, aid, industry, parties, sports | 0–500 u aprobadas. El límite de contratación de cada servicio restringe lo comprometido |
| ownership | health, energy, transport | 0, 25, 50, 75 o 100 % público |
| buy | trucks, defense, clinics | unidades adicionales, hasta 100 acumuladas por tipo |
| stock | sin clave | títulos positivos para comprar o negativos para vender. Cartera de 0 a 500 |
| finance | sin clave | emisión positiva o amortización negativa |
| diplomacy | west, east, union o parent (solo autonomía) | action entre talk, alliance, support, independence, protect, demand, cancel, war y peace. Solo protect y demand llevan value de 1 a 50 u/mes |

## Qué verificar

1. Aumentar en 20 u las ayudas industriales y comparar con la partida sin reformar. Al cierre aumenta en 6 la puntuación del sector, en 3 puntos el apoyo en la zona industrial de Ría y en el mes siguiente cambia la señal hacia el comercio. Los puntos de cada grupo se limitan a ±30. Cada zona suma la mitad de la presión sectorial redondeada y una sexta parte redondeada de la suma de las tres presiones transversales. Limitar a 0 y 100 menos la insurgencia inicial. La encuesta pondera la población, no suma afiliaciones. Cada 24 meses se compara el apoyo medio del mandato con el 50 % sin redondear la media. El gobierno cambia por debajo de ese umbral sin borrar el Estado. Las partidas v1 siguen usando solo el mes electoral. Es una elección simplificada sin papeletas.
2. En la partida, el hierro mensual llega hasta 100 t a razón de 10 por camión. Los ensayos independientes de puerto y centro conservan la escala semanal de #62. Cambiar de variante en Laboratorio no modifica los activos del Gobierno.
3. Actividad base 100, acotada a 30–160. El cierre usa la actividad previa para calcular las bases de renta (×20), consumo (×12) y sociedades (×3 más beneficios privados). La actividad siguiente responde al hierro, educación, salud, subvenciones, impuestos, atrasos y daño bélico. La bolsa es un índice ficticio de precio 2–200 u y dividendo mensual del 0,5 % truncado. No hay un mercado de órdenes entre inversores.
4. Presupuesto aprobado, compromiso y pago se muestran por separado. Los proyectos, compras y compraventas de activos se concilian fuera del resultado corriente. Las misiones diplomáticas son gasto inmediato del mes. El coste operativo de cada empresa se compromete aunque falte caja. La cobertura sanitaria responde al gasto pagado, al operador público y a las clínicas. La parte privada se representa de forma agregada, sin modelar pólizas ni listas de espera.
5. Cada misión cuesta 25 u y suma 10 de relación. Con relación 65 se puede pactar alianza o conseguir un aval. La independencia exige relación 60 con España, dos avales, 50 de apoyo y ninguna factura vencida. Los pactos de protección requieren fuerza suficiente y la garantía de un tercero impide exigir tributo. La defensa de un socio cuesta 5 u mensuales. Las reservas exteriores son finitas. Una guerra implica gasto, pérdida de confianza y posible daño económico. No hay batallas tácticas ni IA nacional completa.

## Fuentes de diseño

Se consultaron las guías de Positech sobre [políticas](https://www.positech.co.uk/democracy4/mod_policies.html), [indicadores](https://www.positech.co.uk/democracy4/mod_simulation.html) y [situaciones](https://www.positech.co.uk/democracy4/mod_situations.html). Distinguen costes e ingresos, entradas y salidas de indicadores y condiciones de activación. En DIRAU se usan reglas y cifras propias. Las conexiones muestran contribuciones con signo, los casos de impago dependen de la tesorería y las señales entre colectivos tienen un mes de retardo.

El [resumen provincial y las cohortes](POPULATION.md) están disponibles desde Gobierno y mediante `game.census()`.

Las [reglas 4 de servicios y bienestar](SERVICES.md) se activan desde Partida o en la comparación educativa del Laboratorio.

El [ensayo político de dos mandatos](TERMS.md) añade reglas 5 opcionales y partidas reproducibles antes de las elecciones.

En Gobierno → Economía se abre [Puertos y ferrerías](MEDIEVAL.md), una simulación histórica independiente con empleo por oficio y sector.

## Reloj horario experimental (#101, #34)

El motor recibe horas enteras. `game.elapse(n)` avanza de 1 a 744 h, `game.time()` da fecha y horas hasta el siguiente cierre. En Puertos y ferrerías usar `ports.elapse(state,n,policy)` y `ports.time(state)`. Las horas sin eventos se agrupan hasta la siguiente medianoche de cierre. Cada frontera aplica la política vigente una vez. No hay producción fraccionaria. +7 días conserva la hora y Cerrar mes llega al primer día a las 00:00. El comando histórico month sigue avanzando semanas completas para reproducir guardados anteriores.

El visor arranca en pausa. A 1× pasa una hora por segundo. El ritmo es local y no se guarda. Saltar, ocultar la pestaña, cambiar de experimento o sustituir la partida pausa la marcha. El guardado moderno agrupa horas contiguas sin atravesar decisiones. El ensayo medieval sigue siendo temporal.
