# Banco aislado de escenarios LAB (#38)

Prueba reproducible del runner headless, con el kernel ficticio ya integrado en main por #72. Sigue la propuesta de #67 sin modificarla ni aprobar el contrato definitivo. Referencias: [#38](https://github.com/Jonamarti/DirauGame/issues/38), [#56](https://github.com/Jonamarti/DirauGame/issues/56).

## Perfil y resultados

La fixture JSON declara version, identidad, reglas, semilla, duracion, estado inicial vacio, acciones ordenadas por tick/secuencia y aserciones. Los limites (520 ticks, 256 acciones y aserciones por lista, 65536 unidades UTF-16) son del banco. Se valida toda la entrada antes de simular; no se reordena ni repara la cola. Las acciones de unidades enteras fuera del rango del kernel son comandos rechazables, no errores de formato. IDs repetidos se rechazan como fixture invalida; la idempotencia se prueba por separado en #35.

El tick de planificacion LAB no equivale al contador de acciones aceptadas del kernel ficticio. Tick 0 observa el estado inicial. Las aserciones se evalúan tras ejecutar las acciones del tick, con igualdad exacta y primer fallo por tick y orden declarado. Se observan puntuacion, RNG, contador de aceptaciones, eventos y resultados de comandos. La salida distingue passed, invalid_fixture, unsupported_rules, assertion_failed y not_exercised (evento/comando no observado). No interpreta el contador de eventos como fase de dominio. El CLI emite JSON y solo devuelve salida 0 para passed.

example.json usa datos ficticios (LAB-TOY-001): dos acciones aceptadas, una rechazada y siete aserciones en tres ticks. No acredita LAB-001 a LAB-010 reales ni las reglas economicas o electorales. Solo admite estado inicial vacio, consultas escalares, sin parametros de reglas adicionales, tolerancias, migracion o integracion de guardados. JSON.parse no detecta claves duplicadas. Los contratos productivos y el adaptador al motor deben concretarse tras G0/#33-#36; #39/#40 consumiran evidencia real de dominio.

## Reproduccion

Desde la raiz, con Node 24.24.0 y TypeScript 5.9.3 del lock existente:

```sh
npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
compiler=prototype/g0-headless/toolchain/node_modules/.bin/tsc
"$compiler" -p prototype/g1-lab/tsconfig.json --noEmit &&
"$compiler" -p prototype/g1-lab/tsconfig.json --outDir "$out" &&
cp prototype/g1-lab/{check.mjs,run-fixture.mjs,example.json} "$out/g1-lab/" &&
printf '{"type":"module"}\n' > "$out/package.json" &&
node --test "$out/g1-lab/check.mjs" &&
node "$out/g1-lab/run-fixture.mjs" "$out/g1-lab/example.json"
```

## Evidencia y limites

Base 1a6d3d44; kernel.ts exacto blob 227db10a91844b7ab10adf89a4822f9e67539a1a. Typecheck estricto y 13/13 pruebas locales con Node 22.16.0 y TypeScript 5.8.3. La fixture coincide con la ejecucion directa del kernel, el resultado se reproduce byte a byte, y la CLI produce salida no nula ante fixture roja o ilegible. Controles negativos independientes sobre JavaScript emitido: omitir orden de comandos, ignorar aserciones fallidas y omitir resultado no ejercitado provocan fallos; original restaurado 13/13. Pendiente repetir con las versiones fijadas (no disponibles localmente), conectar el motor real y ampliar consultas y escenarios. Sin cambios de UI, dependencias, workflows ni main; no cierra G0/#38.
