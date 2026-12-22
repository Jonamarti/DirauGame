# Comprobación rápida de G0 (#31)

Desde la raíz, Node 24.24.0 y TypeScript 5.9.3 del lock. No se descargan otras dependencias del proyecto.

```sh
toolchain=prototype/g0-headless/toolchain
npm --prefix "$toolchain" ci --ignore-scripts --no-audit --no-fund
npm --prefix "$toolchain" run check:fast
npm --prefix "$toolchain" run test:quality
node prototype/g1-validation/verify.mjs --headless-only
```

En Linux local, el primer control tardó 3,37 s y la prueba negativa conjunta 2,53 s, sin contar instalación. Son observaciones, sin umbral de tiempo. Cada comando npm siguiente se puede ejecutar por separado con el mismo prefijo.

| Paso de check:fast | Cobertura y resultado esperado |
| --- | --- |
| lint | AST de las 12 fuentes TS de la política de arquitectura. Rechaza debugger, any explícito y accesos directos a Math.random o Date.now. No resuelve alias, indexación ni sombreado de nombres. |
| format:check | Las mismas fuentes, LF, sin tabuladores ni espacios finales y con un único LF final. No escribe archivos ni evalúa el estilo completo. |
| node prototype/g1-validation/architecture.mjs (desde la raíz) | Grafo permitido, perfiles y fuentes en directorios registrados. Una carpeta nueva requiere ampliar la política. |
| typecheck:candidate | tsc --noEmit del conjunto puro y del adaptador con DOM por separado. El script typecheck original sigue limitado a la fixture G0. |

El conjunto rápido pasó en limpio. test:quality copia los bancos en una carpeta temporal y parte del kernel original en cada caso. Resultados observados y esperados en kernel.ts, todos con salida no nula y diagnóstico comprobado.

| Cambio aislado | Control | Diagnóstico |
| --- | --- | --- |
| Math.random() | lint | Non-deterministic Math.random |
| Espacio al final de comentario | format:check | Expected LF |
| Asignar 1 a string | typecheck:candidate | TS2322 |
| Leer document.title | typecheck:candidate | TS2584 |

La validación parcial dio 10/10 del verificador, grafo sin errores y 158/158 de regresión. Para las ocho etapas, seguir la [receta de navegador](../../prototype/g1-validation/README.md) y ejecutar sin --headless-only. El workflow manual de motor ejecuta esas ocho etapas y no incluye los comandos nuevos. Pages tiene su propio flujo.
