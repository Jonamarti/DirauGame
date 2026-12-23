# Gabinete y hogares · ensayo de reglas 6

Refs #48, #49 y #63. Base ba94503. Los comentarios de #48 y #49 definen dos casos de 100 personas y 110 afiliaciones. Mantener el denominador de personas, las exposiciones 666,67 / 260 / 430 pb y los indicadores nacionales independientes 77 y 24. Reproducir también el préstamo entre mandatos de #60 y la alteración de dos aristas compensadas del mes 12 de #61. No sustituyen la aceptación del motor ni G0.

Una petición por colectivo y mes. Aceptar fija una dotación o compra un activo una vez. Una segunda orden nueva del mismo colectivo se rechaza hasta el cierre aunque cambie la pestaña o se recargue. Editar el presupuesto sigue permitido. El recibo distingue compromiso y ejecución.

Las nuevas partidas del visor usan reglas 6. La API y las partidas anteriores conservan sus versiones. Dos puestos, Hacienda y Sociedad. Asignación exclusiva. El conocimiento por cartera y la experiencia acumulada determinan la amplitud del pronóstico. Cada cierre aporta experiencia en el puesto, según el ritmo de aprendizaje. Cambiar al asesor nunca cambia el resultado material de la misma política. Las bandas son estimaciones sintéticas, no intervalos estadísticos calibrados. Las decisiones se pueden comparar sin avanzar el reloj.

Familias. Importes en unidades ficticias por cada cien menores beneficiarios y mes. Ayuda al primero y a los siguientes separadas. La cuenta de cada cierre usa el stock al abrir. Sólo los pagos efectivos, incluidos atrasos, alimentan tres cestas por renta. Consumo privado + ventas públicas + ahorro = transferencia. Las ventas públicas y su coste entran en la liquidación siguiente. El efecto sobre nacimientos usa la ayuda real con nueve meses de demora. La población cambia por nacimientos y defunciones. El reparto provincial conserva el total y la población activa se mantiene fija en este ensayo. Sin migración.

La respuesta favorable al aumento de las pensiones se satura y se adapta a la referencia reciente. Los favores diplomáticos pierden fuerza sin borrar hechos del historial. La satisfacción material, confianza acumulada y poder institucional se leen por separado. Los escenarios de poder son comparaciones del reparto de influencia, no instauran un régimen.

## Pendiente

Trayectorias personales, lealtad, traición, ofertas privadas, renuncias y negociación de permanencia. Retratos originales. Mercado de empresas individuales, justicia pública y privada, movilidad laboral, transición de menores a activos y calibración histórica. La red de sectores y la de colectivos de #48 no equivalen a partidos o a derechos de voto.

## Uso reproducible

```js
import {createGame,restore} from './prototype/cabinet/engine.mjs';
const g=createGame('republic',42,6,'combined');
const proposal=g.proposal('retired');
console.log(g.advice(proposal));
g.dispatch({type:'accept',key:'retired',id:'pension-1'});
g.dispatch({type:'appoint',key:'society',value:3,id:'sociedad'});
g.dispatch({type:'budget',key:'firstChild',value:5,id:'familias'});
console.log(g.outlook(),g.constituencies('oligarchy'));
g.dispatch({type:'month',id:'enero'});
console.log(restore(g.save()).view().last.households);
```

Ejecutar `node --test prototype/cabinet/council.test.mjs prototype/cabinet/parallel.test.mjs` desde la raíz. El informe de un mes usa el estado actual y el de doce cierra doce meses sobre una copia sin nuevas decisiones. La API exacta de LAB sigue disponible mediante preview y project. La vista contable también muestra el cálculo determinista. No usar las bandas como probabilidades.

## Hipótesis y límites

- Competencia sobre 100 = 60 % del conocimiento más 40 × meses equivalentes / (meses + 60), redondeando al entero. Una persona aprende de 0,5 a 3 meses equivalentes por cierre en su cartera. Se redondea también el centro de las bandas. No hay costes ni consecuencias de rotación todavía.
- Los primeros hijos y siguientes tienen dos bolsas de beneficiarios. Sale aproximadamente un dieciseisavo de cada bolsa por mes. Las familias reciben 45/35/20 % por tramo sintético de renta baja, media y alta. El reparto interior usa restos mayores. La cuota competitiva de sanidad, energía o transporte pondera participación estatal y calidad frente a una oferta privada con atractivo 100. Toda la demanda se atiende. Las ventas se limitan a ese gasto nuevo. Los costes imputados son adicionales a la actividad anterior. El perfil de ingresos no reconstruye aún toda la renta de las familias.
- El máximo de nacimientos extra por mes tiende a 22. Se usa el poder adquisitivo de los pagos reales, con rendimientos decrecientes. La población activa se mantiene en 40.000 por compatibilidad y las entradas a jubilación se aproximan con 58 personas por cierre. No hay pirámide por edades ni registros individuales.
- El saldo de empresas es un índice agregado que responde a sociedades y actividad previa, con retorno gradual hacia 1.000. El flujo de inversión no distingue origen extranjero. El tipo mensual en puntos básicos parte de 100, suma deuda / 30 truncada y tres veces la diferencia entre 80 y el historial de pago. Cada cierre en mora pierde 8 puntos de historial. Un cierre con deuda al día recupera 1. Liquidación en unidades enteras con fracción acumulada.
- La satisfacción responde a la presión, la confianza se ajusta por aproximación mensual y la legitimidad institucional recoge atrasos. El peso de los sectores modula la transmisión mensual en la red. El segundo visor compara ocho colectivos con roles aproximados. Usa a los inactivos no jubilados como aproximación al alumnado y al 12 % de los trabajadores locales como propietarios. Las dos afiliaciones transversales son ilustrativas. La pertenencia no decide la productividad ni el voto.
- En la red de colectivos el poder suma base 7, peso por población, recursos y acceso, limitado a 100. El escenario monárquico es una variante agraria sin nobleza propia. La comparación de instituciones no altera el sufragio de la partida. La diplomacia conserva historia y reduce hacia la referencia inicial un 5 % de la distancia por mes de paz, redondeando hacia la referencia. El aumento de las pensiones se compara con una referencia que absorbe alrededor de un quinto del cambio real por mes.
