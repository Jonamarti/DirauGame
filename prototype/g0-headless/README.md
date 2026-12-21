# G0: misma fixture en Node y navegador

Prototipo desechable de aceptación del ADR (#29) y evidencia para #31, #33 y #35. El núcleo TypeScript no tiene I/O, reloj real, DOM ni RNG global. Las dos ejecuciones cargan el mismo JavaScript emitido. La página sólo consume la función de escenario y muestra el resultado, sin reglas ni acceso a estado. El escenario compara aceptación, rechazo y repetición, y registra el orden de eventos por causa. Todo valor es ficticio, incluidos puntos, semilla y formato de comandos.

Desde esta carpeta, con Node 24.24.0, TypeScript 5.9.3, Playwright y Chromium disponibles (no añade paquetes):

```sh
out="$(mktemp -d)"
tsc -p tsconfig.json --noEmit
tsc -p tsconfig.json --noEmit false --outDir "$out"
cp index.html check.mjs "$out/"
node --test "$out/check.mjs"
```

El harness de Chromium sirve los tres archivos compilados desde interceptación local, sin red externa, y compara el resultado visible con Node byte a byte. Se puede apuntar a módulos/binarios ya disponibles mediante `PLAYWRIGHT_MODULE` y `CHROMIUM_EXECUTABLE`.

No se conecta a Pages ni fija stack definitivo. No consolida el motor, contratos de dominio, guardados, política RNG, calendario ni UI de producto. Falta integrar los límites de #30, toolchain reproducible del proyecto en #31 y medición de presupuesto en móvil real. No abre G0 por sí solo.
