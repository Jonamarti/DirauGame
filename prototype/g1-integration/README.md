# Regresion conjunta de prototipos G0/G1

Candidato de revision y pruebas, no motor de producto. [Roadmap #1](https://github.com/Jonamarti/DirauGame/issues/1), [contratos #56](https://github.com/Jonamarti/DirauGame/issues/56), [#31](https://github.com/Jonamarti/DirauGame/issues/31). No acredita ni desbloquea G0/G1. No sustituye las PR individuales ni implica aprobacion del ADR #66 o del contrato LAB #67.

## Procedencia

Base main 1a6d3d449187b725a7022ebb4720cb0ea063d6af. Se componen los blobs exactos de las PR tecnicas, sin modificar sus ramas. La cadena #80 -> #81 -> #82 se incorpora desde su ultimo commit, no se reintroduce una version anterior de lab.ts. Se comprobaron los arboles: 44 archivos modificados o nuevos, sin colisiones ni borrados respecto a main. Cuatro archivos propios en g1-integration (este README, config, runner y tests). No hay cambios en workflows, Pages ni Juego.

| PR | Head incorporado | Pruebas originales |
| --- | --- | ---: |
| #74 | f2cd78478fdc5cf7174b689139cd8ee145fd1163 | 9 |
| #75 | 354bc7f38b0eff271567e85e9311fabdfb50866a | 13 |
| #76 | c5d65f8cf81fe00b74db695e49c75239b04e8c42 | 12 |
| #77 | 02183035425f3e34d2ddf4b6e094dfb725b04d64 | 13 |
| #78 | 27b4f448291ee968c33ae7468173b7b6aac69214 | 14 |
| #79 | 107d77cb2a1962b1fe01056792bd9924771ca533 | 14 |
| #80 | 18f5e7dd6d3fd5d66a9a14ae7f2ab0acbf63e70b (ancestro de #82) | 13 |
| #81 | 0515928a693641333fc12b663c75ecf3b6d68ca2 (ancestro de #82) | 8 |
| #82 | d702ac5341e3a3feb672234757b410b795bdf66f | 15 |

## Reproduccion

Desde la raiz, con el runtime y dependencia fijados en el lock de #73:

```sh
npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund
node prototype/g1-integration/verify.mjs
```

El runner verifica versiones exactas antes de comenzar, hace typecheck de los diez perfiles (incluido el conjunto), comprueba el grafo G0, compila todos los modulos a una carpeta temporal y ejecuta las nueve suites originales y la suite de integracion en una sola invocacion de node --test. Las fixtures y CLI se copian al arbol emitido; se limpia incluso si falla. La opcion explicita --allow-unpinned permite solo comprobaciones locales no acreditativas, registra pinned:false y no altera el lock. No ejecuta pruebas de Chromium, del mapa/Pages ni la suite original del navegador G0; no es una suite de todo el repositorio.

## Resultados de integracion

| Union | Estado observado |
| --- | --- |
| LAB + sesion del inspector + diagnostico | Coinciden estado, eventos, comandos y resultado publicado en cada tick. Exportacion verificable y prefijo rojo reproducible. |
| LAB + guardado | En la fixture con acciones futuras validas, guardar/recuperar en los cuatro puntos conserva estado material, RNG y sufijo de eventos. Tras un rechazo ya ocurrido, se conservan recibos aceptados y su idempotencia. |
| Calendario + LAB | El reloj de prueba avanza por tick LAB, no por contador de acciones aceptadas. Cierre enero en tick 2 aunque ese tick no tenga comandos. Es un oraculo de integracion, no un reloj incorporado al runner. |
| Guardado + acciones futuras rechazables | Incompatible: #79 rechaza una cola con unidades 0, mientras #80 permite programar esa accion para observar su rechazo. La prueba exige un rechazo explicito, no elimina el comando. |

## Bloqueos de contrato que no se deben ocultar

1. #75 calendario usa tick semanal; el kernel de #72 usa contador de acciones aceptadas. El guardado #79 solo guarda este ultimo y una cola secuencial, sin ticks LAB ni fecha. No permite reanudar el calendario, aserciones o comandos rechazables completos. Hace falta WorldState y SaveEnvelope compartidos.
2. #76 identidades separadas, poblacion y territorio carecen de estado temporal, RNG y comandos. #77 usa actor, tick fijo, secuencia y payload delta/expectedScore sobre un estado distinto del kernel de #72 (id/units). No existe canal de mutacion de producto comun; integrar autoridad real y entidades una vez aprobado G0.
3. #78 propone Mulberry32 y contador real de palabras (con rechazo de muestras); el kernel #72 usa LCG y #77 simula consumo. No son estados RNG intercambiables ni debe copiarse un contador ficticio como estado real. Decidir algoritmo, version y orden de consumo en #36 antes del guardado definitivo.
4. #80/#81/#82 usan el kernel ficticio y solo conocen puntuacion y deltas de muestra; no son las reglas del motor. El inspector no ha sido validado en navegador y la persistencia #79 usa un doble, no IndexedDB. No hay economia, elecciones, fases reales o LAB-001 a LAB-010 acreditados.

Orden para consolidar: cerrar #29-#32 con revision de ADR y toolchain exacta, fijar los contratos de #33-#37 y conectar un unico orquestador; migrar runner, inspector, trazas y persistencia a esos contratos sin duplicar reglas. Solo despues validar G1 y avanzar G2. Este corte no hace ese cambio de producto.

## Evidencia local

Node 22.16.0 / TypeScript 5.8.3 disponibles. Los 44 blobs de las ramas y los archivos G0 utilizados coinciden con sus hashes publicados. Comando con --allow-unpinned: typecheck y grafo G0 correctos; **117/117** pruebas (111 originales + 6 de integracion), 0 fallos/omitidas. El modo estricto sin opcion termina con error por mismatch de versiones, como debe. No se repitio el intento de npm/Chromium bloqueado previamente; pendiente entorno con versiones exactas y navegador autorizado. Control negativo en copia emitida: invertir el orden de eventos en resume de #79 hace fallar la prueba conjunta de checkpoint (5/6); restauracion 6/6. No se lanzo CI ni se fusionaron PR.
