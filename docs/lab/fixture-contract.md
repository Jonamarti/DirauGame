# LAB · Propuesta de contrato de fixtures

Estado: **diseño del laboratorio**, no runner ni esquema público aprobado. [Issue #38](https://github.com/Jonamarti/DirauGame/issues/38) · [Contratos #56](https://github.com/Jonamarti/DirauGame/issues/56). No sustituye CommandEnvelope, WorldState, DomainEvent ni SaveEnvelope de #33–#37.

## Entrada del laboratorio

- Identidad no vacía, versión de formato y versión de reglas a ejecutar. La versión de reglas es un identificador explícito, no la fecha de ejecución.
- Semilla, duración en ticks discretos, snapshot inicial válido y parámetros de escenario versionados. Los valida el adaptador del motor antes de simular; el runner nunca inventa defaults si el fixture está incompleto.
- Lista de comandos del dominio en orden canónico de tick/«secuencia de ese tick». Propuesta de LAB: índice inicial 0 para el snapshot; los comandos válidos se encolan para ticks 1 a N. La cola usa los contratos del motor, no nombres de acciones propios de LAB. IDs duplicados, orden ambiguo y ticks fuera del intervalo son error de fixture; no se reordena ni repara la entrada en silencio. Para probar idempotencia del dominio, una prueba específica debe enviar deliberadamente la repetición al motor; no usar un error de formato como evidencia de ese comportamiento.
- Lista no vacía de aserciones tipadas con ID, tick, consulta y valor esperado explícitos. Observar el estado publicado **después** del tick indicado (tick 0 observa el snapshot). Igualdad exacta para dinero entero, contadores y eventos ordenados. Si otra magnitud necesita tolerancia, declarar unidad y tolerancia en cada aserción. No comparar por orden de claves JSON ni silenciosamente ignorar campos.
- Los límites de tamaño y duración, representación de snapshot y consultas concretas se fijarán con #33–#37. Una fixture no ejecuta scripts ni consulta red o tiempo real.

## Contrato de salida

| Resultado | Significado | Evidencia mínima |
|---|---|---|
| `invalid_fixture` | La entrada no puede evaluarse. | ID si es válido, error, ruta o índice, ninguna mutación de estado. |
| `unsupported_rules` | El adaptador no dispone de la versión solicitada. | Versiones solicitada y disponible; no simular con otra. |
| `assertion_failed` | El motor corrió y una aserción no coincidió. | ID de fixture/aserción, tick, consulta, valor esperado y observado, semilla y versión. |
| `not_exercised` | La condición que se quería demostrar nunca se alcanzó. | Qué faltó y último tick observado. Nunca se informa como aprobado. |
| `passed` | Se ejercitaron las condiciones y pasaron todas las aserciones obligatorias. | Número real de aserciones, versión, semilla y ticks ejecutados. |

Primer fallo: por tick, después por el orden declarado de aserciones dentro de ese tick. Debe ser reproducible aun si se reordena la ejecución de fixtures independientes. Para extraer la fase o explicar cambios de indicadores, consumir la traza de [#40](https://github.com/Jonamarti/DirauGame/issues/40); no deducir la fase a partir de un total final ni crear otro bus de eventos.

## Primer corte y controles

1. Banco de formato: versión no reconocida, cadena de ID vacía, aserciones ausentes, comandos fuera de rango o con secuencia/ID duplicados. Hay evidencia local parcial: cuatro pruebas de metadatos, sin motor y sin CI.
2. Con contratos de G1, conectar un adaptador mínimo con semilla fija, snapshot inicial, acción programada, resultado esperado y un caso red deliberado que señale el tick/aserción correcto. Comparar misma entrada ejecutada dos veces, lote frente a pasos y estado final antes/después de guardar/cargar cuando #37 esté disponible.
3. Incorporar sólo los escenarios cuya mecánica ya esté validada. LAB-001 de contabilidad (1000 + 200 − 150 = 1050), LAB-005 de alternancia y LAB-010 de replay no pasan hasta conectarse a sus reglas reales. Estas comprobaciones no modifican la puerta de ninguna mecánica.
4. El inspector [#39](https://github.com/Jonamarti/DirauGame/issues/39) podrá consumir esta salida sin introducir lógica en la interfaz. Antes de integrar: G0 y dependencias de #38; sin Actions ni despliegue.
