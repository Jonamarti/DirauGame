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

La comarca consolida hogares y pequeños talleres. El autoconsumo se mide en cantidades. Sólo se liquidan en dinero las transacciones entre la comarca, el astillero, el tesoro y el exterior. Se imputan 60 u por puesto ocupado al estimar margen. Sólo el astillero paga salarios explícitos a la comarca. El valor añadido incluye variación de inventarios a precios de referencia, de modo que no equivale a ingreso disponible. Trabajos agrarios concentrados en siembra y cosecha. Las bandas de empleo son intervalos de juego, sin calibración estadística. El cierre financiero del astillero es definitivo tras tres meses de inactividad. No se modelan el concurso, los intereses ni el riesgo de precios futuros.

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

El primer mes distingue las ayudas. Con la ruta cortada no se gira dinero. La participación resulta muy favorable en la prueba base por la existencia de comprador estable. Antes de extraer conclusiones de equilibrio, variar pedidos externos, riesgo, valoración de la empresa y coste de oportunidad. Después añadir consumo monetario por renta, cría y sacrificio, matanza y curado, caza y más cultivos. Reservar mecenazgo, encargos y atracción cultural para después de modelar excedentes sostenidos.
