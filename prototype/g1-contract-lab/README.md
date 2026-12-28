# LAB e inspector del contrato comun G1 (#38–#40)

Experimento de integracion apilado sobre [#84](https://github.com/Jonamarti/DirauGame/pull/84), commit 06bbf672c8feabd28f0f6bdfec8e9f5cc74a61e6. Consume exclusivamente begin, step, save y load del contrato comun; no duplica reglas. Conserva los anteriores bancos y sus baselines. No aprueba contratos de producto ni G0/G1; no modifica Juego, Pages ni workflows.

## Alcance

- Fixture LAB versionada con escenario completo, 18 aserciones declaradas y consultas escalares sobre calendario, poblacion, gobierno, puntuacion ficticia, RNG, cola, recibos, eventos y cierres. Se ejecuta una semana por paso. Se valida antes de publicar; se rechaza el orden ambiguo y se diferencia version no soportada, entrada invalida, primer fallo, condicion no ejercitada y aprobado.
- Inspector aislado con control, expectativa incorrecta y evento ausente. Presenta exactamente la sesion publicada y no altera reglas. Reset y checkpoints de intercambio JSON, sin escribir en Web Storage o IndexedDB. El checkpoint se vincula a la fixture completa (incluidas aserciones), se valida mediante load y se reconstruye el prefijo LAB para conservar el contador de aserciones y no superar un terminal rojo. Un restore fallido deja la sesion intacta.
- Diagnostico por tick con comandos, recibos, contribuciones reales emitidas por el contrato, palabra RNG, fecha y cierres. Comprueba conciliacion de puntuacion, origen y orden de recibos/eventos, contadores RNG y cierres unicos. El informe exportado se verifica mediante replay; no es una firma ni un parser seguro de entradas arbitrarias. Comparacion por primer tick observado, identidad inicial y campos ordenados; conserva el orden de arrays. Un prefijo rojo coincidente no es igualdad de trayectorias completas. La comparacion identifica la identidad inicial diferente sin desglosar sus campos.
- Limites del banco: los del contrato #84, 256 aserciones y 2 millones de unidades UTF-16 por entrada LAB. Fechas esperadas se validan sintacticamente. El diagnostico verifica observaciones, no demuestra que las reglas sean correctas por si mismas. No hay economia, elecciones, adaptador IndexedDB ni migraciones reales. La UI no permite mutaciones de comandos y la exportacion de diagnostico se habilita al alcanzar un resultado terminal.

## Reloj de presentación del laboratorio (#34)

El inspector empieza en pausa. Un paso avanza una semana civil. Iniciar programa un paso cada 1000 ms a 1× o cada 250 ms a 4×. Cambiar de velocidad reinicia la espera. No se recuperan ticks por tiempo transcurrido. Pausar, ocultar la página, cambiar de escenario, restablecer o restaurar cancela el avance pendiente. En estado terminal se desactiva la reproducción.

La cadencia se inyecta en playback.mjs. El motor y el formato de guardado permanecen intactos. Las pruebas comparan cada sesión con el avance manual y por lote, incluido el cierre de enero al pasar de 31/01 a 07/02. En navegador se protege una partida de prueba serializada con el contrato compartido y una clave ajena. La validación de una partida de producto y la recuperación sin red quedan pendientes.

## Reproduccion

Desde la raiz, con el lock y runtime fijados en G0:

```sh
npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
compiler=prototype/g0-headless/toolchain/node_modules/.bin/tsc
"$compiler" -p prototype/g1-contract-lab/tsconfig.json --noEmit &&
"$compiler" -p prototype/g1-contract-lab/tsconfig.json --outDir "$out" &&
cp prototype/g1-contract-lab/{example.json,check.mjs,cli.mjs,index.html,ui.mjs,playback.mjs,browser.mjs} "$out/g1-contract-lab/" &&
printf '{"type":"module"}\n' > "$out/package.json" &&
node --test "$out/g1-contract-lab/check.mjs"
```

CLI (desde la misma sesion):

```sh
node "$out/g1-contract-lab/cli.mjs" run "$out/g1-contract-lab/example.json"
node "$out/g1-contract-lab/cli.mjs" export "$out/g1-contract-lab/example.json" > "$out/report.json"
node "$out/g1-contract-lab/cli.mjs" verify "$out/report.json"
node "$out/g1-contract-lab/cli.mjs" compare "$out/g1-contract-lab/example.json" "$out/g1-contract-lab/example.json"
```

Para probar navegador con Playwright y Chromium disponibles (sin dependencia nueva del motor):

```sh
PLAYWRIGHT_MODULE=/ruta/a/playwright/index.mjs CHROMIUM_EXECUTABLE=/ruta/a/chromium node --test "$out/g1-contract-lab/browser.mjs"
```

Para inspeccion manual, servir la carpeta compilada mediante HTTP local y abrir /g1-contract-lab/index.html. No abrir como file:// ni publicar en el canal Juego. El runner consolidado prototype/g1-integration/verify.mjs incluye el nuevo perfil y suite; el modo estricto conserva su comprobacion de versiones.

## Evidencia histórica de #85

Node 22.16.0 y TypeScript 5.8.3 locales: typecheck estricto y 16/16 pruebas nuevas. La base local de contrato, reloj, identidades y RNG se verifico contra los hashes exactos de #84; tambien la fixture de identidades. LAB de tres semanas: score 0/4/4/11, dos aceptaciones, tres rechazos (payload, autoridad, precondicion), cierre enero en tick 2 y dos extracciones RNG. Los cuatro checkpoints reproducen exactamente cada snapshot y el resultado final; se rechazan checkpoint corrupto, de otra fixture o posterior a una asercion fallida. CLI y diagnosticos se verifican por replay. Tres mutaciones independientes sobre copias emitidas (ignorar asercion fallida: 4 fallos; ignorar vinculacion del checkpoint: 1 fallo; alterar contribucion causal: 6 fallos) devuelven salida 1, original 16/16.

Sintaxis de UI y harness verificada. Chromium 144.0.7559.96 inicia pero bloquea la navegacion HTTP local con ERR_BLOCKED_BY_ADMINISTRATOR en los tres casos; ninguna prueba llego a la aplicacion. No se acredita render, viewport, teclado ni aislamiento de almacenamiento en navegador. No se pudo clonar todo el repo por DNS. Por ello no se ha repetido en este corte la regresion anterior de 132 casos ni el runner consolidado completo: se ha ampliado para incluir los 16 nuevos (148 casos previstos). Pendiente ejecutar con Node 24.24.0, TS 5.9.3 y navegador autorizado. No se cierra ninguna puerta, no hay merge ni CI.
