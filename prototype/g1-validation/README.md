# Validación reproducible del candidato G0/G1

Corte de revisión apilado sobre [#86](https://github.com/Jonamarti/DirauGame/pull/86), SHA dbaa3906613a917ce69e50b8a0b2001df4d75cc9. Referencias #29–#40 y #56. No incorpora reglas de producto, no modifica los 158 casos de regresión existentes, no publica Juego ni acredita puertas por sí solo.

## Una ejecución, evidencias separadas

Desde la raíz de un checkout limpio del candidato, con Node 24.24.0:

```sh
npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund
export PLAYWRIGHT_MODULE=/ruta/absoluta/a/playwright-core/index.mjs
export CHROMIUM_EXECUTABLE=/ruta/absoluta/a/chromium
node prototype/g1-validation/verify.mjs
```

El modo completo exige las versiones exactas del lock (TypeScript 5.9.3) y ejecuta:

| Etapa | Evidencia esperada |
|---|---|
| gate-self-tests | 10 pruebas del propio verificador |
| architecture | 12 archivos TS de los prototipos, política de imports y perfiles separados |
| headless | 158 pruebas del runner consolidado, typechecks separados, grafo G0 original |
| browser-build | Emisión temporal y copia de los assets requeridos; sin publicación |
| g0-parity | 4 pruebas (3 headless y 1 paridad Chromium/Node) |
| legacy-inspector | 4 pruebas de navegador |
| contract-inspector | 3 pruebas de navegador |
| native-storage | 4 pruebas de navegador/IndexedDB |

Total previsto: 183 casos de node:test, incluidos 12 casos que requieren Chromium. El código de salida no basta: se exige el número exacto de pruebas y que no haya fallos, cancelaciones, skip o TODO. Si cambia la suite, revisar el recuento explícitamente. Se registran logs, entorno y resultado JSON final con prefijo DIRAU_VALIDATION. Un resultado candidate-checks-passed acredita las comprobaciones enumeradas sobre el candidato, no la aprobación de G0/G1. Una etapa bloqueada no equivale a pasar. El modo --headless-only no ejecuta navegadores y siempre se etiqueta partial; sólo con ese modo se permite añadir --allow-unpinned para diagnóstico local. No usarlo para aprobar.

## Política de dependencias

El verificador usa la API de TypeScript y resolución del tsconfig, no expresiones regulares para buscar imports. Cubre los doce archivos TS enumerados del candidato, los conjuntos de entrada de los dos perfiles de compilación y archivos TS adicionales en sus carpetas. Prohíbe dependencias inversas al núcleo, imports externos o sin resolver, ciclos incluso de tipos, require directo, import equals, referencias triple barra e imports dinámicos no literales. Conserva el perfil headless con ES2022 y types vacío, y el perfil separado de almacenamiento con DOM. No es una auditoría de seguridad ni de toda API ambiental; no cubre JS de tooling/UI, carpetas fuera de ese alcance ni un futuro motor. El typecheck y las pruebas de determinismo siguen siendo necesarios. Los imports de tipos se consideran dependencias arquitectónicas.

## Revisión antes de cerrar las puertas

| Issue | Estado de revisión del candidato |
|---|---|
| #29 | ADR #66 provisional; decisión final de cliente y mediciones móviles pendientes |
| #30 | Grafo exacto del candidato contrastado por lectura de fuente; nuevo control AST preparado; ejecución completa sobre checkout real pendiente |
| #31 | Lock y runner reproducibles; ejecutar versiones exactas, todos los checks y navegador; política de lint/formato e integración de CI pendiente |
| #32 | Criterios definidos en la issue; plantillas de evidencias y aprobación pendientes |
| #33 | Identidades y referencias probadas en bancos; contrato de producto pendiente |
| #34 | Calendario y avance manual/por lotes probados; pausa y velocidades reales de aplicación pendientes |
| #35–#36 | Comandos, autoridad de fixture, RNG y replay probados; aprobación de contratos y algoritmo pendiente |
| #37 | Adaptador implementado, pruebas con doble; validar IndexedDB nativo, conexión a aplicación, guardados y promesas cuando exista su contrato |
| #38–#40 | LAB, inspector y trazas sobre contrato ficticio; navegador pendiente; no acreditan escenarios de dominio futuros ni redondeo monetario |

Conservar SHA, versiones, comando, fixture, seed, resultado esperado/observado, controles negativos y estado de cada criterio. No cerrar una issue por compilación, una captura o un check parcial. Acordar qué criterios de fases futuras deben diferirse explícitamente según #56. Revisar #66, #67 y PR apiladas #83–#86; no fusionar duplicados ni declarar aprobado G0/G1 de forma automática.

## Evidencia de este corte

Node 22.16.0 y TypeScript 5.8.3 locales: 10/10 pruebas nuevas del verificador sobre fixtures sintéticas del compilador, con detección de dependencias inversas, ciclos, perfiles incorrectos, resultados incompletos y errores de proceso. Los tres archivos del nuevo verificador se contrastaron por hash con los probados. En un árbol temporal sintético (no DIRAU), el orquestador completo terminó sus ocho etapas; al omitir una prueba en la suite ficticia de navegador devolvió fallo, al usar un lock de Node 24.24.0 con Node 22 devolvió fallo, y el modo headless explícito no fijado devolvió partial. Estos controles prueban la herramienta, no el motor.

Se leyeron los doce archivos TS del candidato #86 por el conector y se verificó la coincidencia de sus SHA con el árbol; sus imports estáticos visibles coinciden con la política propuesta (nueve aristas distintas). La ejecución AST sobre el árbol completo, las 158 regresiones anteriores y el navegador no se han repetido aquí: la descarga/clonación del repositorio no está disponible en este entorno y faltan las versiones fijadas. No se afirma 183/183. Sin CI, merge, cambios en main o publicación. El siguiente paso es ejecutar este procedimiento en un entorno autorizado con checkout completo.
