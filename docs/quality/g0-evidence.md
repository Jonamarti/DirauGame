# Revisión G0 de #89 y bancos asociados

## #32a · Procedencia

Base main c82a599d902040d22322c19969051478400d737a. Candidato #89 en 834323f1364e36bb483ea9dcb8569c028fa16c30. En la comparación de Git, 76 archivos cambian, sin diferencias de workflows frente a main. Los 70 archivos de prototipo del delta 1a6d3d4..9adc2ac coinciden byte a byte con #89.

Para repetir, listar los archivos añadidos o modificados por cada aporte con `git diff --name-only --diff-filter=AM SHA^ SHA`. Comparar su objeto `git rev-parse SHA:ruta` con `git rev-parse 834323f:ruta`. Para el corte completo usar `git diff --exit-code 9adc2ac 834323f -- prototype`. No aplicar borrados de ramas históricas.

| PR en orden | SHA abreviados en el mismo orden | Resultado |
| --- | --- | --- |
| #66, #67 | 59407e10, b600e94d | ADR y contrato LAB idénticos |
| #74–#79 | f2cd7847, 354bc7f3, c5d65f8c, 02183035, 27b4f448, 107d77cb | 27 aportaciones de archivo idénticas |
| #80–#82 | 18f5e7dd, 0515928a, d702ac53 | g1-lab/lab.ts de #80 evoluciona con el inspector y trazas. Se conserva la última versión |
| #83–#87 | 1b57ab82, 06bbf672, 06df7543, dbaa3906, 9adc2ac4 | En g1-integration cambian tsconfig.json desde #83–84 y verify.mjs desde #83–86. Ambos coinciden con #87 |

Ninguna ruta ausente. Revisar #89 como unidad. #90 añade un banco separado. No se requiere fusionar las fuentes una a una.

## #32b · Aplicación de las plantillas de issue y PR

G0, E00, #29–#32. Contrato experimental de g0-headless/kernel.ts en #89. La fixture scenario.ts usa semilla 42, comandos con ID y unidades enteras de 1 a 10. En apply, cada aceptación incrementa el tick y suma unidades más el resto de dividir el siguiente valor RNG entre cinco, sin redondeo ni retardo. Rechazo y duplicado conservan el estado y RNG. Sin persistencia ni migración en esta fixture. No representa una semana del producto.

| Criterio | Esperado | Observado en g0-parity | Estado |
| --- | --- | --- | --- |
| Positivo | one con 2 y two con 4 | Deltas 5 y 7, tick 2, total 12 | pasó |
| Negativo | bad con 0 conserva el estado | Rechazo sin avanzar RNG ni tick | pasó |
| Límite e invariantes | 11 fuera de rango y repetición de one sin efecto | Estado idéntico en rechazo y duplicado | pasó |
| Integración y replay | Dos trazas iguales y misma vista en Chromium | Sin divergencia | pasó |
| Regresión | 4 pruebas de paridad | 4/4 | pasó |

Control manual de la plantilla. Al retirar la fila Negativo de una copia queda sin evidencia el criterio obligatorio de rechazo con 0 y no se puede marcar la casilla de casos positivos, negativos y límite. Restaurarla permite revisar el resultado. No hay un validador automático de Markdown.

## #32c · Decisiones y evidencia local

Linux, Node 24.24.0, TypeScript 5.9.3 del lock, playwright-core 1.62.1 y Chromium 156.0.8078.79. En cada árbol ejecutar `npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund` y definir PLAYWRIGHT_MODULE y CHROMIUM_EXECUTABLE con rutas absolutas. Se usó el entorno de nube solicitado en la sesión. AGENTS.md excluye Codex del flujo ordinario. La validación no implica permiso para fusionar, desplegar o cerrar.

| Issue | Revisión | Resultado | Siguiente decisión |
| --- | --- | --- | --- |
| #29 | #89 y #90 en a9278f7ec311f37d814cef736855672009dacea4 | En #90, node --test sobre prototype/g0-mobile/check.mjs dio 13/13 y browser.mjs dio 1/1. Nueve recursos, 390 px, 5 + 30 toques emulados y 40 muestras por tick | Mantener TS estricto y ESM provisionales. HTML/SVG pendiente de medir en Android físico. Registrar JSON, condiciones y límites de 250 KiB, 16 ms y 100 ms según el README móvil |
| #30 | #89 y derivada 04d4460 | 12 fuentes, dos perfiles, grafo permitido, ciclo e import de tipos prohibido detectados por los tests. Acceso a document rechazado en el núcleo | Aprobar la frontera del ADR. El contrato común experimental consume reloj, estado y RNG. LAB y almacenamiento consumen el contrato. La API de producto se propone en la capa de aplicación para UI y LAB |
| #31 | 04d446044964c2006755c75aadbd14399323904a sobre #89 | check:fast y test:quality pasaron. Cuatro defectos detectados. Validación completa local verde | Revisar alcance de lint y formato. Validar en Actions la revisión elegida para integrar |
| #32 | #89 | Procedencia completa y aplicación manual de plantillas arriba | Revisión del candidato único y aceptación de las convenciones |

En 04d4460, `node prototype/g1-validation/verify.mjs` devolvió DIRAU_VALIDATION con candidate-checks-passed y gateApproved=false. Verificador 10/10, arquitectura correcta, regresión 158/158, compilación web correcta, paridad 4/4, inspector original 4/4, inspector de contrato 3/3 e IndexedDB 4/4. Total 183/183, cero fallos, cancelaciones, omisiones o TODO. El primer intento parcial dentro del sandbox no produjo resumen TAP. La validación con subprocesos habilitados sí produjo el informe. Los controles nuevos y el banco de #90 se contabilizan aparte.

El [run histórico](https://github.com/Jonamarti/DirauGame/actions/runs/51090502359) cubre #87. Quedan fuera de G0 el núcleo de producto y la ejecución de LAB-009 y LAB-010 de G1.
