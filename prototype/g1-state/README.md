# Banco aislado de identidades del Estado (#33)

Propuesta de prueba reproducible, no contrato de WorldState ni implementacion de elecciones. El [roadmap #1](https://github.com/Jonamarti/DirauGame/issues/1) permite preparar fixtures mientras G0 permanece pendiente; [#56](https://github.com/Jonamarti/DirauGame/issues/56) exige identidades separadas, IDs estables y estado serializable.

## Perfil de esta fixture

Una nacion, un Estado, un regimen, un territorio, cinco provincias, dos gobiernos candidatos y una poblacion de 1000 personas. Las referencias son IDs escalares, nunca enlaces entre objetos. El Estado apunta al gobierno vigente: cambiar esa referencia en una copia de la fixture no cambia las identidades ni la poblacion. No implica que una eleccion real solo cambie un campo; los eventos y efectos pertenecen a #35 y #59.

El decodificador reconstruye y congela un snapshot JSON, valida referencias y pertenencia, IDs distintos, un recuento por provincia y suma de habitantes. Los recuentos son enteros seguros no negativos; la suma se comprueba tambien contra desbordamiento. La version, cardinalidades, campos exactos y formato de IDs son convenciones de este banco, no restricciones de juego ni modelo de soberania general. Se conserva el orden de listas declarado. No es un parser de guardados no confiables (por ejemplo, JSON.parse acepta claves repetidas); no cubre migraciones, cuotas, fechas, RNG, comandos, cohortes o contabilidad.

## Reproduccion

Desde la raiz, con Node 24.24.0 y TypeScript 5.9.3 del lock existente en G0:

```sh
npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
compiler=prototype/g0-headless/toolchain/node_modules/.bin/tsc
"$compiler" -p prototype/g1-state/tsconfig.json --noEmit &&
"$compiler" -p prototype/g1-state/tsconfig.json --outDir "$out" &&
cp prototype/g1-state/fixture.json prototype/g1-state/check.mjs "$out" &&
printf '{"type":"module"}\n' > "$out/package.json" &&
node --test "$out/check.mjs"
```

## Evidencia y limites

Base `1a6d3d44`. Typecheck estricto y 12/12 pruebas locales con Node 22.16.0 y TypeScript 5.8.3 disponibles. Control negativo en copia desechable: omitir la comprobacion de pertenencia de gobiernos hace fallar la prueba de gobierno ajeno; salida 1. Se conserva intacto el original. La consulta del registro npm fallo por DNS, por lo que queda pendiente repetir con Node 24.24.0 / TS 5.9.3 del lock. No se modifican motor, UI, CI ni otras PR. G0, integracion con comandos/guardado y reglas de alternancia siguen pendientes.
