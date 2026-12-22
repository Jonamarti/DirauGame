# Inspector de desarrollo LAB (#39)

Corte aislado, apilado sobre el runner de #38 (PR #80). Base 18f5e7dd6d3fd5d66a9a14ae7f2ab0acbf63e70b. No cambia la vista publicada ni las reglas de producto. [#39](https://github.com/Jonamarti/DirauGame/issues/39), [#56](https://github.com/Jonamarti/DirauGame/issues/56).

El runner existente se factoriza en una ejecucion por pasos, compartida por runLab (CLI) y createLabSession (inspector). La sesion inicializa tick 0, ejecuta un solo tick por paso y se detiene ante el primer resultado terminal. No precalcula ticks futuros; devuelve snapshots congelados, comandos observados, eventos y contador de aserciones. Reset crea una ejecucion nueva de la misma entrada. El contador de acciones aceptadas del kernel no es el tick LAB. No hay temporizadores ni RNG de navegador.

La interfaz es de solo lectura respecto a la simulacion: selecciona una de tres fixtures (control, expectativa incorrecta, evento ausente), avanza y resetea. Las dos variantes modifican deliberadamente una expectativa, no las reglas. Sin importacion arbitraria ni edicion del estado, sin Web Storage, IndexedDB, servidor externo, integracion con Juego o publicacion en Pages. El UI no vuelve a implementar reglas. Las pruebas de almacenamiento son sentinelas del mismo origen, no una prueba del futuro adaptador de guardado.

## Reproduccion

Desde la raiz, con el lock de G0 y Node 24.24.0:

```sh
npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
compiler=prototype/g0-headless/toolchain/node_modules/.bin/tsc
"$compiler" -p prototype/g1-inspector/tsconfig.json --noEmit &&
"$compiler" -p prototype/g1-inspector/tsconfig.json --outDir "$out" &&
cp prototype/g1-inspector/{index.html,ui.mjs,check.mjs,browser.mjs} "$out/g1-inspector/" &&
cp prototype/g1-lab/{example.json,check.mjs,run-fixture.mjs} "$out/g1-lab/" &&
printf '{"type":"module"}\n' > "$out/package.json" &&
node --test "$out/g1-lab/check.mjs" "$out/g1-inspector/check.mjs"
```

Para pruebas de navegador, con Playwright y Chromium disponibles (sin nuevos paquetes del motor):

```sh
PLAYWRIGHT_MODULE=/ruta/a/playwright/index.mjs CHROMIUM_EXECUTABLE=/ruta/a/chromium node --test "$out/g1-inspector/browser.mjs"
```

El test sirve unicamente los assets compilados por HTTP local en un puerto efimero. Se prueban anchos 320/390 px, teclado, variantes, reset y centinelas de almacenamiento. Para inspeccion manual, servir la carpeta temporal con un servidor HTTP local, abrir /g1-inspector/index.html; no subir al canal de Juego. No abrir el HTML como file:// porque carga modulos ES y una fixture JSON.

## Evidencia y limites

Node 22.16.0 y TypeScript 5.8.3 locales: typecheck estricto, 13/13 regresiones del runner y 8/8 pruebas de sesion nuevas. Resultado final de pasos manuales y ejecucion completa identico; reset, terminales rojos, fixture invalida, cero ticks e inmutabilidad. Dos controles negativos en copias emitidas (saltar ticks, reset que no reinicia) provocan fallos; el original sigue verde. Sintaxis de UI y harness verificada con node --check. Chromium se inicia pero bloquea la navegacion local con ERR_BLOCKED_BY_ADMINISTRATOR (4/4 casos no alcanzan la aplicacion); no hay evidencia de render, teclado, viewport ni aislamiento en navegador en este corte. Pendiente repetir con entorno autorizado, versiones fijadas y motor real. No se cierra G0/#39; no CI ni merge.
