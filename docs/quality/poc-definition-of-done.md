# Convenciones y definición de terminado del POC (#32)

Propuesta para revisión, aplica a #29–#64 y [#56](https://github.com/Jonamarti/DirauGame/issues/56). Las plantillas de issue/PR trasladan los criterios de #32 al flujo de trabajo. No modifican reglas de producto ni acreditan una puerta por sí mismas.

## Identidad, valores y tiempo

- IDs persistentes, opacos para el consumidor, no derivados del nombre visible ni del índice de una lista; separar identidad de nación, Estado, gobierno, régimen, población, territorio y provincia. No reutilizar IDs de entidades retiradas. Cada formato declara versión y valida referencias.
- Dinero: unidad menor entera segura, moneda y escala declaradas por contrato (o decimal exacto documentado si se requiere); nunca float binario para un importe. No asumir dos decimales para toda moneda. Porcentajes/tasas, unidad y escala explícitas; declarar cuándo se redondea y cómo se distribuye el residuo. Validar desbordamiento antes de publicar; no saturar ni truncar silenciosamente.
- Calendario: fecha civil gregoriana y tick semanal discreto. Cuatro semanas no constituyen un mes. Identificar cierre por periodo civil y ejecutarlo una sola vez. No usar reloj de pared en el núcleo. Pausa y velocidad sólo deben decidir cuántos ticks ejecutar, nunca cambiar sus resultados.
- Orden de fases de referencia: comandos → políticas vigentes → cálculos → liquidación → bienestar/apoyo → promesas/elecciones → invariantes/publicación (#56). Entradas congeladas por fase, feedback explícito diferido. El banco actual sólo ejerce comandos y registro de cierres; no da por implementadas las otras fases.
- Comandos y eventos: ID, actor, tick, secuencia, payload validado; eventos con causa, fase, entidad y contribuciones. Rechazo de una orden no cambia el estado material ni consume RNG; el recibo de rechazo y el avance temporal de la sesión son distintos de ese efecto. Replay exige versión de reglas, seed y cola canónica.
- Guardados: versión explícita y estado necesario para reanudar; migrar mediante transformación documentada y probada o rechazar preservando el guardado previo. Un cambio incompatible requiere decisión y pruebas específicas, no reutilizar la versión antigua.

## Calidad antes de integrar

Una regla pasa sólo si se especifica, se prueba aislada (positivo, negativo, límite e invariantes), se conecta al contrato aprobado, se prueba con dependencias existentes, se valida la regresión y se revisa. La evidencia registra SHA, fixture, seed si aplica, entorno/versiones, comando, resultado esperado/observado, primera divergencia y enlace. Una dependencia ausente es pendiente, no pasada. Documentar explícitamente las excepciones no aplicables y su motivo. No reanclar resultados esperados para ocultar una regresión.

### Comandos y formato propuestos (#31)

Usar el lock ya existente; no instalar nuevos paquetes sin justificar su utilidad. En Bash, desde raíz:

```sh
npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund
# Subconjunto rápido: typecheck y nueve pruebas de la frontera inicial
npm --prefix prototype/g0-headless/toolchain run verify:g0-fixture
# Regresión headless del candidato (168 pruebas; no acredita el navegador)
node prototype/g1-validation/verify.mjs --headless-only
# Validación integral: requiere Playwright y Chromium como indica el README
node prototype/g1-validation/verify.mjs
```

Control de estilo propuesto sin dependencias: UTF-8, LF, nueva línea final, sin espacios finales, indentación de dos espacios para TS/JS/JSON/YAML salvo fixtures que requieran otra convención. Revisar sólo cambios propios, no reformatear los bancos heredados. Comprobar el diff respecto a la base de revisión con `git diff --check BASE HEAD` (sustituir BASE por su SHA). Comprobar sintaxis JS modificada con `node --check ruta.mjs`, typecheck estricto y verificador AST de imports. Estos son controles básicos de estilo, sintaxis y arquitectura, no un linter general ni un formateador automático: queda pendiente acordar si son suficientes o elegir herramientas, configurar su aplicación y demostrarla sobre un checkout real. No se declaran ejecutados por esta documentación.

## Cierre de puertas

Distinguir siempre evidencia de una fixture, candidato de integración y producto. El checklist de una issue o PR no sustituye los criterios de la épica. No consolidar reglas que dependan de puertas no aprobadas. El responsable revisa las excepciones, las decisiones de contrato, la cobertura real de navegador/dispositivo y la evidencia del SHA que se integra. No fusionar por acumulación de tests ni cerrar automáticamente #29–#40.
