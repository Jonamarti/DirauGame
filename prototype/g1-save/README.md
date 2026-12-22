# Banco de guardado y carga (#37)

Prueba aislada con el kernel ficticio ya integrado en main por #72. No define SaveEnvelope de producto, no importa las ramas pendientes #75/#76/#77/#78. Referencias: [#37](https://github.com/Jonamarti/DirauGame/issues/37), [#56](https://github.com/Jonamarti/DirauGame/issues/56).

El envelope de prueba contiene version, reglas, semilla, snapshot con RNG y recibos aceptados, y cola pendiente ordenada por secuencia. Se reconstruye el estado desde los recibos con el kernel existente; se rechazan contadores, RNG, score o cola inconsistentes. No se corrigen ni reordenan comandos. Las versiones desconocidas se rechazan explicitamente; no hay migracion definida. Los limites (256 comandos totales y 65536 unidades UTF-16 de texto) son del banco, no reglas del juego. JSON.parse no detecta claves duplicadas y la reconstruccion no es un checksum ni una garantia de autenticidad. No es un parser definitivo de guardados externos.

La restauracion conserva los IDs aceptados y compara la continuacion con la ejecucion sin interrupcion. El adaptador de prueba usa compare-and-swap por revision: valida antes de escribir, distingue error, revision obsoleta y exito. Las garantias de escritura dependen de que el adaptador cumpla el contrato atomico; el doble en memoria no acredita IndexedDB, reapertura del navegador, concurrencia real ni cuotas. Las promesas, guardados completos, fases y migraciones se incorporaran cuando existan sus contratos. No certifica LAB-009 de producto.

## Reproduccion

Desde la raiz, con Node 24.24.0 y TypeScript 5.9.3 del lock existente:

```sh
npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
compiler=prototype/g0-headless/toolchain/node_modules/.bin/tsc
"$compiler" -p prototype/g1-save/tsconfig.json --noEmit &&
"$compiler" -p prototype/g1-save/tsconfig.json --outDir "$out" &&
cp prototype/g1-save/check.mjs "$out/g1-save/" &&
printf '{"type":"module"}\n' > "$out/package.json" &&
node --test "$out/g1-save/check.mjs"
```

## Evidencia

Base 1a6d3d44; kernel.ts exacto blob 227db10a91844b7ab10adf89a4822f9e67539a1a. Typecheck y 14/14 pruebas locales con Node 22.16.0 y TypeScript 5.8.3 disponibles. Cinco cortes de guardado de una secuencia de cuatro comandos producen exactamente el mismo estado final y eventos restantes. Se comprueba idempotencia tras cargar, rechazo de JSON y versiones, cola, limites, fallo de escritura y revision obsoleta. Controles negativos sobre copias emitidas: eliminar validacion de RNG, eliminar comprobacion de secuencia y eliminar CAS del doble; los tres provocan fallos. Original restaurado: 14/14. Pendiente repetir con las versiones del lock, integrar contratos G1, promesas, adaptador real y probar navegador. Sin cambio en main, UI o CI. G0 y #37 siguen abiertos.
