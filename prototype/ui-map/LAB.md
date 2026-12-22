# Juego y Laboratorio: prototipo

El visor abre el resumen nacional. Grupos de presión permite seleccionar una actividad y saltar a sus provincias. Mundo enlaza con Estado, donde se eligen la provincia y la capa de apoyos. Laboratorio compara todas las versiones del paquete. Los datos son sintéticos y se descartan al recargar.

## Una compilación, varias reglas

La fuente index.html abre la principal sin experimentos. El empaquetador de Pages inserta el [catálogo revisado](experiments/README.md) como datos en el mismo HTML. No se descargan módulos ni se duplican motores. Desde la raíz, con Node 24.24.0, después de configurar PLAYWRIGHT_MODULE y CHROMIUM_EXECUTABLE según ci/README.md, ejecutar:

```sh
node --test ci/preview.test.mjs prototype/ui-map/check.mjs
```

El segundo archivo construye un paquete temporal como parte de las pruebas, recorre todas las versiones y vuelve a empaquetar sin variantes. El CI de la PR ejecuta las dos suites en jobs separados. La publicación del paquete real corresponde al flujo autorizado de main. No desplegar desde la PR.

En el paquete, /preview/ arranca en Principal. Para abrir una versión de prueba se puede añadir ?version=centro o ?version=puerto. El selector mantiene en memoria los ajustes de transporte de cada versión por separado. La provincia y la capa seleccionadas se comparten para facilitar la inspección. El enlace selecciona la versión inicial y no guarda los ajustes.

En Laboratorio, pulsar «Ejecutar todas las versiones». Cada comparación parte del mismo guion de cuatro semanas, sin aleatoriedad, aunque se hayan hecho cambios manuales. Probar una versión abre su ruta editable. El dato de hierro del resumen refleja los controles de la semana manual, no el acumulado de laboratorio. No se simulan existencias ni se aplican consecuencias políticas.

| Ensayo | Semana 1 | Semana 2 | Semana 3 | Semana 4 | Total |
| --- | --- | --- | --- | --- | --- |
| Principal | 10 | 60 | 80 | 100 | 250 t |
| Centro reforzado | 10 | 80 | 80 | 100 | 270 t |
| Puerto ampliado | 10 | 60 | 100 | 100 | 270 t |

Las condiciones de salida exigen explicar el primer cambio y las semanas sin efecto, conciliar pedido y entrega en las 44 combinaciones de cada versión, repetir sin contaminación y retirar el JSON sin cambiar la principal. Mantener el caso de regresión cuando una variante se retire. Un empate en toneladas no decide qué inversión conviene sin conocer plazos y costes.

## Orden de integración

| Paso | Condición antes de avanzar |
| --- | --- |
| Visor actual · #62 | Reconciliar las vistas de 78.600 personas por zona, provincia y actividad. No confundir residentes con afiliados. La suma de los grupos solo vale para esta muestra disjunta. |
| G0 · #29–#32 | Resolver ADR y presupuesto en Android físico. Los controles del visor miden otra cosa. |
| G1 · #33–#40 | Conectar comandos, consultas y LAB al mismo núcleo. Exigir replay y continuidad al guardar y cargar. |
| G2 · #41–#44 | Comparar dos decisiones de gasto de educación con la misma semilla. Conciliar caja y deuda antes de añadir efectos sociales. |
| G3 · #45–#49 | Seguir cobertura, bienestar y apoyo por cohortes, evitando doble recuento en grupos solapados. Añadir un caso donde más gasto no mejore un servicio saturado. |
| G4–G7 | Conectar permisos, elecciones y alternancia cuando los casos anteriores pasen. Repetir el guion en Juego y LAB antes de aceptar el visor de producto. |

## Experimento de ejemplo

- Propietario y seguimiento: #39 (inspector) y #62 (navegación).
- Control y variante reciben el mismo estado inicial (100 puntos), la misma semilla (42) y las mismas decisiones de un escenario fijo de cinco turnos.
- Se compara una sola regla de ejemplo: +8 puntos por la decisión ficticia de invertir en el turno 3. Puntos enteros sin unidades de economía real. No constituye una especificación de #41–#45.
- Éxito del prototipo: control contra control sin divergencias; variante diverge primero en turno 3 (120 vs. 128); repeticiones idénticas. Cambiar variante borra el resultado anterior.
- Retirada: eliminar el fixture y su opción al conectar el runner de #38; preservar la evidencia de este prototipo y reemplazar su prueba de regresión por la del escenario real. Una variante real necesita issue, criterio de éxito y retirada antes de entrar al catálogo público.

## Contratos de integración pendientes

El Laboratorio futuro consume el motor headless, clona las entradas y registra escenario, semilla, revisión de reglas y primer turno divergente (#36, #38, #40). El catálogo de variantes será explícito; no se carga código arbitrario ni se incorpora lógica del motor a la UI. Fijar aislamiento de partidas con #37 antes de persistir experimentos. Ningún resultado, verde o rojo, promociona automáticamente una variante a Juego.

Pruebas: `node --test prototype/ui-map/check.mjs` con Playwright y Chromium disponibles. Cubre mapa sin cambios funcionales, teclado, táctil emulado, 320/390 px, repetibilidad y no acceso al almacenamiento. No acredita motor, dispositivo móvil real, publicación ni ninguna puerta de calidad.

## Actualización · campaña integrada

El HTML fuente sigue siendo la maqueta de cinco pestañas. El paquete de Pages abre Gobierno y añade el [módulo de campaña](../cabinet/README.md). Al cerrar un mes se recalculan los apoyos, la cobertura y las fichas del Atlas. El selector de variantes se muestra al salir de Gobierno y solo controla el ensayo semanal de Ría. Las compras y los sectores de la campaña tienen su propio libro mensual. Los archivos de partida son exportaciones explícitas y no usan almacenamiento persistente del navegador.
