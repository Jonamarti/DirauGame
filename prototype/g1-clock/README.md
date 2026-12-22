# Banco aislado del calendario semanal (#34)

Prototipo de referencia, no reloj ni contrato del motor. El [roadmap #1](https://github.com/Jonamarti/DirauGame/issues/1) permite preparar fixtures mientras G0 sigue pendiente. Los [contratos #56](https://github.com/Jonamarti/DirauGame/issues/56) proponen ticks semanales y cierre mensual civil exactamente una vez. La UI, pausa/velocidad, cola de comandos, fases de liquidacion y persistencia se conectaran despues de aprobar G0 y los contratos de G1.

## Convencion de prueba

- Fecha civil gregoriana proléptica `YYYY-MM-DD`; una semana son siete dias civiles, sin reloj real ni zona horaria. La fecha inicial no cierra periodos anteriores.
- Cerrar un mes cuando se cruza su ultimo dia, no cada cuatro semanas. El evento lleva `period` y el tick nuevo donde se cruza la frontera. Esto es una convencion del banco; el orquestador futuro debe concretar la fase de liquidacion con #43.
- `calendar-cases.json` contiene resultados esperados declarados independientemente del codigo. El candidato `clock.ts` es un oraculo descartable: no se importa desde UI, motor ni LAB de producto. El limite de 520 semanas por llamada y rango de anos 0001–9999 son del banco, no limites de juego.
- Cero avances no emite eventos ni cambia el valor del estado. Entradas invalidas y desbordamientos se rechazan sin mutar el snapshot original. Se comparan pasos manuales, lotes y particiones; no se ha ejercitado aun el controlador de velocidad o pausa de la UI.

## Reproduccion

Desde la raiz, con Node 24.24.0 y TypeScript 5.9.3 del lock existente en G0:

```sh
npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund
node prototype/g1-clock/verify.mjs
```

El runner realiza typecheck estricto separado de la emision y ejecuta los tests en una carpeta temporal; no requiere paquetes adicionales, navegador, red durante las pruebas ni CI. Elimina la carpeta al terminar, incluso ante error.

## Evidencia local y limites

Base `1a6d3d44`. Con Node 22.16.0 y TypeScript 5.8.3 disponibles localmente: typecheck y 13/13 pruebas, incluidas 9 fixtures de fechas, replay de 104 semanas (23 cierres distintos), entradas invalidas, desbordamiento e inmutabilidad. Ambas ejecuciones bajo TZ Pacific/Honolulu y Pacific/Kiritimati pasan 13/13. Control negativo en copia desechable: tratar siempre febrero como mes de 28 dias produce fallos de bisiestos; el proceso devuelve error. Se restaura el codigo original. Pendiente repetir con las versiones fijadas (entorno local sin acceso al registro), conectar las pruebas al reloj real, validar el controlador de velocidad, persistencia y cierre contable. No se ejecutaron Actions, no se modifica G0 ni se cierra #34.
