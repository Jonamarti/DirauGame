# Mercado interno · experimento 7

Prototipo aislado de #45, #42 y #46, con casos reducidos para #12 y #13. No acredita la integración de esas épicas. Se conserva el formato de órdenes y no se cambian partidas 1–6.

## Acuerdos antes del ensayo

Una liquidación por cierre civil. Mercado de alimentación ordinaria separado de las cestas de ayudas. El presupuesto de consumo ordinario reserva una cuarta parte a los alimentos. El resto mantiene el agregado anterior. El límite ordinario es el 60 % de la masa salarial imponible, con un 15 % para alimentos y un 45 % para el resto. Precios en unidades enteras por tonelada. La empresa pública compite con una privada por precio, cupo y existencias. Los ingresos públicos y costes se contabilizan por separado. Una venta sumergida no aporta base de consumo ni beneficio declarado. Medir por separado la brecha de cobro posterior sobre las bases declaradas. El gasto ejecutado en inspección afecta a la corrupción del mes siguiente.

Cada movimiento tiene origen, destino, artículo, cantidad y precio. Los socios exteriores son almacenes de operadores ficticios, con existencias y caja propias. Sin proveedor habilitado o sin carga no se importa. Cada tonelada enviada es una tonelada recibida. La flota de hierro sigue limitada a 10 t por camión. Una terminal independiente comparte un único cupo de 80 t para entradas y salidas exteriores, incluido el hierro de emergencia. Prioridad de emergencia, insumos, alimentos y después ventas al exterior. No hay transporte individual.

Hierro de Alto y Bosque, aluminio de Valle, pesca de Costa, carne de Valle y ensamblaje en Ría. Una unidad de chips es un lote que utiliza 1 t de cobre y 1 t de aluminio y ocupa 2 t. Reservas mineras finitas. Sin cobre inicial ni entregas, cero lotes. La suma de aperturas, producción e importación debe igualar uso, exportación, pérdidas y cierre para cada bien. Almacenar metales y lotes. Registrar mermas alimentarias. El comercio privado no se anota como ingreso directo del Estado.

Censo de partida sintético, con cohortes cruzadas. Las defunciones se distribuyen por restos mayores y las altas por nacimiento son locales. Los cambios de soberanía no reescriben los documentos emitidos. Ver [diseño de población](../../docs/design/poblacion.md).

## Uso y límites

Desde la raíz, ejecutar `node --test prototype/cabinet/market.test.mjs`. En un módulo de Node se puede reproducir el corte de suministro.

```js
import {createGame} from './prototype/cabinet/engine.mjs';
const game=createGame('autonomy',42,7,'none');
console.log(game.preview().market.goods.chips.produced); // 8
game.dispatch({type:'market',key:'copper',value:0,id:'stop'});
game.dispatch({type:'budget',key:'inspection',value:30,id:'audit'});
game.dispatch({type:'month',id:'m1'});
console.log(game.report(0).market.goods.chips.produced); // 0
console.log(game.demographics('citizenship',12));
```

Pedidos de cobre de 0 a 20 t, cupo público de 0 a 100 y precio público de 1 a 10. El precio privado converge hacia el coste más margen y sube con escasez. Se paga por capacidad pública incluso si sobra producto. La ocultación sobre ventas privadas alimentarias es la parte entera de 0,6 × corrupción + tipo de consumo / 4, limitada al 90 %. El beneficio imponible se prorratea por ventas declaradas. La corrupción sube dos puntos por mes y dos adicionales con atrasos. Cada cinco unidades de inspección pagadas reducen un punto para el siguiente cierre. Son parámetros de prueba.

Las contrapartes extranjeras tienen inventario inicial finito sin reposición y la guerra suspende su comercio. El fondo comercial liquida el intercambio exterior. Las compras de hierro de emergencia se pagan por Hacienda. La producción industrial sigue tributando mediante la base agregada de actividad. Aún faltan cuentas individuales de empresas, liquidación entre mayoristas y minoristas y presupuestos de consumo por renta. El censo sólo cambia por nacimientos y defunciones. En este ensayo los recién nacidos se asignan a la primera cohorte local del emisor vigente.

## Ensayo largo

`node prototype/cabinet/market-stress.mjs > mercado.csv` ejecuta 12 campañas de 240 meses con semilla 42, restaura en el mes 120 y valida los balances en cada cierre. En la república sin crisis, cancelar el cobre corta el ensamblaje desde el primer cierre. Con los pedidos iniciales se agotan las 1.200 t y la línea se detiene en el 151. Elevar la inspección de 10 a 30 mantiene las ventas ocultas en 44 el primer mes y las reduce a 18 en el sexto frente a 44 del control. En ese cierre quedan 1.778 en caja frente a 1.884 del control. La mayor declaración de ventas no cubre por sí sola el coste adicional durante ese periodo.
