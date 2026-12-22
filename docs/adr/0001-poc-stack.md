# ADR-0001 · Stack y límites del POC de DIRAU

**Estado: TypeScript autorizado como base provisional del motor (21/12/2026). Interfaz y arquitectura definitiva aún por decidir.** [#29](https://github.com/Jonamarti/DirauGame/issues/29) · [Roadmap #1](https://github.com/Jonamarti/DirauGame/issues/1) · [Contratos #56](https://github.com/Jonamarti/DirauGame/issues/56). No acredita G0 ni decide un formato de guardado de producción.

## Base provisional del motor y opciones de cliente

- TypeScript estricto y módulos ESM. Núcleo de simulación puro, consumible en Node y navegador, sin framework, recursos gráficos, almacenamiento, temporizadores ni reloj real. Para G0, un solo paquete. Versiones del runtime, dependencias, scripts y lock se fijan en [#31](https://github.com/Jonamarti/DirauGame/issues/31).
- Candidato de cliente, no aprobado: Vite, HTML semántico y mapa SVG fijo de cinco provincias. React puede sustituir la interfaz ligera si la coordinación entre paneles lo justifica. Se compararán las opciones sin mover reglas de simulación al cliente. Vite no sustituye el typecheck del núcleo.
- Pruebas iniciales headless con `node:test` y un paso separado `tsc --noEmit`. Si se usa ejecución directa de TypeScript, limitar el código de pruebas a sintaxis que el runtime elegido pueda cargar; no se presupone que Node aplique tipos o configuración de compilación. No añadir Vitest sin necesidad demostrada. Playwright Core 1.62.1 ya se usa de forma aislada en el CI gratuito del prototipo para casos de navegador; no se convierte por ello en dependencia del núcleo ni se afirma cobertura en móvil físico.
- Para guardado móvil, candidato IndexedDB mediante un adaptador en [#37](https://github.com/Jonamarti/DirauGame/issues/37), con exportación e importación explícitas del envelope. El núcleo sólo serializa y valida datos. Guardar la nueva versión sólo después de validar; preservar el último guardado sano ante error de cuota, datos corruptos o incompatibilidad. El service worker es otro corte de [#64](https://github.com/Jonamarti/DirauGame/issues/64); una web estática instalada no certifica el modo offline. Sin backend, cuentas ni servicios de pago en el POC.

## Alternativas

| Opción | Por qué no es la elección inicial |
|---|---|
| JavaScript sin TypeScript | Menos tooling, pero los contratos entre comandos, eventos y snapshots dependen sólo de validación y revisión manual. Conservamos validación de entradas aun teniendo tipos. |
| React desde el inicio | Puede ayudar con UI compleja, pero el mapa y el recorrido inicial pueden validarse sin esa dependencia; no condiciona el núcleo. |
| Unity/Godot o app nativa | Tienen sentido si se necesita un runtime gráfico o integración nativa que el mapa SVG y los paneles no exigen. Añaden distribución y hacen menos directa la validación del POC web. |
| Servidor de simulación y base remota | Social/sincronización quedarían más cerca, pero no son parte del POC y perjudican el funcionamiento autónomo. |

## Direcciones permitidas

```text
UI ──→ aplicación / consultas ──→ núcleo y reglas de dominio
                    ↑                    ↑
adaptadores aportan I/O desde fuera    runner LAB consume el mismo núcleo
```

El núcleo no importa UI, LAB, acceso a archivos, navegador ni adaptadores. Dominios de un mismo tick leen entradas congeladas por fase y emiten efectos a través del orquestador; no se importan mutuamente. Estado, comandos validados, eventos y consultas conservan límites separados. Las pruebas de imports y ciclos pertenecen a [#30](https://github.com/Jonamarti/DirauGame/issues/30); no crear módulos vacíos para lo que viene después.

## Evidencia actual y condiciones pendientes de G0

1. [#72](https://github.com/Jonamarti/DirauGame/pull/72) aporta una prueba transversal con Node 24.24.0, TypeScript estricto 5.9.3 y Chromium a 320 px: cuatro pruebas locales, misma salida serializada, rechazo sin mutación/consumo de RNG y duplicado idempotente. Sólo ejercita una fixture ficticia; puede existir antes de G0 porque no instala ni compromete contratos del motor.
2. Pendiente: verificar límites de importación sobre el grafo real (#30) y un typecheck reproducible distinto de la ejecución de pruebas (#31). La página de prueba local de #72 muestra el resultado de la fixture; la vista experimental publicada no incluye ese núcleo ni ejecuta su typecheck. Ninguna de las dos acredita comandos desde la UI de producto ni integración de estado, reloj o persistencia.
3. **Presupuesto provisional, no medido:** sobre fixture de una nación y cinco provincias, cliente inicial de hasta 250 KiB transferidos comprimidos, sin fuentes externas; en un Android de gama media identificado, p95 de tick headless en navegador ≤ 16 ms y p95 visual desde pulsación hasta nuevo indicador ≤ 100 ms. Para medir transferencia, registrar codificación y suma de recursos iniciales con caché fría; para medir tick, excluir render/I/O; para latencia visible, contar desde el gesto hasta el indicador actualizado. Medir datos, duración, dispositivo, navegador y SHA; al menos 30 repeticiones tras calentamiento, con registro de la herramienta y del perfil usados. La emulación y los datos headless se etiquetan por separado; no certifican el dispositivo. Revisar presupuesto con la revisión de G0 y volver a medir con carga representativa en G7.
4. Si el primer corte no cumple, aislar CPU del motor, render SVG o I/O antes de introducir una dependencia nueva. No relajar objetivos sin revisión. No lanzar Actions sin autorización.

Referencias: [Vite, despliegue estático](https://vite.dev/guide/build), [Node.js, ejecución de TypeScript](https://nodejs.org/api/typescript.html), [IndexedDB y transacciones](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB), [cuotas y expulsión de almacenamiento](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria).
