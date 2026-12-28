# Banco de rendimiento móvil G0 (#29)

Este banco **no es el juego** ni una medición acreditada en Android. Se apila sobre el candidato consolidado #89. Importa el mismo contrato compartido y la fixture lab-contract-001 (seed 1, una nación, cinco provincias, tres ticks); no reimplementa reglas. El SVG ilustrativo y los indicadores se actualizan desde el estado publicado por el motor. No toca Juego, Pages, persistencia ni workflows.

## Ejecución reproducible

En un checkout limpio de esta rama, con Node 24.24.0, desde la raíz:

```sh
npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund
node --test prototype/g0-mobile/check.mjs
node prototype/g0-mobile/serve.mjs --lan
```

El servidor verifica el SHA y los archivos rastreados, exige las versiones fijadas (TypeScript 5.9.3), compila el contrato en una carpeta temporal, prepara un conjunto cerrado de nueve recursos comprimidos gzip y elimina la carpeta temporal. Sin --lan sólo escucha en localhost. Con --lan usar exclusivamente una red local de confianza y un anfitrión autorizado, sin abrir puertos a Internet. El servidor no admite escrituras o uploads ni sirve el árbol Git. Detenerlo con Ctrl+C. La página aún no está publicada.

Para obtener evidencia física, abrir en Chrome de un Android de gama media, en una pestaña privada nueva, la URL IPv4 impresa por el servidor que sea alcanzable en esa misma red. No usar emulación, recarga de la página, proxy que modifique gzip ni herramientas que cambien las condiciones de rendimiento. Mantener la página visible, completar los datos del dispositivo y condiciones (modo de energía, batería, carga, temperatura); realizar cinco toques de calentamiento y treinta medidos en Avanzar una semana. Generar el informe JSON al terminar y conservarlo junto al SHA para revisar los resultados. No se envía automáticamente ningún dato.

## Método y presupuesto

| Métrica | Método | Límite provisional |
| --- | --- | --- |
| Transferencia inicial | Navegación + ocho recursos de la página; suma de transferSize y registro de encodedBodySize/decodedBodySize. Verifica los tamaños gzip del manifiesto, recursos esperados, sin caché ni interceptación observada. | 250 KiB |
| Cálculo de tick | 8 ejecuciones de calentamiento y 40 ejecuciones de los tres ticks (120 muestras medidas); máximo de los tres p95 individuales, sólo step(). | 16 ms |
| Activación táctil a presentación aproximada | 5 toques de calentamiento y 30 toques físicos sobre el primer tick, que procesa cuatro órdenes. Desde pointerup hasta el segundo requestAnimationFrame tras actualizar los indicadores; registra también el intervalo desde pointerdown. | 100 ms |

Percentil por rango más próximo (ceil(p*n)); conserva muestras originales y máximos, no elimina valores atípicos. Cada iteración del cálculo verifica estado, calendario, población, RNG, resultados de órdenes y cierre. Verificación y reinicio fuera del intervalo medido. Los toques cancelados se cuentan aparte, no son muestras de activación. Ocultar la página durante los toques invalida esa ejecución. Una precisión observada del reloj >1 ms o sin incrementos positivos deja incompleta la evidencia temporal.

transferSize es la estimación del navegador de transferencia HTTP, incluidas cabeceras, no captura de red física. La página requiere gzip sin caché y verifica tamaños observados; no simula ancho de banda. El segundo RAF es un proxy conservador de oportunidad de presentación, no una medición óptica ni garantía de pintura de píxeles. La comparación de 100 ms usa activación al soltar, y se registra además el gesto completo para revisión de la interpretación del ADR. La declaración de dispositivo físico y pestaña privada es manual, no una prueba contra emulación; un informe completo puede incumplir el presupuesto. Ningún resultado aprueba automáticamente G0. El banco no tiene aún carga de economía, UI de producto ni escenarios prolongados; repetir con carga representativa en G7.

## Pruebas y estado

En e0a5ec8 con Node 24.24.0, TypeScript 5.9.3 y Chromium 156 se ejecutaron 13 pruebas de medición y una de navegador. La prueba usa el motor compilado, nueve recursos gzip, ancho de 390 px, cinco toques de calentamiento y treinta medidos. Comprueba que el resultado emulado permanezca incompleto y G0 sin aprobar. La medición física sigue pendiente en #29.

Desde la raíz con un árbol Git limpio, tras instalar el toolchain y configurar PLAYWRIGHT_MODULE y CHROMIUM_EXECUTABLE según [el verificador](../g1-validation/README.md), ejecutar:

```sh
node --test prototype/g0-mobile/check.mjs prototype/g0-mobile/browser.mjs
```

La validación completa de #31 incluye ambas suites. El modo parcial sin navegador las omite.
