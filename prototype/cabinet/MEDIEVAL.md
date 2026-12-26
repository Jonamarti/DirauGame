# Puertos y ferrerías · laboratorio #45

Ensayo ficticio inspirado en torno a 1450. Independiente del tiempo, tesoro y guardados modernos. No valida G3 ni inicia las épicas #12 y #13 de producto.

## Contrato del ensayo

Mes civil, kg enteros salvo litros de salmuera y agua, huevos y embarcaciones por unidad. Apertura + producción + compras = transformación + consumo + merma + tributo neto + ventas + cierre. Un tributo en trigo pasa al granero público. Entregarlo de nuevo a los molinos reduce ese depósito. Cada transacción monetaria mueve unidades de cuenta enteras entre dos saldos. No hay emisión.

Agrupar por oficio y zona. Plazas ocupadas equivalentes al trabajo realizado sobre la capacidad de cada oficio, con redondeo hacia arriba. Cada plaza pertenece a un solo oficio. Valor añadido a precios de referencia = producción menos insumos. Margen estimado = valor añadido menos trabajo y tributo valorado. Sumar sólo valor añadido entre etapas. Mostrar ventas exteriores por separado. Prever empleo del siguiente mes con las mismas políticas y margen según Hacienda. Una empresa individual con caja, crédito y participación pública permite ensayar el rescate ante falta de madera. La ayuda no sustituye una entrega física.

Controles previos. Sin molino no se puede hacer pan sin reservas de harina. Sin combustible no se funde mineral. Sin sal no se conserva pescado. Sin carga externa no sirve una inyección de dinero. Los pagos, las existencias y las cuentas del vendedor deben conciliar en cada cierre. Probar estacionalidad, rutas interrumpidas, préstamos, dividendos, cierre y repetición.

## Fuentes, periodos y escala

- El [Archivo Foral de Bizkaia](https://apps.bizkaia.eus/ARIT/ARITSVisualizarFichaDocumento?estado=C&referencia=273142&seccion=8) describe la confirmación de 1420 de privilegios de pesca, salazón y exenciones. El tributo agrícola del ensayo es configurable. No representa un diezmo eclesiástico convertido en impuesto estatal universal.
- [El aprovisionamiento de trigo en Vizcaya a fines del siglo XV](https://addi.ehu.es/bitstream/handle/10810/50685/UHPDF207590.pdf#page=38), notas 19–22. En 1501 se autorizaron 500 cahíces de trigo para Bilbao y 200 para Bermeo desde Andalucía. En 1503 se propuso financiar compras mediante préstamos y vender sin intermediarios. Son autorizaciones y propuestas posteriores al inicio ficticio. No se convirtieron a toneladas entregadas. El escenario simplifica el resto peninsular a un proveedor de grano de Castilla y otro de madera de Sakana con inventarios separados y caja exterior agregada.
- La [Fundación Valle Salado de Añana](https://www.vallesalado.com/valle-salado/paisaje-cultural/sistema-hidrico/) indica alrededor de 210 g/l en los manantiales. Ensayar 21 kg por 100 l con recuperación ideal. La capacidad de evaporación y los meses de actividad son supuestos.
- [Kobie, metalurgia prehidráulica en Bizkaia](https://www.bizkaia.eus/fitxategiak/04/ondarea/Kobie/PDF/2/kobie_20_LA%20METALURGIA%20PREHIDRAULICA%20DEL%20HIERRO%20EN%20BIZKAIA__9.pdf#page=6) documenta la relación entre mineral y carbón vegetal. [Sustrai, producción de carbón vegetal](https://www.euskadi.eus/web01-a2garrai/eu/contenidos/boletin_revista/sustrai_59/eu_agripes/adjuntos/59_54_59_c.pdf#page=6) da 27.552.000 quintales de carbón por 4.592.000 de hierro en 1650–1814. Se prueba la razón 6 a 1 como analogía posterior, sin atribuirla al siglo XV.
- [Albaola](https://albaola.org/el-galeon-san-juan-late-con-madera-de-sakana-albaola-agradece-a-navarra-su-contribucion-historica/) describe el recurso al roble del interior y 200 robles de Sakana para la reconstrucción de un galeón del XVI. El ensayo fabrica una barca pequeña, sin extrapolar ese tonelaje.

## Unidades y límites

Todos los volúmenes del escenario, capacidades, precios, meses de cosecha, salarios y rendimientos agrícolas se calibran para provocar decisiones. Siembra en noviembre hasta 1.500 kg, cosecha en agosto a seis por uno. Se empieza con la primera siembra hecha. La tasa sólo grava la nueva cosecha. El molino separa cuatro kg de grano en tres de harina y uno de salvado. El horno usa tres de harina, dos litros de agua y uno de leña para cuatro de pan. El salvado complementa pastos y piensos externos al perímetro. Se agregan los rebaños. No se sigue cada animal. La contabilidad cubre existencias de productos y recetas, sin registrar gases, vapor, escorias o salmueras residuales. La obra se valora por kg de material instalado.

La cooperativa consolida los talleres salvo el astillero. El valor añadido incluye variación de inventarios a precios de referencia, de modo que no equivale a ingreso disponible. Trabajos agrarios concentrados en siembra y cosecha. Las bandas de empleo son intervalos de juego, sin calibración estadística. El cierre financiero del astillero es definitivo tras tres meses de inactividad. No se modelan el concurso, los intereses ni el riesgo de precios futuros.

## Reproducción

`node --test --test-isolation=none prototype/cabinet/medieval.test.mjs` con Node 24.24.0. En Pages abrir Gobierno → Economía → Puertos y ferrerías. Reiniciar antes de comparar. La partida de prueba se mantiene al salir del cuadro y se pierde al recargar la página.

```js
import {ports} from './prototype/cabinet/medieval.mjs';
for (const aid of ['none','grant','loan','stake']) {
  let s=ports.start();
  for(let i=0;i<12;i++) s=ports.step(s,{aid}).state;
  console.log(aid,s.foreign.boat,s.cash.crown,s.debt,s.share);
}
```

Primer invierno con rutas abiertas. Faltan 850 kg de roble. El astillero necesita 830 u en enero y 230 u en febrero y marzo. El préstamo sin interés se devuelve con hasta la mitad del margen positivo de cada mes. Cada 50 u o fracción de capital da un punto porcentual hasta el 100 %. Se distribuye la parte pública del margen positivo tras amortizar deuda.

| Decisión constante | Barcas año 1 | Caja pública final | Participación |
|---|---:|---:|---:|
| Sin ayuda | 0 | 6.000 | 0 % |
| Subvención | 12 | 4.710 | 0 % |
| Crédito | 12 | 6.000 | 0 % |
| Capital | 12 | 6.213 | 27 % |

El primer mes distingue las ayudas. Con la ruta cortada no se gira dinero. La participación resulta muy favorable en la prueba base por la existencia de comprador estable. Antes de extraer conclusiones de equilibrio, variar pedidos externos, riesgo, valoración de la empresa y coste de oportunidad. Después añadir cría y sacrificio, matanza y curado, caza y más cultivos. Reservar mecenazgo, encargos y atracción cultural para después de modelar excedentes sostenidos.

## Contrato de cierre #101

Desde enero de 1450, tres grupos residentes con caja propia y una cooperativa de productores (village). Plazas equivalentes a tareas mensuales, no un censo. Unidades de consumo ponderadas por edad y carga, 46 en total. Objetivo por unidad y día civil de 2.100 kcal y 50 g de proteína. Umbrales de ensayo, no dietas medievales observadas.

1. Sembrar o cosechar, tributar, liberar reservas, importar sólo lo que falta para sembrar o moler si hay autorización, caja, ruta y proveedor. Un mal agosto reduce el rendimiento de seis a dos.
2. Reservar la nómina de cada oficio antes de producir, limitando lotes a plazas financiables. Liquidar el astillero por separado. Pagar sólo puestos efectivos.
3. Transferencia opcional del tesoro a jornaleros del interior. Repartir cupos de la cesta por unidades de consumo. Autoconsumo de productos locales y compra del resto. Sustituir pescado por salazón. Comparar con el mismo cupo gratuito para atribuir el déficit físico y el adicional por renta, por nutriente. Liquidar perecederos sobrantes como merma.
4. Conciliar cada cuenta y cada flujo. Comparar al menos dos años con rutas abiertas y bloqueadas. Comprobar que la ayuda no fabrica pan y que el paro naval retira exactamente una nómina.

### Parámetros y límites

- [ACNUR, estimación de necesidades, p. 6](https://www.unhcr.org/sites/default/files/legacy-pdf/3b9cbef7a.pdf#page=6) propone 2.100 kcal para una ración de emergencia moderna y un 10–12 % de energía en proteínas. Con 4 kcal/g el extremo inferior equivale a 52,5 g. Se redondea a 50 para el ensayo. No se infieren necesidades laborales medievales. Calendario gregoriano proléptico. Energía y proteína por kg de ensayo (por unidad en huevos) en la constante nutrients. No se modelan grasas ni micronutrientes.
- Interior, costa y villas tienen 12, 8 y 26 unidades, cajas de 200, 1.300 y 3.000 u y jornales por plaza mensual de 130, 150 y 110 u. Extracción pertenece al tercer grupo por convenio. El astillero mantiene 60 u por plaza. Caja inicial de productores de 40.500 u. No hay serie salarial local contrastada. Los oficios cobran en orden de producción. La siembra usa una plaza por 150 kg, con un máximo de 1.500 kg.
- Cupos mensuales de 1.000 kg de pan, 300 de pescado, 850 huevos, 350 kg de hortalizas y 75 de carne en ese orden de compra. Reparto proporcional con redondeo acumulado. El interior retiene hortalizas y huevos y la costa pescado. La salazón cubre kg de pescado ausente. El sobrante de salazón se conserva. No se reasignan cupos impagados. El déficit de oferta es relativo al cupo, incluso si hay excedente fuera de él.
- Tras atender al astillero, vender hasta 20 kg de hierro al exterior con ruta y fondos. Tras comer, gastar el saldo superior a 100 u por unidad en hasta 13 kg de obra por unidad, a 3 u/kg. La obra se retira de existencias como uso final. Son supuestos de demanda para ensayar la circulación de la caja. Sin estas dos salidas y sin importar semilla, el escenario de importación se quedó sin empleo en el mes 31. No se cuentan ventas como nueva producción.

### Comparación reproducible

```js
import {ports} from './prototype/cabinet/medieval.mjs';
for(const route of [true,false]){
  console.table(ports.compare(24,route).map(r=>({mode:r.mode,...r.totals})));
}
```

Primeros siete meses iguales con compras abiertas. Desde agosto, sin compras de trigo salvo en imports. Sólo el control conserva el rendimiento normal ese agosto. Sin rescate naval. El granero cubre faltas de molienda y el socorro dura hasta agotar caja. Rutas abiertas en la tabla. Puestos sumados en meses de trabajo. Déficits acumulados en kcal.

| Caso | Puestos-mes | Trigo comprado kg | Pan comido kg | Oferta | Renta | Socorro u |
|---|---:|---:|---:|---:|---:|---:|
| Control | 1485 | 1000 | 18229 | 12519200 | 1850380 | 0 |
| Crisis | 1329 | 1000 | 9402 | 34898300 | 1347630 | 0 |
| Granero | 1332 | 1000 | 9670 | 34165200 | 1471060 | 0 |
| Importar | 1518 | 11800 | 23231 | 125100 | 3253270 | 0 |
| Socorro | 1329 | 1000 | 9402 | 34898300 | 1301130 | 6000 |

Agosto de 1450 cambia cosecha y empleo (9.000 frente a 3.000 kg y 85 frente a 75 plazas). Octubre cambia el horno (1.000 frente a 700 kg). La ayuda reduce en 46.500 kcal el déficit de renta sin aumentar el pan consumido. La importación cuesta 21.600 u adicionales a productores y permite sembrar en noviembre. Con bloqueo, importar equivale a esperar. El control también afronta escasez al renunciar a compras. A mayor disponibilidad puede subir el déficit atribuido a renta aunque baje el total.

Probar 1.200 meses por caso y ruta comprueba conservación, no equilibrio secular. Los recursos y socios se agotan. La crisis aislada puede paralizar el empleo al vaciarse la caja de productores. Revisar demanda, reasignación de sobrantes, financiación de semilla y sensibilidad de salarios antes de inferir efectos políticos o ampliar ganadería.

### Ensayo de bloqueo selectivo (#101, versión 1)

Parámetros ficticios. El modo mixto busca 120 kg de mineral al mes para obtener 40 kg de hierro.
Primero usa reservas y extracción local (60 kg iniciales), después compra por tierra y luego por mar
(hasta 40 kg por vía, a 2 u/kg, con un proveedor común de 3600 kg y caja limitada).
Cada cierre con déficit amplía el objetivo local del mes siguiente en 15 kg hasta 120.
Cuando vuelve a haber suministro se retira gradualmente el refuerzo si la capacidad abierta cubre la diferencia.
Cada lote sigue exigiendo 3 kg de mineral y 6 de carbón. Se conservan salarios, límite de mina y cierres del astillero.

En Astillero, elegir «Mina e importación» y subvención. Con las rutas generales abiertas,
cerrar sólo la frontera desvía 40 kg al mar y deja 33 kg de hierro en enero. Cerrar ambas
vías desde el inicio da 20, 25, 30, 35 y 40 kg de hierro en cinco cierres si hay insumos.
La primera diferencia se ve en enero. El embargo no impide comprar roble o trigo.
La opción «Mina local» recupera el escenario de referencia sin dependencia exterior.
No se modelan países, negociación diplomática ni proveedores independientes.

Pruebas con Node 24.22.3: `node --test --test-isolation=none prototype/cabinet/*.test.mjs ci/preview.test.mjs`.
El caso de navegador está en `prototype/ui-map/check.mjs` (medieval port, 320 px).
