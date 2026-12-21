# Juego y Laboratorio: prototipo

Este HTML autocontenido entra en la misma compilación que el mapa #62. No cambia el workflow ni añade un segundo despliegue. «Juego» es la vista predeterminada del mapa ficticio, no una versión estable jugable. «Laboratorio» no usa almacenamiento ni toca la selección del mapa. El estado se descarta al recargar.

## Experimento de ejemplo

- Propietario y seguimiento: #39 (inspector) y #62 (navegación).
- Control y variante reciben el mismo estado inicial (100 puntos), la misma semilla (42) y las mismas decisiones de un escenario fijo de cinco turnos.
- Se compara una sola regla de ejemplo: +8 puntos por la decisión ficticia de invertir en el turno 3. Puntos enteros sin unidades de economía real. No constituye una especificación de #41–#45.
- Éxito del prototipo: control contra control sin divergencias; variante diverge primero en turno 3 (120 vs. 128); repeticiones idénticas. Cambiar variante borra el resultado anterior.
- Retirada: eliminar el fixture y su opción al conectar el runner de #38; preservar la evidencia de este prototipo y reemplazar su prueba de regresión por la del escenario real. Una variante real necesita issue, criterio de éxito y retirada antes de entrar al catálogo público.

## Contratos de integración pendientes

El Laboratorio futuro consume el motor headless, clona las entradas y registra escenario, semilla, revisión de reglas y primer turno divergente (#36, #38, #40). El catálogo de variantes será explícito; no se carga código arbitrario ni se incorpora lógica del motor a la UI. Fijar aislamiento de partidas con #37 antes de persistir experimentos. Ningún resultado, verde o rojo, promociona automáticamente una variante a Juego.

Pruebas: `node --test prototype/ui-map/check.mjs` con Playwright y Chromium disponibles. Cubre mapa sin cambios funcionales, teclado, táctil emulado, 320/390 px, repetibilidad y no acceso al almacenamiento. No acredita motor, dispositivo móvil real, publicación ni ninguna puerta de calidad.
