# Banco aislado de comandos y eventos (#35)

Prueba reproducible de los [contratos #56](https://github.com/Jonamarti/DirauGame/issues/56), no el CommandEnvelope definitivo. El [roadmap #1](https://github.com/Jonamarti/DirauGame/issues/1) permite preparar bancos aislados mientras G0 y #33/#34 estan pendientes. No se importa codigo de otras ramas.

## Convenciones del banco

- Un tick fijo (7), un actor autorizado (government-a), una entidad (state-a), puntuacion ficticia 0..100 y delta entero no nulo entre -10 y 10. expectedScore es una precondicion deliberadamente simple. No define autoridad politica, politicas, presupuesto ni RNG reales.
- dispatch valida el sobre y payload, compara el ID con recibos aceptados, valida tick, autoridad, secuencia creciente, precondicion y limites. Rechazo devuelve exactamente el snapshot anterior. Repetir el mismo sobre canonico devuelve duplicate sin nuevos eventos; reutilizar el ID con otro contenido es conflict. Solo se recuerdan comandos aceptados en este banco.
- Un comando aceptado emite un evento inmutable con causa, tick, secuencia, fase, entidad y valor anterior/posterior. rngCounter representa consumo ficticio: incrementa una vez al aceptar, nunca al rechazar o duplicar. No es un generador aleatorio.
- dispatchBatch admite sobres del mismo tick. Valida formato y tick y rechaza el lote entero si hay secuencias ambiguas; permite repeticion exacta. Ordena por secuencia y ejecuta despues cada comando de forma independiente. No es una transaccion atomica de multiples comandos ni la futura cola temporal. El orden, las precondiciones y el tratamiento de reintentos rechazados deberan acordarse al integrar #33/#34/#36.

## Reproduccion

Desde la raiz, con el lock existente y Node 24.24.0:

```sh
npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
compiler=prototype/g0-headless/toolchain/node_modules/.bin/tsc
"$compiler" -p prototype/g1-commands/tsconfig.json --noEmit &&
"$compiler" -p prototype/g1-commands/tsconfig.json --outDir "$out" &&
cp prototype/g1-commands/check.mjs "$out" &&
printf '{"type":"module"}\n' > "$out/package.json" &&
node --test "$out/check.mjs"
```

## Evidencia y limites

Base 1a6d3d44. Typecheck estricto y 13/13 pruebas en Node 22.16.0 y TypeScript 5.8.3 locales. Tres copias negativas separadas: omitir autoridad, suprimir resultado duplicate y omitir ordenacion; cada una falla 2 de 13 pruebas y devuelve salida 1. El original permanece intacto. Los rechazos comparan identidad y SHA-256 del snapshot, incluido contador y eventos. El lote se compara contra ejecucion individual y otro orden de llegada. No se pudo obtener TypeScript 5.9.3 por DNS (EAI_AGAIN); repetir con el lock y runtime 24.24.0 antes de aprobar. No hay integracion con el motor, reloj real, persistencia, RNG, interfaz ni autoridades de dominio; no se ejecuta CI ni se cierra G0/#35.
