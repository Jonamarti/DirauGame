# Validación reproducible del candidato G0/G1

Origen histórico del verificador en [#86](https://github.com/Jonamarti/DirauGame/pull/86), SHA dbaa3906613a917ce69e50b8a0b2001df4d75cc9. Referencias #29–#40 y #56. No incorpora reglas de producto, no modifica los 158 casos de regresión existentes, no publica Juego ni acredita puertas por sí solo.

## Una ejecución, evidencias separadas

Desde la raíz de un checkout Git limpio del candidato, con Node 24.24.0:

```sh
npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund
export PLAYWRIGHT_MODULE=/ruta/absoluta/a/playwright-core/index.mjs
export CHROMIUM_EXECUTABLE=/ruta/absoluta/a/chromium
node prototype/g1-validation/verify.mjs
```

El modo completo exige las versiones exactas del lock (TypeScript 5.9.3) y ejecuta:

| Etapa | Evidencia esperada |
|---|---|
| gate-self-tests | 11 pruebas del propio verificador |
| architecture | 12 archivos TS de los prototipos, política de imports y perfiles separados |
| headless | 158 pruebas del runner consolidado, typechecks separados, grafo G0 original |
| lint y format | Comprobación de las 12 fuentes sin escribir cambios |
| quality-controls | 1 prueba con cuatro defectos inyectados en una copia temporal |
| mobile-metrics | 13 pruebas de métricas, transferencia y servidor local |
| mobile-browser | 1 prueba del contrato compilado en Chromium, 35 toques emulados |
| browser-build | Emisión temporal y copia de los assets requeridos; sin publicación |
| g0-parity | 4 pruebas (3 headless y 1 paridad Chromium/Node) |
| legacy-inspector | 4 pruebas de navegador |
| contract-inspector | 3 pruebas de navegador |
| native-storage | 4 pruebas de navegador/IndexedDB |

Total previsto: 199 casos de node:test, incluidos 13 casos que requieren Chromium. El código de salida no basta: se exige el número exacto de pruebas y que no haya fallos, cancelaciones, skip o TODO. Si cambia la suite, revisar el recuento explícitamente. Se registran logs, entorno y resultado JSON final con prefijo DIRAU_VALIDATION. Un resultado candidate-checks-passed acredita las comprobaciones enumeradas sobre el candidato, no la aprobación de G0/G1. Una etapa bloqueada no equivale a pasar. El modo --headless-only no ejecuta navegadores y siempre se etiqueta partial; sólo con ese modo se permite añadir --allow-unpinned para diagnóstico local. No usarlo para aprobar.

## Política de dependencias

El verificador usa la API de TypeScript y resolución del tsconfig, no expresiones regulares para buscar imports. Cubre los doce archivos TS enumerados del candidato, los conjuntos de entrada de los dos perfiles de compilación y archivos TS adicionales incluso en carpetas nuevas g0-* y g1-*. Prohíbe dependencias inversas al núcleo, imports externos o sin resolver, ciclos incluso de tipos, require directo, import equals, referencias triple barra e imports dinámicos no literales. Conserva el perfil headless con ES2022 y types vacío, y el perfil separado de almacenamiento con DOM. No es una auditoría de seguridad ni de toda API ambiental; no cubre JS de tooling/UI, carpetas fuera de ese alcance ni un futuro motor. El typecheck y las pruebas de determinismo siguen siendo necesarios. Los imports de tipos se consideran dependencias arquitectónicas.

## Interpretar el resultado

El workflow manual de validación del motor ejecuta este archivo sobre el SHA solicitado. La CI habitual de las PR comprueba el empaquetador y la interfaz experimental por separado. El banco móvil requiere Git, un árbol sin cambios en archivos seguidos y acceso HTTP local. El informe de Chromium debe conservar la marca de emulación. Para la medición física seguir [el protocolo de Android](../g0-mobile/README.md).

Consultar la [matriz de evidencia y decisiones por issue](../../docs/quality/estado-g0-g1.md) y el [registro de ejecuciones](https://github.com/Jonamarti/DirauGame/issues/31).
