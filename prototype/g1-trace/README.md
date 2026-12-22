# Trazabilidad y exportacion de diagnostico (#40)

Banco aislado sobre la PR #81 (commit 0515928a693641333fc12b663c75ecf3b6d68ca2), que a su vez depende de #80. Consume la misma sesion LAB por pasos, sin reimplementar reglas. Referencias: [#40](https://github.com/Jonamarti/DirauGame/issues/40), [#56](https://github.com/Jonamarti/DirauGame/issues/56).

## Contrato de prueba

- Cada publicacion contiene tick LAB, etiqueta ilustrativa toy-command, comandos con ID, secuencia, unidades y resultado, eventos aceptados con ID causal e indice del kernel, puntuacion anterior/posterior, delta, palabra RNG y contador de aceptaciones. El adaptador coteja los comandos con la fixture y los eventos con los recibos y el estado. Comprueba que antes + suma de deltas = despues y que el RNG no cambia en un tick sin aceptaciones. Si no concilia, falla el diagnostico.
- Las contribuciones son los deltas reales emitidos por el kernel de muestra; no inventamos un desglose interno de RNG. Son puntos enteros, sin redondeo ni saturacion. El kernel admite unidades 1..10; el informe conserva la entrada y el resultado del rechazo. No hay fases, unidades monetarias, redondeos ni limites de dominio productivos instrumentados.
- Exportacion JSON version 1: fixture completa (incluidos seed, version de reglas, comandos y aserciones), publicaciones y resultado terminal del runner. Canonicaliza claves de objetos; conserva orden de arrays. Verificar vuelve a ejecutar la fixture y compara el informe completo, no confia en los deltas importados. No es una firma ni una prueba de autenticidad; no pretende ser parser seguro de archivos externos (JSON.parse acepta claves duplicadas). El limite de 2 millones de unidades UTF-16 al verificar es del banco.
- Comparacion por primer tick observado; dentro del tick, comandos, contribuciones, antes, despues, delta, RNG y contador, en ese orden. Un cambio de ID, secuencia o comando rechazado puede divergir con todos los totales iguales. Los resultados incluyen los valores de ambos lados. Si una asercion detiene la ejecucion y el prefijo coincide, devuelve incomplete, no inventa la parte no observada. Duraciones distintas de dos ejecuciones aprobadas se distinguen de divergencias. Una fixture invalida o incompatible no es comparable. same_trace significa misma trayectoria observada y ambos escenarios aprobados, no igualdad de todos los metadatos de entrada.

## Reproduccion

Desde la raiz, en Bash con Node 24.24.0 y TypeScript 5.9.3 del lock existente:

```sh
npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
compiler=prototype/g0-headless/toolchain/node_modules/.bin/tsc
"$compiler" -p prototype/g1-trace/tsconfig.json --noEmit &&
"$compiler" -p prototype/g1-trace/tsconfig.json --outDir "$out" &&
cp prototype/g1-trace/{check.mjs,cli.mjs} "$out/g1-trace/" &&
cp prototype/g1-lab/example.json "$out/g1-lab/" &&
printf '{"type":"module"}\n' > "$out/package.json" &&
node --test "$out/g1-trace/check.mjs"
```

```sh
node "$out/g1-trace/cli.mjs" export "$out/g1-lab/example.json" > "$out/report.json"
node "$out/g1-trace/cli.mjs" verify "$out/report.json"
node "$out/g1-trace/cli.mjs" compare "$out/g1-lab/example.json" "$out/g1-lab/example.json"
```

El CLI devuelve JSON. Exportar devuelve 0 si el escenario paso, comparar si same_trace, verificar si se reproduce el informe (aunque su asercion sea roja). Otros resultados devuelven 1.

## Evidencia y limites

Typecheck estricto y 15/15 pruebas locales con Node 22.16.0 y TypeScript 5.8.3. Verificados los blobs exactos de kernel.ts (227db10a), lab.ts (57f1074c) y example.json (865f9190) de #81. Comparacion con el runner real de la fixture y CLI; exportacion/replay, totales compensados, IDs causales, orden, entradas faltantes, diagnostico incompleto y duracion. Tres copias negativas emitidas: alterar delta del evento (14 fallos), omitir recibos rechazados (14 fallos), comparar solo puntuacion final de cada tick y RNG (4 fallos). Todas salida 1, original 15/15. Pendiente repetir con las versiones fijadas (DNS GitHub no disponible en el entorno local), conectar motor productivo, instrumentar fases/redondeos/limites reales y validar navegador. No modifica runner, inspector, main ni workflows; no se cierra G0/G1/#40.
