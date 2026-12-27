# 116c · Preparación de derechos y control básico (sin motor)

Refs #116, #115, #1, #56 y #31. G0 activa, #11/#33/#46/#18/#25 abiertas; 116a y 116b siguen en revisión (#126 y #135), sin aprobación. Base main b56a1930d3928a318f724306ed3e27e60bfc4a6b; base inmediata #135 8ed69581b113e6fb10dcca2d98f55fcb576e659b. PR apilada para reutilizar las fixtures y no duplicar ni editar el trabajo previo. Se revisaron las rutas modificadas de las 18 PR que estaban abiertas, sin solapes con los tres archivos nuevos.

## Contrato y alcance de esta preparación

Reutilizar exclusivamente la propuesta de 116a: `territorialAccess(snapshot, {cellId, actorId, purpose, date})`. #116 es dueño de los registros de derechos, reclamaciones, control y soberanía y de la evaluación material; #123 negocia y propone términos, no escribe un segundo registro. #118 solicita el registro de un asentamiento tras cumplir guardas y revalidar el permiso; #46 conserva la población; #105 publica sólo lo observado/autorizado. No se añade API nueva, algoritmo de control ni validador general. No se introduce un segundo reloj, política de acceso ni esquema de guardado.

Cada derecho tiene zona, titular, finalidad, procedencia de autoridad, vigencia civil [from, until) y exclusividad; el inicio se incluye y el fin se excluye; null representa fin abierto. Fechas ISO civiles del reloj #34, no del reloj real. Comparar por fecha efectiva, no esperar a publicar el siguiente tick para hacer caducar un permiso. Para ejecución futura, obtener snapshot de la fase correspondiente y comprobar materialmente de nuevo la acción: un permiso válido al planificar no garantiza que siga vigente al actuar. Según #115, el orquestador valida compromisos, llegadas o ejecución en su fase y publica sólo en fase 8 por #105. No establecer aquí una precedencia de cambios concurrentes: depende de #35 y del scheduler. No hay magnitudes fraccionarias, redondeo ni RNG en las consultas de registros; el total poblacional permanece inalterado si sólo cambian derechos o control. Entradas/causas internas no pueden convertirse directamente en errores, opciones, costes, tiempos ni IDs del jugador.

Los deltas de `../lab/fixtures/territory-116c.cases.json` usan la misma fixture seed 116 v1 de #126, blob fijado. Se parte de snapshots independientes, no una partida ni un conjunto de comandos. Las consultas sobre días intermedios comprueban predicados de vigencia de registros de ensayo, no una capacidad aprobada del reloj para reconstruir o predecir snapshots. No se llama a territorialAccess real: la función local matches identifica sólo coincidencias explícitas de registros; no decide validez de autoridad, terreno, derechos implícitos, conflictos ni admisión pública. Los campos materialExpected son oráculos de aceptación futura o pendientes, no resultados del motor.

## Casos y oráculos

| Caso | Esperado del dato / oráculo de producto pendiente |
| --- | --- |
| Paso C1 en B: 7/8/28/29 enero 2026 | [] / right1 / right1 / []; permiso propuesto denegado/permitido/permitido/denegado en la situación acotada de #116a |
| Distinto titular y distinta celda | Ningún grant explícito coincidente para C2 en B o C1 en C; decisión material pendiente, no equiparar ausencia de registro con prohibición universal |
| Distinta finalidad | Paso no autoriza fundación en B el 15/01; no hay grant de foundation |
| Uso compartido | right2 y right3 activos el 15/01, titulares C1 y C2, ambos no exclusivos; B sin control ni soberanía |
| Fin abierto | Variante right1.until=null conserva coincidencia el 29/01, fecha en que el original caduca |
| Revalidación | Planificación 15/01: right1; ejecución 22/01: right1 en base, ninguno si snapshot autorizado termina vigencia el 22/01; resultado propuesto denegado en B; no reutilizar la decisión de planificación |
| Exclusividad | Variante explícita exclusiva desde 22/01 sin transferir reclamación/control/soberanía; no se adjudican conflictos |
| Enclave consentido | Premisa sintética de consentimiento de todas las autoridades y viabilidad; grant foundation de 22/01 a 29/01 no autoriza extracción. El grant solo no crea Settlement. Un snapshot posterior con s3 en B conserva reclamación, control, soberanía y cohortes, sin anexión ni naturalización |
| Control local | Registro autorizado de C2 sobre C desde 22/01: C1 controla A y C2 C, B ninguno; cada actor controla 1 de 3 celdas, no P1. Soberanía permanece sólo en A (C1); no se deriva control de población, rutas o fuerza |

Las variantes de enclave/control suponen las condiciones de aplicación verificadas fuera del banco y contienen postcondiciones, no evidencias de que una transición se haya validado o realizado. El enclave no simula traslado de población, construcción, costes ni ciclo de vida; #118/#46 serán responsables de esos cambios. Las causas de ausencia de autorización no se exponen al jugador: verificar no interferencia y observación autorizada en #105 cuando exista su contrato. No se adelanta 116d (rechazo integral, cesión, replay/guardado).

## Decisiones no resueltas

Se preservan dos alternativas para una misma entrada, sin elegirlas en código ni ejecutar esas decisiones:
- Celda realmente vacía y viable sin presencia/derecho/título/reclamación: política explícita abierta permite; sin esa política requiere resolución. #11/#118/#123 deben aprobar qué reglas establecen acceso. Desconocimiento del observador nunca equivale a vacío material.
- Extracción exclusiva y paso no exclusivo sobre la misma celda/intervalo: compatibles por finalidad, o requiere resolución si la ocupación impide el paso. #123 y #116 deben acordar la matriz física/jurídica y la prioridad. No se implementa ni certifica incompatibilidad por solape (116d).
- C2 reclamante y C1 en otra celda pueden carecer de concesión explícita sin que eso agote sus derechos materiales; los dos oráculos permanecen pending.
- Acordar con #35 cuándo se acepta una terminación anticipada y su trazabilidad; el caso earlyEnd aporta un snapshot revisado, no un comando ni un método de revocación.

## Evidencia reproducible

Entorno local Node v22.16.0, Git 2.47.3. Se ejecutó `git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main`: salida 128, DNS Could not resolve host. Por ello se reconstruyó una copia aislada de los seis archivos de prueba y datos, no un checkout completo; `git hash-object` de cada archivo confirma los blobs que luego se cotejaron con GitHub en el commit de pruebas 768cb224b26fd1606fcd97db9bb158134c817f9f:

| Archivo | Blob |
| --- | --- |
| territory-116a.json | 4d8813755558c2d4aea25da8d4295b757f1a1f74 |
| territory-116a.test.mjs | 79f9cadadc9882993d489c4e60387673b4521000 |
| territory-116b.cases.json | 75390d1b08b2bcd4e1cbbbad5937173d5c22ff8a |
| territory-116b.test.mjs | c8d47f6462a1efcbdc7414518ebee0e8700358ff |
| territory-116c.cases.json | 741c388f43a37af69c7f4551063796d678f7e534 |
| territory-116c.test.mjs | 5a040330a7b47865b1ee56e5e8a11d6d067042ed |

Desde la raíz de la copia aislada:

```sh
node --test docs/lab/fixtures/territory-116a.test.mjs docs/lab/fixtures/territory-116b.test.mjs docs/lab/fixtures/territory-116c.test.mjs
```

Observado 37/37, 0 fallos, cancelaciones, skips o TODO. 5 de 116a, 18 de 116b, 14 de 116c (1 metadatos, 7 consultas de coincidencia, 6 casos de variantes/uso compartido). No se ejecutó el motor y no se observó primer tick divergente. Estos checks sólo acreditan coherencia de las entradas y testigos de oráculos; no acreditan el resultado material de comandos, permisos ni control.

Control negativo real en copia desechable del test (sin tocar los archivos originales):

```sh
tmp=$(mktemp -d)
cp docs/lab/fixtures/territory-116a.json docs/lab/fixtures/territory-116c.cases.json docs/lab/fixtures/territory-116c.test.mjs "$tmp/"
sed -i 's/date < r.until/date <= r.until/' "$tmp/territory-116c.test.mjs"
node --test "$tmp/territory-116c.test.mjs"
status=$?
rm -rf "$tmp"
test "$status" -eq 1
```

Esperado: detectar que la caducidad deja de ser exclusiva. Observado: 10/14, 4 fallos (end-exclusive, open end, execution recheck, enclave), salida 1, sin skip/TODO. Primer fallo del control: grant witness: end-exclusive, 29/01, esperado [], observado [right1]. Es una mutación del testigo aislado, no del motor; hash del test original conservado.

## Regresiones y bloqueos

Regresión local 116a/b efectivamente repetida sobre blobs idénticos: 23/23. Regresión global #31, integración/replay, navegador y Android no ejecutados: no checkout completo (DNS) y Node 24.24.0 fijado ausente; las puertas tampoco están aprobadas. No se certifica el motor ni se reanclan resultados. Revisados workflows vigentes: CI-preview filtra PR a main/dot/62-mobile-map-prototype, esta PR apilada no coincide; validate-engine es manual y no se solicita. Sin cambios de CI, publicación, costes o permisos.

Antes de implementar: aprobar #126/#135 y prerrequisitos, revisar contratos de 116a con #105/#118/#123, acordar precedencia temporal, autoridades y casos pendientes; adaptar oráculos a la API aprobada, ejecutar reglas reales y regresiones. No retarget a main, no merge ni cierre de issue, no marcar casillas, no iniciar 116d.
