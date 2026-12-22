# Verificacion local de la fixture G0 (#30, #31)

Desde la raiz, con Node 24.24.0 y el lock de TypeScript 5.9.3:

    npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund
    npm --prefix prototype/g0-headless/toolchain run verify:g0-fixture

Los tres pasos son independientes: typecheck, grafo de imports y pruebas del verificador. El resolver usa las opciones del tsconfig real. Solo se permite scenario.ts -> kernel.ts; cambios en el conjunto de fuentes requieren revisar el control. Imports de tipo, reexports, imports dinamicos literales, ciclos, referencias triple barra y require se comprueban o rechazan explicitamente. La clasificacion de aristas de ejecucion es conservadora para imports mixtos; no es una auditoria de seguridad ni detecta toda API ambiental o I/O oculto. No define las capas del futuro motor.

Evidencia de este corte: blobs originales de kernel, scenario y tsconfig en 1a6d3d44; comprobaciones locales con Node 22.16.0 y TypeScript 5.8.3 disponibles, no con las versiones fijadas (sin acceso a red). Grafo real limpio, 9/9 pruebas del verificador y typecheck local. Repetir con el lock antes de aprobar. No modifica CI ni Pages, no ejecuta Chromium, no valida G0 ni acredita rendimiento movil.
