# Laboratorio del atlas de conocimiento · #233/A

Parte del grafo de #21 y de la campaña experimental #229; el contrato de
capacidades de #169 comparte este mismo grafo. No se integra todavía en
el motor, la UI ni la versión de guardado de una campaña.

## Primer corte: 16 nodos candidatos

Piedra: identificación, talla, herramientas, enmangado, pulido, reparación.
Fuego: conservación, obtención, hogar protegido, cocción.
Subsistencia: secado. Agricultura: crecimiento vegetal, selección de
semillas, siembra, preparación del terreno y rotación. Los IDs existentes
`tools`, `fire`, `sowing`, `rotation` se conservan; los otros son propuestas
para ampliar, no un segundo atlas activo.

### Unidades de laboratorio

- Una orden sintética se refiere a una localidad y una secuencia entera
  consecutiva. `personHours`: horas-persona efectivamente trabajadas;
  enteros positivos, hasta 1.000.000. `expertise`: 0–3 como valor de
  prueba, pendiente de enlazar con las carreras nativas. Sólo cuentan
  oficio y conjunto completo de oportunidades habilitadas; una visita,
  tiempo inactivo o actividad ajena no aporta evidencia.
- Evidencia por nodo: `min(umbral, evidencia + personHours × (1+expertise))`.
  Evalúa los requisitos de idea AND/OR al inicio de cada orden. Al alcanzar
  el umbral registra una idea única; una idea nueva no desbloquea otra
  en la misma observación. No hay azar global ni reloj real.
- La investigación exige idea revelada, alguna ruta completa de
  conocimientos y los medios de experimentación; registra horas-persona
  de estudio hasta el límite del nodo (1–8 personas, no es aún una
  reserva real de censo). Horas sobrantes se descartan en esta prueba,
  no se prestan a otro nodo. No se consume material en este módulo:
  esos contextos son testigos sintéticos, la reserva y el libro físico
  deben integrarse al motor antes de aplicar efectos.
- `capabilityStatus` verifica conocimiento y objetos/instalaciones
  requeridos. Devuelve sólo elegibilidad y un identificador de efecto,
  no cambia producción ni inventario. Dominio, difusión, adopción
  material, pérdida y transferencia aún no están implementados.
- Estado versionado local, copia inmutable, evidencia acotada por nodo
  y recibo de última orden. Repetir exactamente esa última orden es
  inocuo; reutilizar su secuencia con contenido distinto, saltar una
  secuencia o reenviar una más antigua se rechaza. Los adaptadores
  futuros deberán conservar orden por localidad y fuente causal.
- Los números son sintéticos, no equilibrio histórico. Ejemplo:
  8 horas de observación de piedra útil, 8 de estudio; fuego 24 horas
  de oportunidad tras conservación y 16 de investigación. Más personas
  realizan las mismas horas-persona en menos horas de calendario.

## Pruebas

`node --test prototype/origins/continuo/knowledge-pilot.test.mjs`

Casos: referencias y ciclos, ideas ocultas, oficio/contexto ajenos,
experiencia, persistencia, duplicados, rutas alternativas, prerequisitos,
idea sin medios, investigación parcial y objetos requeridos, localidad
independiente. El primer fallo test-first fue la inexistencia del módulo.
La prueba no ejecuta una campaña ni representa producción real.
No alterar los guardados legacy ni añadir `pace` hasta definir el perfil
explícito, conciliar el censo, recuperar #228 y probar la migración.

## Primer puente a la campaña (#233/C, voluntario)

En el ritmo experimental 2, con jornadas activas, el panel de investigación
permite activar una observación por localidad. No se modifica la población,
la tecnología global ni el balance; el diario muestra exclusivamente ideas
descubiertas. Sigue existiendo el atlas anterior mientras se valida el puente.

- El reloj ya simula cada hora entera en `workHour`. Sólo el trabajo
  efectivamente ejecutado por `workInterval` alimenta el diario. Una
  previsión de existencias no observa y una hora sin salida pertinente
  no concede evidencia. La secuencia es independiente de los botones
  de avanzar, de los cortes de la agenda y de las recargas. No se necesita
  un acumulador fraccional: el motor no entrega fracciones de hora.
- Se usan los cupos reales de oficio y su rango anterior a la hora,
  limitado a 0–3. Para esta primera prueba el bosque con la oportunidad
  explícita «Madera y frutos silvestres», recolectores trabajando y producción
  de alimento positiva permite observar crecimiento vegetal. Un campo
  terminado con agricultores trabajando y rendimiento positivo permite
  observar preparación del suelo, una vez aparecida la idea vegetal.
  Son aproximaciones de producción agregada; el motor aún no desglosa
  frutos, semillas, suelo preparado u otras salidas físicas.
- No se fabrican oportunidades para semillas, roca, brasas ni herramientas
  a partir de existencias genéricas. La mayoría de los 16 nodos sigue siendo
  exclusivamente de laboratorio. No se permite estudio sintético en el
  diario de campaña, no se revela el grafo futuro ni se aplica una ventaja.
- Estado local opcional y versionado: inicio, siguiente hora y estado de
  conocimiento; validación en carga, sin migrar retroactivamente ni
  activar las campañas guardadas. Se conserva al reanudar, sin rellenar
  horas anteriores. Todavía no se transfiere entre localidades.
- Los ensayos se ejecutan por la entrada real `elapse` y la carga
  `loadCampaign`: 24 avances de 1h frente a 24h, recarga parcial,
  cambio de oficio, falta de recursos, hábitat, pronóstico, dos ideas,
  y rechazo de estados inválidos. El caso del campo usa un estado de
  infraestructura preparado, no certifica el recorrido completo hasta
  construirlo. La interfaz queda por probar en navegador.

Siguiente: perfil explícito de 50 habitantes con vivienda proporcional,
compatibilidad #228, taxonomía de salidas físicas vinculada a recursos y
trabajos, y un flujo de experimentación que consuma medios reales antes
de dominar/difundir cada nodo. No integrar #233 como un segundo árbol.

## Perfil de apertura de 50 habitantes (#233/B)

El perfil `openingProfile: "50-v1"` sólo se aplica a nuevas campañas
del ritmo 2 y es seleccionable antes de partir. Es el predeterminado
en un mundo nuevo de la UI; se puede elegir el perfil anterior de
40. Los archivos ya guardados sin ese identificador conservan sus
24 o 40 personas, su ritmo y sus viviendas; no hay migración masiva.

- Primera expedición: 50 residentes (44 adultos, incluidos cuatro
  mayores; 6 menores de edades iniciales 1, 3, 5, 8, 11 y 14 años).
  Veintidós integrantes de cohortes familiares, con los límites
  individuales 1–10 ya existentes. Los menores envejecen durante el
  viaje; no se contabilizan como mano de obra. Los mayores siguen
  las reglas de adultos del motor anterior.
- Primera localidad: 64 plazas, 25 alimentos y 8 madera después de
  la obra (carga externa de 25 alimentos/10 madera). No se regalan
  recursos a colonias posteriores ni se alteran sus 24 plazas.
  Consumo inicial de 13 alimentos por día; la reserva natal exige 26.
- 12 recorridos nativos de un año (tres semillas y cuatro tribus,
  emplazamiento recomendado, sin investigación ni expediciones):
  todos completaron 365 días con jornadas y sin déficit de comida;
  50 → 54, primer nacimiento hacia el día 85. No equivale a garantía
  para terrenos malos ni a equilibrio de largo plazo. Todavía faltan
  mortalidad infantil, enfermedades y una curva demográfica calibrada.
- Se porta el arreglo concreto de carga de expediciones de #228 a
  esta rama, sólo para los perfiles antiguos sin ritmo 2: pruebas
  originales de horas 1/3/15 y 39, sin cambiar la ruta válida moderna.
- El empaquetador de preview incluye los tres nuevos módulos y la
  prueba carga realmente el paquete y ejecuta fundación y hallazgo.
  Las pruebas Chromium de interfaz se han actualizado; ejecución
  física/navegador pendiente. No se toca main, CI remoto ni Pages.

## Primer ensayo material y horario (#233/C–D)

Las dos ideas conectadas al trabajo pueden pasar a saber local mediante
la **misma** plaza de investigación `game.study`: no existe otra cola
de investigadores ni se concede automáticamente el nodo del árbol
anterior. El botón del diario de hallazgos muestra coste y tiempo.

| Idea | Contexto real | Insumos consumidos | Horas-persona |
|---|---|---|---:|
| Observación del crecimiento vegetal | Bosque con frutos silvestres y reserva positiva | 1 alimento, 1 madera | 8 |
| Preparación del terreno | Campo construido y saber vegetal ya adquirido | 1 alimento, 2 madera | 24 |

Las unidades de alimento y madera son existencias reales; representan
muestras y medios de ensayo de forma agregada, no semillas/objetos
individuales. Son costes y umbrales de piloto, no calibración histórica.

- El equipo de uno o dos adultos queda reservado en el censo nativo y
  deja de producir durante el plazo que trabaja; no puede existir una
  investigación diaria simultánea. El coste se descuenta una sola vez
  y queda contabilizado en el libro de existencias. Se conservan dos
  raciones diarias de toda la población después de pagar el ensayo.
- El plazo de horas-persona lo divide el tamaño del equipo: 8/4 h o
  24/12 h. La agenda integra el trabajo previo al vencimiento y libera
  el equipo en la hora exacta, incluso a medianoche. No usa el contador
  de días de la investigación anterior. Este piloto aún no incorpora
  un descuento de duración por investigadores veteranos.
- El guardado del ensayo contiene localidad, inicio, vencimiento y
  equipo; valida el estado de ideas, los medios persistentes y los
  dos cargos del libro de existencias. La recarga no vuelve a cobrar.
  Los ensayos completados crean un recibo de conocimiento local.
  No se anticipa el resultado en pronósticos; su cálculo de personal
  sí contempla la liberación al plazo previsto.
- El saldo global de tecnologías y los efectos sobre producción se
  mantienen intactos. Difusión, transferencia, dominio y aplicación
  física de más nodos requieren aún un contrato común en el atlas.
  El catálogo antiguo y los estudios diarios vigentes no se migran.
- La prueba nativa de inicio a las 23:00 certifica que el primer
  cierre sólo consume una hora, no una jornada ficticia. Otras pruebas
  comprueban costes, censo, rendimiento durante el ensayo, reanudación,
  paso horario exacto, requisitos, préstamo de la plaza de investigación
  y rechazo de un expediente sin cargo. Se prueba el artefacto
  empaquetado mediante importación y ejecución real del ensayo.
  El flujo visual Chromium queda pendiente.

## Primeras aplicaciones causales (#233/D)

- **Crecimiento vegetal**: el saber local abre un informe de condiciones
  agrícolas. Se obtiene del potencial de alimento y del mismo calendario
  estacional que usa el motor (100 % invierno, 110 % primavera, 85 %
  verano, 105 % otoño). Es información de planificación, no alimento
  adicional ni una bonificación.
- **Preparación del terreno**: una localidad que domina el saber, ha
  construido un campo y emplea a sus constructores puede implantar otra
  parcela en el 90 % del plazo ordinario, redondeando hacia arriba a horas
  completas. Se paga la obra normal (6 madera y 4 alimento), reserva
  suelo y personal y sólo se añade físicamente la parcela cuando termina.
  No se modifica la cosecha de campos existentes ni se aplica en otras
  localidades u otras clases de obra.
- Las nuevas parcelas del piloto, con o sin preparación, usan la agenda
  horaria, de modo que la comparación parte de un plazo idéntico y no
  de la ventaja accidental de empezar una obra diaria antes de medianoche.
  El resto de obras y los guardados anteriores conservan su modelo
  de cierre diario. El recibo de materiales registra método, hora y base;
  recarga valida ese recibo y no cobra dos veces. El pronóstico contempla
  la hora de instalación, sin producir sobre un campo futuro.
- El descuento 10 % es una hipótesis de balance, no una equivalencia
  histórica. Sigue sin haber difusión interlocal ni adopción de las demás
  capacidades del catálogo. La aplicación no duplica el viejo grafo.

## Difusión y generaciones de activos (candidato, diciembre 2026)

Decisión del autor: el atlas de 162 efectos preliminares describe la
capacidad y el beneficio **máximo tras aplicación**, no una ventaja
nacional instantánea. El conocimiento permite ordenar una receta, obra
o acción; no crea el resultado, y no transforma existencias anteriores.

- Técnica/práctica: la innovación se propaga por localidad y oficio a
  través de enseñanza, práctica o contacto. La cobertura de adopción
  avanza después del ensayo, no durante su investigación. Se aplica a
  las operaciones posteriores; una operación reservada conserva su
  método y sus insumos hasta terminar. No implica que todos los adultos
  tengan el mismo dominio: este primer ejercicio es una aproximación
  agregada, pendiente de cohortes realmente capacitadas.
- Bienes/equipo: identidad y generación del activo desde fabricación;
  el conocimiento habilita nueva producción. Existencias antiguas no
  cambian; la mejora de una herramienta sólo afecta a quien la tenga
  equipada. Los motores, vehículos y chips futuros conservarán sus
  prestaciones originales mientras no se sustituyan o reformen.
- Reformas: un activo existente requiere una orden con identidad, trabajo,
  medios y recursos reales, fecha y versión. No se aplica hasta completar
  la obra. El consumo térmico de casas requiere modelo de clima por
  latitud, estación, vivienda, combustible y ocupación; no inventar
  una reducción nacional ni consumo de calefacción todavía.
- Información: revelar condiciones observadas no altera las existencias.
  Transferencia entre localidades, cohortes e identidades de bienes
  quedan como siguientes cortes, no simulados por este candidato.

### Primer adaptador nativo: preparación del terreno

Los diarios nuevos de observación son versión 2. El diario versión 1 y
sus obras/recibos existentes se conservan; no hay migración automática.
Al terminar el ensayo del suelo, su progreso de difusión es cero. Se
congela el objetivo `max(48, adultos al adquirir × 8)` horas-persona de
práctica. En cada hora posterior, sólo agricultores asignados a campo
terminado y con rendimiento alimentario positivo agregan su número al
progreso (tope objetivo). El recurso alimentario aún es agregado; #234
separará siembra, crecimiento y cosecha. El modelo no representa aún
personas concretas aprendiendo ni envejecimiento de la cohorte.

Cobertura = floor(10000 × progreso / objetivo), en puntos básicos.
Una obra nueva captura esa cobertura y su plazo:
`ceil(horasBase × (100000 - cobertura) / 100000)`.
El máximo sigue siendo −10 % de horas y el coste normal. Una obra ya
iniciada conserva la cobertura y plazo registrados en el recibo de
pago; adquirir más experiencia no la acorta, y no modifica las parcelas
existentes. El pronóstico no genera práctica. Se valida el rango y
momento del diario, se rechazan recibos incompatibles y la recarga no
vuelve a sumar horas. Se muestra cobertura y horas en investigación.

Esta es una prueba aislada en el prototipo Continuo, no un reemplazo de
las 35 tecnologías globales del catálogo legado. Siguiente: inventario
de efectos inmediatos de producción, logística, formación y edificios;
separar además activos y lotes, y emplear capacidades locales, con
compatibilidad explícita. No activar en bloque ni afirmar G0/G1 superados.

### Laboratorio comparativo de preparación del terreno

Una sola variable autorizada: máximo de reducción del plazo de una **obra de campo nueva**, después de difusión, con perfiles `soil-00`, `soil-05`, `soil-10` y `soil-20`. Campaña normal mantiene su 10 %; no modifica reglas de otros edificios, materiales, difusión ni existencias. Los cuatro perfiles comparten interfaz y motor; el parámetro vive en el estado versionado, se elige al iniciar y no se cambia a mitad de campaña. Cada perfil usa una clave de almacenamiento y bloqueo propias. La importación rechaza mezclar perfiles o mezclar experimentos con la campaña normal. Los guardados anteriores sin perfil conservan su semántica.

Escenario reproducible `soil-lab.mjs`: semilla `dirau-115`, sitio 1681, 50 habitantes iniciales, misma expedición, trabajos, estudios locales y 100 % de difusión; herramientas y siembra se fijan como prerrequisito de control, no como hallazgo espontáneo. Se inicia la segunda parcela con un adulto a la hora 256. Resultados: 72/69/65/58 horas (respectivamente). Los costes son iguales. A 1/5/10 años los cuatro brazos convergen en población 50/48/46, alimento 0 y escasez 4/3/3; no se ha demostrado una mejora macroeconómica con esa única obra. El escenario mantiene las decisiones de trabajo fijas después de iniciar la obra, no es un jugador adaptativo. Cambiar exclusivamente la eficiencia de una nueva construcción no sustituye la reforma agrícola #234 ni la adopción real por operaciones agrícolas atribuibles (el piloto actual usa un proxy de producción agregada/turno de agricultores). Los puntos de control comparan el estado restaurado completo, no sólo la hora.

Para reproducir: `node --input-type=module -e "import {runSoilProfiles} from './prototype/origins/continuo/soil-lab.mjs'; console.log(JSON.stringify(runSoilProfiles([1,5,10]),null,2))"` desde la raíz. La primera comparación se ejecuta en una sola semilla; no extrapolar estabilidad de población, balance o equivalencia histórica.
