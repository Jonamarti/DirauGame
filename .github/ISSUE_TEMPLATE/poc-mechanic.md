---
name: Mecánica o contrato del POC
about: Definir una entrega verificable de DIRAU
title: "[POC] "
---

## Contrato y alcance
- Puerta, épica, dependencias y versión:
- Objetivo observable y fuera de alcance:
- Entidades e IDs estables, entradas/salidas, unidades y tipos:
- Regla, fórmula, fase, retardo, redondeo y límites (o no aplica con motivo):
- Invariantes y estado que debe conservarse ante rechazo o duplicado:
- Compatibilidad/migración de guardados:

## Ejemplo y pruebas
- [ ] Fixture mínima con resultado numérico o observable explícito.
- [ ] Caso positivo, negativo y límite.
- [ ] Invariantes; rechazo sin mutación ni consumo RNG cuando corresponda.
- [ ] Integración con dependencias disponibles y regresión.
- [ ] Replay, primer tick divergente y guardado/carga si procede.

## Evidencia
| Criterio obligatorio | SHA / fixture / seed / comando | Esperado | Observado / enlace | Estado |
| --- | --- | --- | --- | --- |
| | | | | pendiente |

Estados: pasó / falló / pendiente / no aplica (justificar). Una prueba omitida no pasa. Las puertas anteriores y contratos deben estar aprobados para integrar reglas dependientes. No iniciar CI ni publicar fuera de autorización.
