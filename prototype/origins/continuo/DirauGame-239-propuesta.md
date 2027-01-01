# DirauGame · Alimentos del norte ibérico

**Propuesta para revisión · 1 de enero de 2027**  
[Incidencia 239](https://github.com/Jonamarti/DirauGame/issues/239) · [Comentario del 1 de enero](https://github.com/Jonamarti/DirauGame/issues/239#issuecomment-8285446852) · [Calendario y reservas 234](https://github.com/Jonamarti/DirauGame/issues/234) · [Conocimiento 233](https://github.com/Jonamarti/DirauGame/issues/233)

## Decisión de diseño

En abril, antes de la primera cosecha, dos comunidades con el mismo bosque y el mismo río afrontan la misma demanda. Una tiene acceso a un banco de ostras. Puede dedicarle trabajo, a costa de otras tareas. La otra conserva la pesca fluvial y sus reservas. En septiembre ambas pueden recoger frutos si han localizado rodales productivos. Quien conozca el tratamiento de la bellota tiene otra opción para preparar el invierno.

Se proponen cinco grupos, cuatro silvestres y uno agrícola condicionado. En la prueba de 5000 a. C. ambas comunidades comienzan sin semillas. La fecha es configurable. Los yacimientos orientan el experimento sin convertirlo en la reconstrucción de dos poblados simultáneos. El alto Ebro requiere su propio contexto.

## Catálogo v1

| Grupo | Evidencia litoral | Evidencia interior | Calendario de prueba | Preparación y reserva propuestas |
|---|---|---|---|---|
| Avellanas | Cáscaras de Pico Ramos 4 y registro de Kobaederra | Cáscaras de Aizpea b | Septiembre–octubre | Abrir durante la labor básica. Almacenar en seco con cáscara. |
| Bellotas | Registro regional de *Quercus*, entre otros en Kobaederra | En Aizpea la atribución alimentaria es incierta | Septiembre–noviembre | Apartar lo recogido. Exigir técnica, agua y trabajo de desamargado. Secado con merma. |
| Pomos silvestres | Lumentxa | Aizpea, tipo *Malus/Sorbus* | Agosto–septiembre | Seleccionar los aptos. Uso fresco perecedero o secado opcional. |
| Ostras de estuario | *Ostrea edulis*, Pico Ramos 4, Muskiz | Sin acceso local en el control. Puede recibirlas por transporte | Mayor oportunidad de marzo a junio | Marisqueo y apertura con trabajo. Muy perecederas, sin conserva inicial. |
| Cereal doméstico | Grano datado en Kobaederra y cebada en contextos de Lumentxa | Procesado en Los Cascajos, sin trasladarlo al Irati | Piloto de primavera con siembra en marzo–mayo y cosecha en julio–octubre | Parcela y semilla reales, madurez y trabajo. Separar semilla del grano comestible. Reserva seca. |

Los meses de los vegetales traducen referencias fenológicas amplias a una prueba reproducible. Una ventana de recolección afecta a la entrada de producto nuevo. Un lote bien conservado puede consumirse después. El secado, el tiempo de almacenamiento, las mermas y la preparación son decisiones provisionales. No se asignan vidas útiles ni equivalencias nutricionales históricas.

## Cómo cambia la lectura de las fuentes

- **Avellanas y pomos.** Zapata [Z00, Z02] explica que las cáscaras sobreviven a la carbonización mejor que otros tejidos. El estudio de Pico Ramos [I17] documenta avellana y explica que su almacenamiento impide fechar la ocupación por el mes de maduración. En Aizpea [F20] se analizaron seis pomos y tres cáscaras como referencias isotópicas. El entierro está fechado en 5621–5481 cal a. C. Esa fecha corresponde a la persona. Las muestras apoyan la presencia de ambos grupos con confianza alta. La dieta de un individuo no determina la proporción de cada alimento en la comunidad.
- **Bellota.** Euskonews [Z02] la incluye al describir Aizpea. Barandiarán y Cava [BC] la citan entre los recursos que pudieron usarse y conservarse mal. La muestra vegetal de [F20] no resuelve la discrepancia. Confianza alta en la presencia regional [C16], baja en la atribución local de Aizpea. La prueba coloca expresamente un robledal en ambos escenarios. El procesado es una hipótesis de diseño apoyada en analogías como Chaves [CH]. Identificar madera de roble por sí solo no acredita consumo de bellotas.
- **Pomos.** La combinación de [Z02], [C16] y [F20] admite un grupo amplio con buena confianza. Una identificación más precisa en Lumentxa no habilita peras ni variedades modernas en el resto del mapa. El secado es plausible, aunque los restos carbonizados también pueden proceder de otros tratamientos.
- **Ostras.** Milner [M17] estima la estación de 35 de 44 conchas seccionadas y reconoce un margen de alrededor de un mes. Para el nivel 4, dentro del marco de los milenios VI–V a. C., menciona fechas de ostras y carbón asociado que abarcan al menos 4910–4330 cal a. C. La presencia local tiene confianza alta. La ventana marzo–junio tiene confianza media. Otros conjuntos cantábricos muestran marisqueo otoñal o invernal [C16]. El patrón de captura no mide la abundancia natural ni el porcentaje de la dieta.
- **Cereal.** En 2002 [Z02] se publicaba para Kobaederra una fecha AMS sobre grano de 5375 ± 90 BP, con intervalo publicado de 4360–3990 cal a. C. En Lumentxa se dataron contextos. La revisión de 2016 [C16] distingue indicios polínicos anteriores de los macrorrestos seguros desde mediados del V milenio en la franja cantábrica. Los Cascajos [P05] aporta procesado de trigos vestidos en el alto Ebro desde un horizonte anterior. En Aizpea un grano intrusivo resultó de 2136–1782 cal a. C. [F20]. La confianza en un grano datado es alta, la adopción simultánea en toda la región queda sin acreditar.

**Criterio de confianza.** Alta para una identificación al nivel declarado en un contexto estudiado, media para una inferencia con alternativas y baja para atribuciones locales discutidas o técnicas sin demostración directa. Los porcentajes del ensayo se mantienen fuera de esa escala. Los años radiocarbónicos BP y los años calibrados a. C. se guardan por separado. Una ausencia de registro mantiene el estado desconocido.

## Contrato propuesto para Mundo continuo

Se ha revisado el [código de la PR 238, todavía en borrador](https://github.com/Jonamarti/DirauGame/tree/85776c2b610b08ea0885d03fd2589e478aa21b84/prototype/origins/continuo). La propuesta usa la misma campaña. El identificador opcional `regional-01` aún no está registrado. Haría falta habilitarlo en las rutas de cultivo y recolección, validar su versión y darle una clave de guardado independiente. Ningún guardado previo cambia de significado.

| Capa | Datos y reglas |
|---|---|
| Catálogo inmutable | `groups[]` vincula taxón, origen, hábitat, observaciones, periodo, alcance geográfico, confianza por afirmación, calendario, preparación y conservación. `sources` resuelve la procedencia. `null` significa sin calibrar. |
| Región y época | El mapa aporta bioma, latitud y hábitats. Los filtros de escenario determinan qué contextos se aplican. Las fronteras administrativas no actúan como límites ecológicos. Conservar una fecha histórica externa al reloj de `civil(hour)`, que empieza en el año 1. |
| Disponibilidad por sector | Una cohorte por grupo y sector con `siteId, groupId, presence, capacityPoints, remainingPoints, lastHour`. Separar presencia desconocida, acceso, agotamiento y conocimiento. El estuario exige un banco accesible. La etiqueta Costa o un río por sí solos son insuficientes. |
| Conocimiento local | Guardar descubrimiento y técnicas por comunidad. No mostrar nombres, pronósticos ni acciones de grupos desconocidos. Descubrir no entrega stock. Vincular el tratamiento de bellotas al grafo de #233 cuando se amplíe. El marisqueo no da experiencia de observación de plantas. |
| Inventario futuro | Lote agregado por `siteId, originSiteId, groupId, form, receivedHour, expiresHour, points, components`. Separar material pendiente, ración utilizable, reserva conservada y semilla. Cada transformación descuenta el insumo y registra producto y merma. Consumir primero lo que antes caduca. |
| Registro y previsión | Un único recibo por operación, con identificador estable. Las partidas mixtas conservan los puntos de sus componentes. Las proyecciones trabajan sobre copias. Recargar valida catálogo, perfil, hora, saldos y procedencia. |

### Contabilidad y compatibilidad

1. Mantener las tres claves exactas de `wild-food.mjs` y `source-receipts.mjs`. En el ensayo, avellanas, bellotas y pomos dividen `plants` al 35/35/30 %. Las ostras usan el 25 % de `fish` cuando hay acceso. El resto sigue en pesca genérica. Sin acceso, el 100 % permanece en pesca genérica. `game` conserva la caza. Estos coeficientes sintéticos se pueden cambiar sin retocar la evidencia.
2. Partir capacidad y renovación diaria por separado. Distribuir residuos enteros por restos mayores y desempate estable por identificador. No transferir el excedente de un grupo lleno a otro. Mantener la suma de las reservas naturales igual a `camp.resources.food`. Descontar las horas del mismo presupuesto de recolectores. No duplicar la extracción de `wildHour`.
3. Por cada extracción, reducir la reserva solo en los puntos realmente entregados al material o a la jornada. La bellota pendiente no entra en `wildShift`. Tras su tratamiento, acreditar solo el producto aprovechable. Conservar el origen de cada fracción. Una unidad de alimento equivale a 2 880 000 puntos. La suma de los tres orígenes coincide con `camp.shift.food`. El desglose de lotes respalda el mismo saldo y nunca se suma a él.
4. Mantener el cereal fuera de la extracción silvestre. El perfil actual entrega dos semillas al habilitar la parcela. Para el escenario regional, condicionar el alta a una entrega real descontada de origen. Sin semillas, no llamar al alta automática. La fecha de un hallazgo no crea semillas. Adelantar o difundir cultivo requiere una vía material, terreno, práctica y tiempo. El recibo agrícola se anota una sola vez.
5. Conciliar cada cierre por origen. **Reserva final = reserva inicial + renovación efectiva − extracción.** **Almacén final = inicial + entradas utilizables + importaciones − consumo − salidas − mermas.** Mantener los traspasos internos de forma separados del ingreso externo. En una ración mixta, registrar y dar de baja las contribuciones reales sin alargar la vida de la parte más perecedera.

## Ensayo reproducible y límites

Se usaron copias locales de los módulos del commit `85776c2b610b08ea0885d03fd2589e478aa21b84` con Node 24.24.0. El JSON y el ensayo se sitúan junto a los módulos de `prototype/origins/continuo`. El ensayo usa funciones del laboratorio y un filtro local de acceso y fracción. No registra una nueva campaña.

```sh
node --test wild-food.test.mjs source-receipts.test.mjs crop-cycle.test.mjs wild-campaign.test.mjs crop-campaign.test.mjs food-attribution.test.mjs DirauGame-239.test.mjs
```

Pasaron 25 pruebas existentes y 6 de propuesta. Se usó la celda fluvial 4560 de la semilla `dirau-115` en los dos casos, con el mismo clima, población de referencia de 50, 20 unidades iniciales, demanda de 13, ocho recolectores durante 24 horas y sin semilla. Se simula el 1 de abril del reloj civil. 5000 a. C. es la etiqueta externa del escenario. Tras la comprobación de visibilidad se ensaya exclusivamente el marisqueo, sin reasignar horas a pescar cuando el banco es inaccesible.

| Variante | Puntos extraídos | Unidades ingresadas | Puntos pendientes | Saldo tras consumo |
|---|---:|---:|---:|---:|
| Abril con banco | 3 447 360 | 1 | 567 360 | 8 |
| Abril sin acceso | 0 | 0 | 0 | 7 |
| Enero con banco | 474 000 | 0 | 474 000 | 7 |

La tasa horaria de referencia procede de `wildHour` con la reserva inicial llena. El filtro aplica la cuota del banco y, en enero, el 25 % de la accesibilidad de temporada. Cada operación redondea hacia abajo. El test abona exclusivamente la parte aceptada mediante `accrueSources` y `settleSources`. En abril el saldo se reproduce tras serializar y restaurar la reserva y las fracciones a las doce horas. Sin descubrimiento o sin trabajo la entrada es cero. El ensayo también comprueba la selección de plantas por hábitat y técnica, así como el rechazo de la siembra sin semilla.

**Por verificar tras la aprobación.** La interfaz real, partidas completas con el nuevo perfil, la conciliación de lotes perecederos, transporte y procesado, tasas de renovación por especie y equilibrio multianual siguen pendientes. Repetir con avance horario, saltos y recargas antes y después de cada operación. Comparar cosecha moderada e intensiva, recuperación con descanso y pérdida de hábitat. Registrar diferencias por región en reservas, merma y días de escasez. A igual superficie y demanda, contrastar hábitat conectado y fragmentado solo para grupos con movilidad justificada. Medir 50, 50 000 y 50 millones de habitantes con regiones fijas y luego aumentar regiones. No crear objetos por fruto o animal. Mantener el contrato ambiental de #26 y #132 y las puertas G0–G7 sin cambios.

## Fuentes y alcance

- **Z00** · [L. Zapata (2000), Complutum 11. La recolección de plantas silvestres en la subsistencia mesolítica y neolítica](https://revistas.ucm.es/index.php/CMPL/es/article/view/CMPL0000110157A). Síntesis regional. Sesgo de conservación y recuperación.
- **Z02** · [L. Zapata, Euskonews 159, 15–22 de marzo de 2002. First farmers of the Basque Country](https://www.euskonews.eus/zbk/159/first-farmers-of-the-basque-country-some-archaeobotanical-data/ar-0159001005I/). Síntesis divulgativa. Aizpea, Lumentxa y Kobaederra. El texto distingue años BP y fechas calibradas.
- **BC** · [I. Barandiarán y A. Cava, A propósito de unas fechas del Bajo Aragón, apartado sobre recursos de Aizpea](https://dialnet.unirioja.es/descarga/articulo/625262.pdf#page=14). Síntesis que distingue los restos de Aizpea de otras especies que pudieron utilizarse.
- **P05** · [L. Peña-Chocarro et al. (2005), The spread of agriculture in northern Iberia](https://doi.org/10.1007/s00334-005-0078-7). Estudio primario de El Mirón y Los Cascajos. Ver tabla 3 y discusión.
- **C16** · [M. Cubas et al. (2016), Re-evaluating the Neolithic](https://doi.org/10.1007/s10963-016-9091-2). Revisión cantábrica. Tablas 1 y 2, cultivos, recolección vegetal y marisqueo. Algunos conjuntos proceden de investigaciones previas.
- **I17** · [M. J. Iriarte-Chiapusso y L. Zapata (2017), Vegetation, use of fuelwood and agriculture, en The shell midden of Pico Ramos, pp. 21–40](https://www.academia.edu/33433492/Humans_on_the_Basque_coast_during_the_6th_and_5th_millenium_B_C_The_shell_midden_of_Pico_Ramos_Muskiz_Bizkaia_). Análisis local de polen y macrorrestos. Avellanas y sus posibilidades de almacenamiento, pp. 27–28.
- **M17** · [N. Milner (2017), A seasonality study and spatial analysis of the oyster shell, en The shell midden of Pico Ramos, fig. 3 y pp. 47–49](https://pure.york.ac.uk/portal/files/52940372/The_shell_midden_of_Pico_Ramas.pdf). Estudio malacológico local. Texto del capítulo también en el volumen completo de I17.
- **F20** · [T. Fernández-Crespo et al. (2020), The life-history of a late Mesolithic woman in Iberia](https://doi.org/10.1016/j.quaint.2020.06.016). Estudio isotópico de un individuo y muestras de referencia. Secciones 2 y 3 y tabla 4.
- **CH** · [Cueva de Chaves (Huesca), estudio de bellotas, IV Congreso del Neolítico Peninsular, tomo I](https://www.marqalicante.com/contenido/publicaciones/pub_58.pdf#page=404). Analogía externa para posibles tratamientos. No demuestra una receta local.


### Piloto de bellotas tratadas (candidato local, sin publicación)

Mismo perfil `wild-01` y catálogo regional, sin otra campaña. En otoño, seleccionar una localidad con grupo de bellotas observado y recoger materia prima real; no aporta raciones. Observación de oficios activada en Investigación: 24 horas-persona ponderadas por experiencia de recolección positiva revelan `acornProcessing`. El ensayo del nodo utiliza la misma investigación local: 1 alimento y 1 madera de coste, 16 horas-persona y presencia de materia prima y acceso ambiental al agua; no genera alimento por sí mismo.

Tras adquirirlo, Economía permite reservar dos unidades normalizadas de bellota cruda. La operación sustituye la actividad de recolección de ese grupo, con un único presupuesto de recolectores. Ocho horas-persona reales (pausables con cero recolectores) producen una unidad de alimento y una de merma. Los puntos se integran en el acumulador regional y sólo se acreditan al cerrar el día, con etiqueta «Bellotas tratadas»; no se restan dos veces de la ecología. Se conserva el saldo pendiente, reserva de lote, consumo, merma y salida en el guardado. No se convierte stock retroactivamente. No se permite selección o reconocimiento simultáneo. De momento no hay cancelación del lote, consumo de agua como inventario, conservación/fecha de caducidad, transporte de bellota cruda ni receta histórica: los valores y el acceso al agua proceden del ensayo sintético, no de una reconstrucción arqueológica ni una indicación culinaria real. No cambia la campaña normal.
