# Adaptador experimental IndexedDB (#37)

Apilado sobre #85, SHA 06df75435748d9e018965b87a814a0e1f60e5047. Implementa el adaptador navegador, no un contrato de producto aprobado. Consume load/save del contrato comun #84. No introduce I/O en el motor ni cambia el inspector, Juego, Pages o dependencias. Base de datos exclusiva dirau-g1-contract-experiment-v1; un almacen checkpoints, clave active, formato 1 y revision creciente. No realiza borrados, recuperaciones destructivas ni migraciones.

Valida un candidato mediante replay y canonicalizacion antes de abrir la transaccion. Lectura y comparacion de revision mas escritura en una sola transaccion readwrite sin await intermedio. Una revision obsoleta no escribe; un registro existente invalido se conserva y se informa corrupt. El exito se publica solo en oncomplete, no en onsuccess del put. El abort devuelve write-failed. La lectura tambien espera el final de la transaccion. Se cierran conexiones en versionchange; apertura bloqueada/incompatible falla explicitamente. La revision es un token de concurrencia, no una prueba de autenticidad. No garantiza persistencia ante expulsion del navegador, perdida del dispositivo o apagado; no hay recuperacion automatica de una entrada ya corrupta, promesas, adaptador de UI ni politica de autosave. Se usa el sobre experimental con cola, reloj, identidades, RNG y eventos, no el checkpoint LAB (que ademas contiene aserciones).

## Reproduccion

Desde la raiz, con Node 24.24.0 y TypeScript 5.9.3 del lock existente:

```sh
npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
compiler=prototype/g0-headless/toolchain/node_modules/.bin/tsc
"$compiler" -p prototype/g1-storage/tsconfig.json --noEmit &&
"$compiler" -p prototype/g1-storage/tsconfig.json --outDir "$out" &&
mkdir -p "$out/g1-contract-lab" &&
cp prototype/g1-contract-lab/example.json "$out/g1-contract-lab/" &&
cp prototype/g1-storage/{check.mjs,browser.mjs} "$out/g1-storage/" &&
printf '{"type":"module"}\n' > "$out/package.json" &&
node --test "$out/g1-storage/check.mjs"
```

Con Playwright y Chromium autorizados, en la misma sesion:

```sh
PLAYWRIGHT_MODULE=/ruta/a/playwright/index.mjs CHROMIUM_EXECUTABLE=/ruta/a/chromium node --test "$out/g1-storage/browser.mjs"
```

El harness nativo crea un contexto de navegador aislado y un servidor local con allowlist de assets. Cuatro casos: recarga y reanudacion; dos conexiones con CAS concurrente; abort real inyectado tras exito de put (no simula cuota real); importacion y registro corruptos. El runner consolidado incluye los 10 casos de eventos mediante un perfil DOM separado y emision separada del core; no cambia el perfil headless.

## Evidencia y limites

Node 22.16.0 y TypeScript 5.8.3 disponibles localmente: typecheck estricto del adaptador, 10/10 pruebas nuevas con doble de eventos, y 16/16 regresiones de LAB de #85 repetidas juntas (26/26). Se comprobaron los hashes de contract.ts, clock.ts, rng.ts, snapshot.ts, lab.ts, check.mjs y fixtures de base. El doble comprueba la secuencia de callbacks y resultados, no implementa ni certifica el almacenamiento nativo. Dos mutaciones separadas en JS emitido: resolver exito en put.onsuccess (2 fallos), omitir comparacion de revision (1 fallo). Original restaurado 26/26.

Las cuatro pruebas nativas fueron intentadas y todas quedaron bloqueadas en page.goto por ERR_BLOCKED_BY_ADMINISTRATOR antes de acceder a IndexedDB; 0/4 ejercitadas, sin evidencia de concurrencia nativa, recarga ni rollback real. DNS GitHub impide clonar el repo completo localmente: no se repiten las restantes 132 pruebas ni se acredita el runner ampliado (158 casos previstos, aparte de los navegadores). Pendientes versiones exactas, entorno de navegador autorizado, migracion/rechazo de guardados de producto, integracion con UI y promesas. No se cierra G0/G1/#37. Sin CI, merge ni publicacion de Juego.
