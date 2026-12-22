# Banco de rendimiento móvil G0 (#29)

Este banco **no es el juego** ni una medición acreditada en Android. Se apila sobre el candidato consolidado #89. Importa el mismo contrato compartido y la fixture lab-contract-001 (seed 1, una nación, cinco provincias, tres ticks); no reimplementa reglas. El SVG ilustrativo y los indicadores se actualizan desde el estado publicado por el motor. No toca Juego, Pages, persistencia, workflows ni el verificador de 183 pruebas.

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

13/13 pruebas nuevas ejecutadas en Node 22.16.0 local, sobre estados sintéticos para aislar la lógica de medición y un servidor HTTP real que sirve recursos sintéticos. Casos positivos, valores límite, percentiles, resultados de fixture erróneos, cronómetro inválido, recursos cacheados/faltantes/externos, informes incompletos, gzip, rutas y métodos restringidos. Sintaxis de UI, servidor y harness comprobada. No se han ejecutado esas pruebas con Node 24.24.0 todavía; no se ha compilado ni medido aquí el contrato real completo ni abierto esta nueva UI en Chromium/Android. No se suma esta suite a las 183 pruebas anteriormente ejecutadas.

Prueba de integración preparada, pendiente de ejecutar desde checkout limpio con toolchain fijada y navegador autorizado:

```sh
PLAYWRIGHT_MODULE=/ruta/absoluta/a/playwright-core/index.mjs CHROMIUM_EXECUTABLE=/ruta/absoluta/a/chromium node --test prototype/g0-mobile/browser.mjs
```

La prueba recorre el flujo de 35 toques emulados, usa el contrato compilado real, comprueba los nueve recursos, resultados y ancho 390 px, y exige que el informe siga sin acreditar dispositivo físico. Ni esa prueba ni las 183 anteriores sustituyen las mediciones de Android. No se modifica la rama principal, no se activa CI ni se publica este banco.
