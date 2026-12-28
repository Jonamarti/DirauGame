# Estado de G0 y G1 tras la consolidación

Base revisada [e0a5ec8](https://github.com/Jonamarti/DirauGame/commit/e0a5ec8a1cf3ae594d313d8abfea8a3b7dc6f622). [Resultados de #212](https://github.com/Jonamarti/DirauGame/issues/31#issuecomment-8132917261) y [criterios de aceptación](https://github.com/Jonamarti/DirauGame/issues/56). Las pruebas de los bancos experimentales no aprueban automáticamente un contrato de producto.

## G0 · Decisiones que condicionan el motor

| Issue | Evidencia y alcance | Siguiente decisión |
|---|---|---|
| #29 | TypeScript estricto y ESM como base provisional del motor. El banco HTML/SVG emplea el contrato compilado y lab-contract-001 con semilla 1. Pasaron 13 pruebas de métricas y el recorrido de navegador con 35 toques en e0a5ec8. | Pendientes 29c y 29d en Android físico. Tras medir, registrar la elección de cliente y los límites en el ADR. |
| #30 | Doce fuentes TS y nueve relaciones en el grafo permitido. Los perfiles puro y DOM compilan por separado. Se amplía la detección de módulos omitidos a carpetas nuevas g0-* y g1-*. | Revisar la frontera de la API antes de integrar #33. Los adaptadores JS siguen fuera del grafo estático. |
| #31 | [Control rápido](fast-checks.md), [verificador completo](../../prototype/g1-validation/README.md) y workflow manual con SHA fijado. | Registrar en #31 el resultado del candidato exacto, su duración y las omisiones. Revisar por separado los avisos de Node 20 de las acciones. |
| #32 | [Procedencia, plantillas y prueba negativa](g0-evidence.md). Las aportaciones #66, #67 y #74–#87 están [conciliadas](consolidacion-pr-31.md). | Revisar la [definición de terminado](poc-definition-of-done.md) y ratificar los criterios de G0. |

### Fronteras revisadas en #30

La flecha significa que el módulo de la izquierda puede importar al de la derecha. La entrada compartida experimental es g1-contract/contract.ts. La interfaz consume el adaptador de LAB. El núcleo permanece ajeno al navegador y al almacenamiento.

```text
g1-contract-lab → g1-contract → g1-clock, g1-state, g1-rng
g1-storage (DOM) → g1-contract
g1-trace → g1-lab → g0-headless/kernel
g1-save → g0-headless/kernel
g0-headless/scenario → g0-headless/kernel
g1-commands (aislado)
```

### Medición que falta en #29

Seguir el [protocolo del banco físico](../../prototype/g0-mobile/README.md). Conservar el JSON original, SHA, modelo, SO, navegador y condiciones. Comparar por separado la transferencia inicial gzip en frío (≤250 KiB), el peor p95 de los tres ticks (≤16 ms, 40 muestras por tick) y el p95 táctil desde que se suelta hasta el segundo cuadro (≤100 ms, 30 muestras tras cinco de calentamiento). Si faltan datos o se interrumpe el ensayo, registrar pendiente. Repetir con la carga de producto en #64.

## G1 · Evidencia reutilizable tras G0

| Issue | Ya ejercitado en bancos | Trabajo pendiente de producto |
|---|---|---|
| #33 | Identidades, población y validación de referencias | Acordar estado canónico y API común. |
| #34 | Semanas civiles, cierre mensual, pausa y equivalencia manual, por lotes y a 1× y 4× en LAB | Conectar el reloj al cliente de producto tras G0. |
| #35 | Órdenes, rechazo, deduplicación y causas | Acordar autoridad y orden de fases de producto. |
| #36 | Semilla, consumo y repetición determinista | Ratificar algoritmo y política de consumo por dominio. |
| #37 | Reconstrucción de cola, recibos y RNG, abortos y corrupción en IndexedDB | Conectar la partida, fijar migración o rechazo y extender a promesas en G5. |
| #38 | Escenario reproducible, fallo localizado y condición no ejercitada | Conectar el ejecutor al estado de producto y añadir escenarios por puerta. |
| #39 | Inspector, selección, pasos, checkpoint, reinicio y guardado de referencia a 320/390 px | Verificar aislamiento y reanudación con una partida real de Juego. |
| #40 | Aportes causales, trazas y exportación | Añadir unidades, redondeos y límites al incorporar cada dominio. |

## Después de G1

G2 (#41–#44) empieza con tesorería, impuestos, liquidación y deuda en LAB-001 y LAB-007. Conservar Gabinete como referencia experimental. En G3 (#45–#49) se conecta la actividad diferida con población y bienestar. En #63 contrastar la interfaz con el ejecutor usando la misma semilla y órdenes. Las pruebas de paridad y reanudación móvil pertenecen a G7.
