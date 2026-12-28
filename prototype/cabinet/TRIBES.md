# Los nueve pasos

En Laboratorio → Gobierno, pulsa **Jugar con tribus** para iniciar una campaña con semilla 42 sin crisis. Guarda antes si quieres conservar tu partida actual. Para variar la semilla o la crisis, elige **Partida → Los nueve pasos** con reglas 7. El escenario es experimental y opcional.

## Primeros dos meses

1. En Mundo elige Nara, envía una misión y firma una alianza. Su protección se suma a la fuerza nacional.
2. Elige Lume. Declarar la guerra bloquea el intercambio bilateral, incluidas las importaciones de emergencia. Ordena un avance y cierra el mes. Comprueba el cambio de control de Vega en el mapa y el resultado en Exteriores.
3. Puedes negociar la paz o intentar llegar a Robledal. Sin una nueva orden, el frente se defiende. Una paz cancela la orden pendiente. Guarda y carga desde Partida para recuperar la situación mediante la reproducción de las acciones.

## Lectura del mapa

Las diez localidades muestran datos del censo de las cinco provincias originales. Los ríos, caminos, bosques y el relieve sombreado son referencias visuales fijas. No cambian la semilla, el transporte ni las fronteras administrativas. En el mapa exterior, D indica un paso controlado por Dirau y las otras iniciales identifican a Ardan, Lume y Nara. Cada ruta empieza con un paso propio de tres.

## Resolución mensual

- Cada frente cuesta 60 unidades y avanzar suma 30. Para abastecer a todos los frentes se exige pagar el coste completo y disponer de un flujo conjunto de al menos 10 toneladas de hierro por frente. El flujo mide capacidad y no se descuenta por segunda vez.
- Se divide la fuerza nacional con protección entre los frentes, redondeando hacia abajo. Defender suma 10 y el desabastecimiento resta 20. La resistencia es la potencia rival con 8 adicionales al disputar el tercer paso.
- Si la fuerza es inferior, se pierde un paso. Para ganar uno hay que atacar con suministros y superar la resistencia. En otro caso se conserva la posición.
- Alcanzar tres pasos o perder el último inicia una tregua de tres meses, igual que acordar la paz. Desde el siguiente cierre, cada paso por encima o por debajo de la posición inicial modifica en dos puntos el potencial de actividad. No cambia la población civil.

Las tribus responden a las decisiones del jugador. No inician guerras autónomas ni mueven unidades tácticas. La cartografía es ficticia. La prueba en Android físico sigue en [#215](https://github.com/Jonamarti/DirauGame/issues/215).

## Reproducción

Con el entorno de CI, ejecuta `node --test prototype/cabinet/tribes.test.mjs` para el motor y `node --test --test-isolation=none prototype/ui-map/check.mjs` para el recorrido en navegador con Chromium y Playwright.
