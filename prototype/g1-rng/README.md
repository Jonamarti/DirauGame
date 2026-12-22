# Banco aislado de RNG y replay (#36)

Prueba reproducible de los [contratos #56](https://github.com/Jonamarti/DirauGame/issues/56), no el algoritmo ni contrato definitivo del motor. El [roadmap #1](https://github.com/Jonamarti/DirauGame/issues/1) permite preparar bancos desacoplados mientras G0 y #34/#35 estan pendientes.

## Convenciones del banco

- Candidato Mulberry32 versionado (`mulberry32-v1`), semilla y palabra de estado uint32, contador de extracciones entero seguro. Todas las semillas uint32, incluido cero, son validas. No usa reloj real, Math.random ni I/O. No es un RNG criptografico ni una certificacion de calidad estadistica.
- Cada extraccion devuelve valor y nuevo estado congelado. La restauracion comprueba version, tipos y congruencia de la palabra con semilla y contador modulo 2^32; esto no es una suma de comprobacion de guardados ni garantiza autenticidad.
- `drawBelow` produce enteros en [0, bound), con bound de 1 a 2^32. El muestreo por rechazo evita el sesgo adicional del modulo directo; cada palabra rechazada cuenta como una extraccion. No se presupone que una decision consuma exactamente una palabra.
- `replay` recibe un registro ya aceptado y ordenado por tick y secuencia; rechaza IDs repetidos, orden ambiguo, versiones y entradas invalidas, no reordena ni repara silenciosamente. Registra causa, tick, secuencia, valor y contador. Un tick vacio no consume RNG en este banco. Los limites de 520 ticks y 1024 acciones son del banco, no reglas del juego.
- El contrato real debe acordar el algoritmo, versionado, politica de streams por dominio y orden de consumo con #34/#35. No implementa rechazo de comandos de jugador, persistencia completa, velocidad de UI ni cambios de version. El replay completo del mundo y LAB-010 siguen pendientes.

## Reproduccion

Desde la raiz, con Node 24.24.0 y TypeScript 5.9.3 del lock existente en G0:

```sh
npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
compiler=prototype/g0-headless/toolchain/node_modules/.bin/tsc
"$compiler" -p prototype/g1-rng/tsconfig.json --noEmit &&
"$compiler" -p prototype/g1-rng/tsconfig.json --outDir "$out" &&
cp prototype/g1-rng/check.mjs "$out" &&
printf '{"type":"module"}\n' > "$out/package.json" &&
node --test "$out/check.mjs"
```

## Evidencia y limites

Base 1a6d3d44. Typecheck estricto y 14/14 pruebas locales con Node 22.16.0 y TypeScript 5.8.3. Cuatro vectores de cinco palabras calculados independientemente en Python con aritmetica unsigned modulo 2^32; restauracion tras 73 extracciones y comparacion de las 200 siguientes; replay byte a byte; semilla cero y maxima, limites y rechazo de estados incoherentes. Para semilla 1 y bound 2147483649, la primera palabra se descarta y la segunda es 11749833, con contador 2.

Controles negativos en tres copias desechables: cambiar STEP hace fallar 7/14 pruebas, eliminar rechazo de muestras hace fallar 2/14, omitir orden canonico hace fallar 1/14. Todas devuelven salida 1; el original sigue pasando 14/14. No se pudo obtener la version fijada de TypeScript por DNS (EAI_AGAIN). Repetir con Node 24.24.0/TS 5.9.3, conectar al motor real y comprobar paridad de navegador y Node antes de aprobar. No se modifican workflows, UI ni contratos de producto; no se cierra G0/#36.
