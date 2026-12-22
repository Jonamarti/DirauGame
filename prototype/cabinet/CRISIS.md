# Reglas 3 · Prueba de resistencia económica

Experimento de #45, #42–#44 y #39 sobre la campaña de #62. No cambia la aceptación de G0 ni promueve el prototipo al núcleo de #89. Parámetros inventados para separar los efectos y repetir la misma crisis sin depender de un sorteo.

## Contrato previo a los ensayos

1. Enero de 2028 es el mes 1. Suministro limita la oferta de hierro a 15 t en los cierres 4–9 inclusive. Demanda resta 22 puntos de actividad potencial en los cierres 7–12. La prueba combinada superpone ambos calendarios. El control no tiene perturbaciones.
2. Flota mensual = mínimo de 100 t y camiones × 10 t. Entrega normal limitada por oferta y flota. La orden imports fija un techo mensual entero de 0–100 t para el canal de emergencia. Compra solo para completar las 40 t esenciales, dentro de la capacidad restante, a 2 u/t con la caja disponible al abrir tras reservar los atrasos. El compromiso se paga antes de los nuevos gastos y tras los atrasos. El transporte recibe ventas por las toneladas realmente movidas. No hay inventario ni doble viaje. Al reabrir el suministro cesan automáticamente las compras.
3. Población activa fija de 40.000. Paro inicial 600 puntos básicos (6 %). Objetivo = 600 + 20 × (100 − actividad anterior) + 10 × toneladas esenciales ausentes + 20 × pérdida de demanda, limitado a 200–3000. Tasa nueva = media redondeada de la tasa previa y el objetivo. Un punto básico son cuatro personas. La base de renta del cierre usa el empleo anterior relativo a los 37.600 ocupados iniciales, con truncamiento. El desempleo nuevo no reduce retroactivamente la recaudación.
4. Objetivo de inflación mensual en puntos básicos = 10 × déficit esencial − 4 × pérdida de demanda. Se promedia con la inflación anterior, redondeando al entero más próximo, como en el paro, con empates hacia el objetivo. Índice inicial 100, almacenado en centésimas y actualizado por capitalización mensual. Las prestaciones nominales se expresan también en unidades de poder adquisitivo inicial. La presión sobre los jubilados utiliza pensiones reales y el paro adicional afecta al comercio y la industria. Los precios pueden permanecer altos al terminar la crisis.
5. Con continuidad y suministro, primer cambio en el mes 4. Llegan 15 t, faltan 25, el paro sube a 725 puntos básicos, la inflación a 125 y el índice a 101,25. La renta imponible sigue en 2.000 u hasta el cierre 5. Con canal alternativo completo se compran 25 t por 50 u, se transportan 40 t y se mantienen las tasas iniciales.

## Reproducción desde la raíz con Node 24.24

Ejecutar `node --test prototype/cabinet/crisis.test.mjs` para comprobar los cierres y `node prototype/cabinet/stress.mjs > crisis.csv` para exportar las mismas 240 campañas de 24 meses. Cada fila resume una combinación de territorio, política, perturbación y tope mensual. Las tasas se expresan en porcentaje, el déficit acumulado en toneladas y el coste en unidades monetarias.

```js
import {createGame} from './prototype/cabinet/engine.mjs';
const game=createGame('republic',42,3,'combined');
game.dispatch({type:'imports',id:'order',value:25});
for(let i=0;i<12;i++)game.dispatch({type:'month',id:'month'+i});
console.log(game.view().macro);
```

En Laboratorio elegir reglas 3, República, continuidad en ambos lados, semilla 42, crisis combinada y 12 meses. Con topes de 0 y 25 t el déficit acumulado pasa de 150 a 0 t y el paro máximo del 16,78 % al 14,60 %. El segundo contrato cuesta 300 u. El resultado depende de la liquidez y la actividad. El modelo usa una cesta única y un proveedor alternativo a precio fijo. No simula salarios por sector, inventarios ni mercados internacionales.
