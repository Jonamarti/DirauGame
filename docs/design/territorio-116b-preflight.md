# 116b · Preparación del registro territorial (sin implementación)

Refs #116, #115, #1, #56, #30, #31. G0 activa y dependencias #11/#33/#46/#18/#25 abiertas; 116a en revisión (#126), no aprobada. Entrega exclusivamente preparatoria, no habilita P1 ni acredita 116b. Base main b56a1930d3928a318f724306ed3e27e60bfc4a6b; base inmediata #126, 889427bd71707a30eb98d4393203d7cd91aeed03. PR apilada para no duplicar ni modificar los archivos de 116a. No retarget a main hasta revisar la dependencia.

## Contrato de entrada y propietarios

Consumir la propuesta de 116a y la topología versionada de #11; #33 provee referencias institucionales; #46 conserva los únicos registros de cohortes, su cantidad y ubicación. #116 posee registro de asentamientos/presencia y relaciones territoriales; consulta las cohortes mediante IDs, no crea otro censo. #118 solicita el alta de un asentamiento mediante una transición autorizada; ni alta ni cambio de tipo se simulan aquí. #105 decide lo publicable al observador.

Candidato de adaptación de las pruebas: recibir snapshot material y referencias de dominios externos resueltas; validar referencias y topología antes de publicar; devolver snapshot inmutable o rechazo interno sin modificar el original. No se fija firma de API, esquema de guardado, formato de error, namespace de IDs ni estructura de índices de producto mientras falten #30/#33/#46. No introducir módulos vacíos ni importar el banco g1-state como si fuera el motor.

Unidades: personas y área entera en m² según 116a; recuento por ubicación única, afiliaciones no excluyentes; sin redondeo ni aleatoriedad en estas consultas. El total físico suma residentes por celda más tránsito, nunca los subtotales de afiliaciones. Fecha civil e intervalo [inicio, fin) según #34/#56. Las variantes son snapshots sintéticos independientes, no una secuencia de comandos ni un nuevo reloj.

## Oráculos reutilizables

`../lab/fixtures/territory-116b.cases.json` contiene deltas sobre el mismo `territory-116a.json` (seed 116, v1, blob fijado); no copia el mundo. Cada variante parte de una copia independiente de la base. Los paths por índice y los sets `externalRefs` son sólo metadatos de ensayo, no IDs/contratos de producto: el adaptador futuro los transforma en las referencias acordadas. La etiqueta `invalid-snapshot` expresa el resultado esperado, no el código definitivo de rechazo. La propuesta de 116a presupone activos los asentamientos de la fixture que no tienen lifecycle; no se añade un default implícito al motor.

| Caso | Esperado |
| --- | --- |
| h1 tiene afiliaciones C1 y C2 | A/B/C 80/0/20; total físico 100; C1 80 y C2 100, suma de afiliaciones 180, no población |
| h2 sólo en tránsito | A/B/C 80/0/0; tránsito 20; total 100 |
| C1 vinculado a StateId sintético | Conserva ID comunitario y las cohortes; total 100 |
| s1 de civil a urban | Mismo ID, celda y comunidad, sin crear población; sólo par de snapshots |
| s1 y s3 en A | Dos IDs distintos, 80 residentes en A, total 100; no implica autorización de fundación |
| B en t1 y t3 | 0 residentes en ambos; 2 y 0 presencias estacionales; claim1 persiste; no se deduce vacío, permiso o soberanía |
| Negativas | 10 contraejemplos: afiliación inexistente, residencia fuera del mundo, celda y tránsito simultáneos, tránsito y Estado inexistentes, dos referencias rotas de Settlement, arista duplicada, autoarista, vecindad asimétrica |

Los tests sólo contrastan aritmética, identidad y testigos concretos de datos; no implementan un validador general, no ejecutan comandos, no mueven cohortes y no prueban autorización. No duplicar estos helpers en el dominio. Al habilitar 116b, reutilizar los casos para probar el registro real y sus rechazos sin mutación, no sustituir la prueba de motor por las comprobaciones del oráculo. Las variantes de 116a conservan sus propios controles previos.

## Evidencia reproducible de preparación

Entorno local Node v22.16.0 y Git 2.47.3. Comando desde raíz de una copia aislada de cuatro archivos (no checkout completo):

```sh
node --test docs/lab/fixtures/territory-116a.test.mjs docs/lab/fixtures/territory-116b.test.mjs
```

Observado 23/23, 0 fallos, cancelaciones, skips o TODO: 5 regresiones de 116a y 18 comprobaciones nuevas (1 de identificación de fixture, 5 variantes positivas, 2 fronteras y 10 contraejemplos). No hay primer tick divergente: no se avanzó un motor.

Control negativo real en copia desechable (mantener intacto el original):

```sh
tmp=$(mktemp -d)
cp docs/lab/fixtures/territory-116a.json docs/lab/fixtures/territory-116b.cases.json docs/lab/fixtures/territory-116b.test.mjs "$tmp/"
node --input-type=module - "$tmp/territory-116b.cases.json" <<'JS'
import {readFileSync,writeFileSync} from 'node:fs';
const p=process.argv[2]; const x=JSON.parse(readFileSync(p)); x.positive[0].expected.total=180; writeFileSync(p,JSON.stringify(x));
JS
node --test "$tmp/territory-116b.test.mjs"
status=$?
rm -rf "$tmp"
test "$status" -eq 1
```

Esperado: detectar que sumar afiliaciones da 180 pero el total físico es 100. Observado: 17/18, falla `oracle: overlapping-political-membership`, esperado 180 frente a calculado 100, salida 1. Es un control del oráculo, no una mutación del motor.

`git hash-object` de los cuatro archivos locales, contrastado con fetch de GitHub en commit de pruebas 9018dccb53d32276ed33d38539e1b2ecbbdb90a7:

| Archivo | Blob |
| --- | --- |
| territory-116a.json | 4d8813755558c2d4aea25da8d4295b757f1a1f74 |
| territory-116a.test.mjs | 79f9cadadc9882993d489c4e60387673b4521000 |
| territory-116b.cases.json | 75390d1b08b2bcd4e1cbbbad5937173d5c22ff8a |
| territory-116b.test.mjs | c8d47f6462a1efcbdc7414518ebee0e8700358ff |

Regresión completa #31 no ejecutada: `git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main` termina 128 (DNS: Could not resolve host); Node 24.24.0 fijado no disponible. No se ejecutan integración, navegador, Android ni mediciones de rendimiento. Revisados workflows vigentes: CI de preview restringida a PR hacia main/dot/62-mobile-map-prototype y push main; la PR apilada no coincide; validación de motor manual, no se invoca. No se modifica CI ni Pages.

## Pendientes antes de implementar

- Aprobación de 116a y puertas/prerrequisitos de #1/#56; fijar topología, IDs persistentes, esquema de cohortes y tránsito, límites/índices y resolución espacial con los dueños #11/#33/#46.
- Las referencias de tránsito y Estado del banco son sintéticas; no demuestran la integración interdominio. Acordar con #46 si admite cohortes de tamaño cero, y reglas de división/fusión. No fijarlas aquí.
- La coexistencia de usos no resuelve derechos. No avanzar 116c (permisos/control) ni 116d (integridad integral, cesión, guardado/replay). No se afirma aceptación de producto ni consenso de otros agentes.
- Tras revisión de #126, actualizar la base/fixtures de la PR apilada con los contratos aprobados; repetir los tests, preservar discrepancias y realizar la integración real sólo cuando corresponda.

Sin cambios a main, sin merge, sin cierre ni marcado de 116b.
