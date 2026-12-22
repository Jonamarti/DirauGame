# Experimento de contrato comun G1 (#33-#37)

Corte de revision apilado sobre [#83](https://github.com/Jonamarti/DirauGame/pull/83), SHA 1b57ab820214daaa7a989c53263870f5bfb9131a. No es el motor de producto: G0 y los contratos definitivos siguen pendientes. Reutiliza directamente los bancos #75 (calendario), #76 (identidades) y #78 (Mulberry32); conserva los bancos previos sin alterar sus baselines. [#56](https://github.com/Jonamarti/DirauGame/issues/56) es la referencia.

## Decisiones propuestas, no contratos aprobados

- Un snapshot material contiene identidades, fecha civil/tick semanal, estado RNG real del banco y puntuacion ficticia. La sesion agrega una cola futura, recibos, eventos y cierres. Un unico tick temporal avanza incluso sin comandos; no se confunde con numero de aceptaciones.
- Un sobre de prueba contiene ID, actor, tick, secuencia y payload (unidades y puntuacion esperada). El formato se valida al admitir; autoridad, rango de unidades 1..10 y precondicion se comprueban al ejecutar. Autoridad se deriva del gobierno activo de la fixture, no de un actor constante. Las ordenes rechazables se conservan hasta su tick y registran el motivo, sin cambiar puntuacion, identidades o RNG. El avance del calendario y el registro de rechazo son metadatos de orquestacion, no efectos de la orden.
- ID admitido se recuerda aunque termine rechazado: repeticion exacta no cambia la sesion, contenido diferente es conflicto. Las nuevas ordenes futuras se ordenan por tick/secuencia; el import de una cola ambigua o desordenada falla. No hay edicion de una orden ya admitida.
- Mulberry32-v1, muestra entera [0,5), delta = unidades + muestra; evento con causa, tick, fase, entidad, antes/despues, ambas contribuciones y contador RNG antes/despues. No hay reglas economicas, transicion politica, limites de dominio ni redondeo monetario; el indicador es ficticio. El cierre civil se registra tras los comandos del tick, sin liquidacion contable.
- Guardado experimental versionado incluye escenario completo, mundo, cola, recibos, eventos y cierres. La carga reconstruye la trayectoria desde el escenario y compara todos los datos del checkpoint. No recupera silenciosamente archivos inconsistentes. No es una firma ni un parser seguro de archivos externos (JSON.parse admite claves repetidas). La sesion vigente se sustituiria solo tras carga valida; no se implementa almacenamiento, CAS ni IndexedDB en este corte. Limites del banco: 520 semanas, 256 comandos, 1 millon de unidades UTF-16 por entrada. No hay migracion definida ni historial de instantes de envio; solo orden canonico de ejecucion.

## Reproduccion y evidencia

Desde la raiz, con el lock existente:

```sh
npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund
node prototype/g1-integration/verify.mjs
```

El runner conjunto incluye este perfil y suite sin cambiar los 117 casos anteriores. Comprobacion local no acreditativa con Node 22.16.0 y TypeScript 5.8.3, `node prototype/g1-integration/verify.mjs --allow-unpinned`: 132/132, incluidas 15 pruebas nuevas. La fixture usa cinco provincias, seed 1, fecha 2026-01-24, tres semanas y cinco ordenes (dos aceptadas, tres rechazadas). Score 0/4/4/11; cierre enero en tick 2; dos extracciones RNG. Carga/reanudacion equivalente en cada uno de los cuatro checkpoints, incluidos los rechazos aun pendientes. Controles negativos independientes sobre JS emitido: quitar autoridad (5 fallos), omitir comparacion de snapshot al cargar (3 fallos); ambos salida 1, original restaurado 15/15. Pendientes: repetir con versiones exactas, aprobar algoritmo/contratos, conectar LAB/inspector/trazas al nuevo estado y validar navegador/IndexedDB. No se cierra G0/G1 ni se altera la vista publicada.
