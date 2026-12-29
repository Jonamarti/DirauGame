# #229 · Artesanos y porteadores en Mundo continuo

Base `ffd1f9ac8bad6d381e4a5ac9aff9296c2341e8ce` de main, rama `issue-229-oficios`. Vista experimental de #115. La [guía del ciclo](CICLO.md) y el [contrato](README.md#taller-y-transporte) delimitan la aportación a #119 y #120. Las puertas siguen abiertas.

## Matriz de aceptación

Cada identificador sigue el orden de los criterios de la solicitud. C significa completado en el prototipo. Las agrupaciones comparten evidencia.

| Criterio | Estado | Evidencia |
|---|---|---|
| A1 asignar y retirar artesanos | C | jobs, economic-cycle, browser |
| A2 transformar, A3 requisitos | C | craft, economic-cycle |
| A4 exclusión laboral, A5 exclusión de material | C | jobs, craft, economic-cycle |
| A6 entrega diferida, A7 movimientos | C | craft, economic-cycle |
| A8 liberación, A9 cancelación reversible | C | craft, browser |
| A10 recarga durante el lote | C | economic-cycle, browser |
| P1 asignación, P2 capacidad, P3 límite | C | logistics, economic-cycle |
| P4 salida y tránsito, P5 espera hasta la llegada | C | ledger, logistics, economic-cycle |
| P6 ausencia, P7 agenda, P8 retorno | C | logistics, economic-cycle, browser |
| P9 cancelar recurrencia | C | logistics, ledger, browser |
| P10 reducción de capacidad | C | logistics, economic-cycle |
| P11 recuperación de camino, carga y plazos | C | logistics, economic-cycle, visibility |
| P12 balance de personas y mercancías | C | economic-cycle |
| C1 conciliación, C2 exclusión, C3 menores | C | census, jobs, logistics, demography |
| C4 reservas existentes, C5 movilización | C | census, labor-campaign, missions, economic-cycle |
| C6 reajuste, C7 rechazo inmutable, C8 reservas no liberadas | C | labor, labor-campaign, jobs, craft |
| I1 acciones, I2 cifras, I3 motivos | C | economy-ui, browser, craft, logistics |
| I4 actualización, I5 foco y selección | C | browser, avance horario en formulario manual |
| I6 integración en Economía, I7 cuatro anchos | C | browser, Chromium a 320, 360, 390 y 1280 px |

Los nombres de las pruebas remiten a `*.test.mjs` y `browser.mjs`. El escenario de motor recorre las dos fundaciones y todas las órdenes. El de navegador carga una campaña generada con los comandos reales hasta construir el cobertizo y ejercita la interfaz desde ahí. La navegación previa tiene pruebas independientes. No se realizó una sesión manual completa ni se dispuso de Android físico. La validación física G0 sigue pendiente.

## Reproducción desde la raíz · #31

Linux, Node 24.22.3, Chromium 156.0.8078.79. El sandbox denegó inicialmente la escucha en 127.0.0.1. Se permitió el servidor local de pruebas. Los casos nuevos empezaron con módulos o exportaciones ausentes. Se mantuvo la comparación completa del envío de ledger añadiendo su dotación esperada.

```sh
node --test --test-isolation=none prototype/origins/continuo/*.test.mjs
node prototype/origins/continuo/campaign-stress.mjs
node prototype/origins/continuo/raid-balance.mjs
node ci/preview.test.mjs
PLAYWRIGHT_MODULE=/workspace/dirau-tools/node_modules/playwright-core/index.mjs CHROMIUM_EXECUTABLE=/usr/bin/chromium node prototype/origins/continuo/browser.mjs
```

La ruta de Playwright corresponde al entorno de la sesión. En instalaciones con Playwright y su Chromium basta ejecutar el último comando sin esas variables. La prueba de incursiones conserva las seis variantes, con 74, 91 y 107 victorias de 108 para base, herramientas y trabajo del cobre respectivamente, con y sin asalto. No se modificaron umbrales. Esta evidencia se limita a la vista experimental. Quedan fuera la certificación de la toolchain de #31 y la validación completa de producto.

## Decisiones y límites

- Una sola agenda v4 reconstruida desde plazos absolutos. El censo deriva reservas del encargo, de las expediciones de carga y de los retornos. No se mantiene otro contador laboral persistido.
- El libro de continuo conserva entradas por localidad y bien como en los balances de Cabinet. La reserva de madera se descuenta por anticipado. La prueba comprueba cada hora el saldo inicial más los movimientos y la suma de presentes, ausentes e incapacitados. No se detectó una primera hora divergente.
- El regreso usa el camino inverso y la duración de ida. La duración simétrica es provisional aunque la pendiente sea direccional. El transporte anterior a esta integración no reservaba adultos. Solo las cargas heredadas pueden llegar sin reservarlos. La rama de laboratorio sin reloj civil mantiene su liquidación diaria existente.
- El producto mínimo sirve para comprobar transformación y suministro. Quedan pendientes el uso industrial de tablones, los vehículos y las cadenas completas. La recuperación de fundaciones antiguas pertenece a la PR #228. Los cambios aquí preservan tablones al modificar el inventario de misiones.
- Próximo bloque de #229 pendiente de otra sesión. Calcular horas efectivas, productividad, herramientas, alimentación, terreno, estaciones, experiencia y fracciones. Después, aprendizaje y especialización.
