# 116d · Preparación de integridad, cesión y replay (sin motor)

Refs #116, #115, #1, #56 y #31. G0 activa y #11/#33/#46/#18/#25 pendientes; #126, #135 y #136 siguen en borrador, sin aprobación. Base main b56a1930d3928a318f724306ed3e27e60bfc4a6b; base inmediata #136 b5849ba3f84cb1f34aa38022ab3bec1dde35fe87. PR apilada: tres archivos nuevos, no modifica las entregas previas. Revisadas las rutas de las 19 PR abiertas en el preflight, sin solapes con los archivos asumidos.

## Alcance y dependencias

Reutilizar los contratos candidatos y el mundo seed 116 de 116a–c. #116 posee registro y autorización material, #11 topología, #33 identidades institucionales, #46 censo, #35 comandos y recibos, #36 RNG, #37 guardado, #105 publicación filtrada y #123 términos negociados/control derivado. No duplicar contratos ni introducir módulos del producto. Sin UI, rutas, negociación, reglas de guerra, formato de guardado alternativo ni runner LAB paralelo.

Las pruebas contrastan entradas sintéticas y postcondiciones, no la ejecución del dominio. `territory-116d.cases.json` referencia el blob de la fixture existente; los identificadores de autoridad y de Estado externos son testigos sintéticos, no una prueba de delegación o ciudadanía válida en un motor. Los comandos de futureExecution son intenciones de ensayo pendientes de adaptar a CommandEnvelope/ScenarioFixture aprobados, no un API nuevo. El campo status es not-exercised.

Unidades y orden: personas enteras, identidad por ID opaco, zona por celda, fechas civiles [inicio, fin), null = fin abierto. Sin redondeo ni RNG en el comparador de datos. Una cesión explícita modifica sólo el registro soberano; no hay traslado, naturalización, cambio de afiliación, control o uso implícito. Se propone representar la cesión en la fixture mediante cierre del registro anterior y alta de otro ID en la misma fecha, conservando el historial. No fija la política de IDs de títulos o su representación definitiva. Aplicar una futura transición autorizada en la fase correspondiente del scheduler común #34/#35/#115, con publicación filtrada por #105. El rechazo no altera el estado material/RNG ni emite un evento material nuevo; un recibo de rechazo y el avance normal del reloj se distinguen del efecto de la orden.

## Oráculos preparados

| Caso | Esperado |
| --- | --- |
| ID de derecho repetido idéntico o conflictivo | Snapshot inválido; no confundir duplicado de entidad con reenvío idempotente de comando |
| Cohorte duplicada en dos ubicaciones | Snapshot inválido; no sumar habitantes por duplicado |
| Titular inexistente, celda fuera del mundo | Contraejemplos de referencias de derecho, reclamación, control y soberanía |
| Intervalo invertido o vacío | Snapshot inválido |
| Exclusividad de extracción sobre B | Premisa de ensayo de misma finalidad, zona y distintos titulares: [08/01,22/01) y [15/01,29/01) se solapan; [08/01,22/01) y [22/01,29/01) no se solapan; fin abierto sí solapa al comenzar el segundo el 22/01 |
| Cesión A el 15/01 (t2) | C1 hasta el 15/01 excluido, C2 desde esa fecha; 80 residentes en A, total 100; cohortes, cultura, ciudadanía, pertenencias, asentamientos, controles, usos y reclamaciones iguales |
| Variación de identidad o población tras ceder | Cuatro controles detectan reescritura de cultura, pérdida de ciudadanía, cambio de afiliación y pérdida de una persona |
| Inserción invertida | Orden canónico por ID de colecciones sin orden semántico y conjuntos de vecinos/afiliaciones/ciudadanía; igualdad de datos, no ocultar una población distinta |
| Ida/vuelta JSON | Datos de la fixture iguales; JSON truncado provoca error de parseo; no se prueba carga de sesión |
| Metadatos de replay | Coherencia de checkpoint y cola; ejecución explícitamente pendiente |

La variante de cesión añade antes de la acción dos afiliaciones y ciudadanía no vacía de h1 para que una mutación no pase por comparar listas vacías. La ciudadanía de state1 es una referencia externa de prueba, sin inventar entidades del dominio. La postcondición se suministra como datos, no se computa mediante un comando. Los contraejemplos de integridad ejercitan testigos concretos, no un validador general. El comparador canónico es únicamente herramienta de aserción de estos datos: no elimina duplicados, no ordena eventos/cola ni es contrato de serialización. La premisa de incompatibilidad está acotada al mismo propósito; no aprueba la matriz entre finalidades ni determina quién posee autoridad, política de vacío o control disputado. Las decisiones pendientes de 116a/c se preservan.

## Protocolo pendiente de ejecución real (#35/#36/#37/#38)

1. Adaptar la fixture, referencias y comandos al núcleo aprobado. Verificar primero las consultas materiales de 116a/c (incluyendo derecho de paso t1/t3, vencimiento t4, denegación de fundación t2 y caso de consentimiento explícito; revalidar al ejecutar). No atribuir permiso por desconocimiento, ni exponer causas internas a un observador. Si la condición no llega a ejercitarse, marcar not_exercised.
2. En la variante de cesión, procesar cession-a en t2 por la autoridad pertinente. Comparar por tick mundo y registros, IDs, habitantes, derechos y RNG. La nueva soberanía de A es C2, sus 80 residentes se conservan, y control de A continúa en C1. Programar control-c para t3 (alta material autorizada sobre C; no derivar control). En t2, tras el efecto de cession-a, guardar con recibo/ID procesado y control-c pendiente.
3. Comparar ejecución continua y guardar/restaurar en t2 y continuar hasta t4, con misma seed, versiones y entradas. Por tick comparar mundo completo (incluidas identidades, cultura, ciudadanía, presencia, derechos, títulos y control), cola, recibos, eventos en orden, reloj/cierres y estado RNG. Final: 80 en A, 100 globales, título A=C2, control A=C1 y C=C2, B sin control. Primera divergencia = menor tick y aserción diferente; no normalizar diferencias semánticas.
4. Reenviar cession-a idéntico después de cargar: mismo recibo sin nuevo efecto ni evento; mismo ID con otra carga: conflicto sin efecto. En rama independiente, negar cesión no autorizada y comparar con control al mismo tick sin orden; mundo material y RNG iguales. Guardado inválido (referencia rota, cohorte doble, JSON truncado) o versión no reconocida: conservar sesión vigente; migrar sólo con versión y regla aprobadas, si existen, y verificar igualdad semántica. No presentar parseo JSON como prueba de carga atómica. No reanclar resultados.
5. Con el mismo guion y registros invertidos, verificar igualdad de salida canónica, secuencia de eventos y consultas; mantener orden de comandos por tick/secuencia, no reparar colas ambiguas. Verificar frontera de imports y que sólo la API material aprobada sea consumida por dominios autorizados, sin UI ni exposición de estado oculto.

Ninguno de esos pasos sobre el motor está ejecutado. El guion de replay usa intenciones, no formato ejecutable LAB; sus comprobaciones estáticas no son cobertura de guardado/replay. El caso real de autorización es condición de aceptación de #116, no se da por cumplido con los datos.

## Evidencia reproducible de preparación

Entorno local Node v22.16.0, Git 2.47.3. `git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main` terminó 128 (Could not resolve host: github.com). Se reconstruyeron los seis archivos anteriores y se escribieron los dos nuevos en una copia aislada; no un checkout completo. Se verificaron los ocho blobs locales con `git hash-object` y fetch de GitHub en commit de pruebas 8398d09eec7c1f9421a8db3ca53c2b298f7d49ac:

| Archivo | Blob |
| --- | --- |
| territory-116a.json | 4d8813755558c2d4aea25da8d4295b757f1a1f74 |
| territory-116a.test.mjs | 79f9cadadc9882993d489c4e60387673b4521000 |
| territory-116b.cases.json | 75390d1b08b2bcd4e1cbbbad5937173d5c22ff8a |
| territory-116b.test.mjs | c8d47f6462a1efcbdc7414518ebee0e8700358ff |
| territory-116c.cases.json | 741c388f43a37af69c7f4551063796d678f7e534 |
| territory-116c.test.mjs | 5a040330a7b47865b1ee56e5e8a11d6d067042ed |
| territory-116d.cases.json | 4963c27fc7f83a82ef64d94df2c990713dcf4955 |
| territory-116d.test.mjs | d3c88d3043db6463fd7899c708b508111e8fa326 |

Desde raíz de la copia aislada, se ejecutó:

```sh
node --test docs/lab/fixtures/territory-116a.test.mjs docs/lab/fixtures/territory-116b.test.mjs docs/lab/fixtures/territory-116c.test.mjs docs/lab/fixtures/territory-116d.test.mjs
```

Observado 58/58, salida 0, 0 fallos, skips, TODO o cancelaciones. Las 37 pruebas anteriores se repitieron realmente sobre blobs idénticos; 21 nuevas (1 metadatos, 9 integridad, 3 solapes, 1 cesión, 4 controles negativos de cesión, 1 inversión canónica, 1 JSON, 1 metadatos de replay). No hay primer tick divergente del motor: no se avanzó una sesión.

Control negativo real en copia desechable:

```sh
tmp=$(mktemp -d)
cp docs/lab/fixtures/territory-116a.json docs/lab/fixtures/territory-116d.cases.json docs/lab/fixtures/territory-116d.test.mjs "$tmp/"
sed -i 's/b.from < a.until/b.from <= a.until/' "$tmp/territory-116d.test.mjs"
node --test "$tmp/territory-116d.test.mjs"
status=$?
rm -rf "$tmp"
test "$status" -eq 1
```

Esperado: detectar que dos intervalos contiguos se tratan incorrectamente como solapados. Observado: 20/21, 1 fallo esperado, salida 1, primera divergencia `interval witness: touching-intervals`: esperado no-overlap, observado conflict. El hash del test original permanece d3c88d3043db6463fd7899c708b508111e8fa326. Se trata de mutación del testigo, no del motor.

## Handoff y estado

| Consumidor | Entrega candidata | Condición pendiente |
| --- | --- | --- |
| #117 | IDs y topología de 116a/b, presencia frente a residencia | #11 y #105 aprobados; contacto/observación propia de #117 |
| #119 | Referencias de comunidad/asentamiento/celda; sin inventario duplicado | Contrato de registro aprobado, no inferir derecho de extracción por presencia |
| #118 | Consulta material de 116a/c, permiso de fundación con vigencia y revalidación; caso enclave | Autorización material real, transición atómica y censo #46; no creación automática |
| #123 | Registros independientes y oráculo de cesión/solape | Autoridad, matriz de conflictos y precedencia temporal aprobadas; no segundo registro |

Estos enlaces y archivos constituyen una entrega de preparación para revisión, no un contrato aprobado para integrar. #126/#135/#136 siguen abiertas; revisar la cadena en orden. Regresión global #31, motor, guardado/replay, no interferencia y móvil no ejecutados (dependencias, DNS y Node 24.24.0 fijado ausente). No hay cambios en workflows; revisados filtros CI-preview y validate-engine: esta PR apilada no coincide con los triggers automáticos de CI-preview; validación manual no solicitada. Sin publicación, costes, merge, cambios a main ni cierre/marcado de issue. No iniciar #117 ni otras tareas desde esta entrega.
