# DIRAU - MIL-10a: laboratorio militar cenital

Maqueta ficticia aislada de #173 y #160, posterior al POC. No implementa reglas de producto ni depende de otros dominios. Base revisada: `568fcc0fa585a98b06f7041cf9f6018583c2c589`. Version de fixture: `MIL-10a-fixture-1`. No hay RNG; el escenario es fijo.

## Abrir y utilizar

Desde la raiz del repositorio: `python -m http.server 8000 --bind 127.0.0.1`. Abrir `http://127.0.0.1:8000/prototype/military-lab/`. No necesita dependencias de ejecucion, red externa ni compilacion. No se publica en Pages. El servidor local es necesario para los modulos ES en navegador; abrir directamente con file:// puede fallar.

- Cuatro comunidades ficticias (420, 360, 280 y 510 habitantes), 80 fichas (24, 18, 20 y 18); solo las azules son seleccionables y controlables. Seleccionar una ficha con clic/toque, usar el selector o seleccionar el grupo completo; Shift+clic selecciona el grupo.
- Elegir destino y tocar el mapa, o introducir X/Y y enviar con teclado. La orden queda pendiente cinco segundos de maqueta. Una nueva orden sustituye la pendiente para la misma ficha; comienza a moverse en el paso siguiente a recibirla.
- Pausa inicial, paso de 1 s, reanudacion y velocidades 1/5/20 segundos de maqueta por intervalo de interfaz. Zoom 1-4 y centrar seleccion sin mutar el estado. Reinicio restaura la escena. Inspector con estados ficticios, cola y ultimos eventos.

## Unidades y limites (solo fixture)

Coordenadas visuales 0..1000 x 100..600 para destinos, enteras; posiciones interpoladas en coma flotante, velocidad visual 3 unidades/paso; entrega t+5, reloj entero de segundos de maqueta, lote maximo 3600. En llegada se fija el destino. Los porcentajes son datos sinteticos fijos y las medias se redondean al entero. Validaciones rechazan orden vacia, duplicados, fichas ajenas, coordenadas invalidas y avances no permitidos sin modificar estado. La interfaz no es una simulacion de la geografia: rios/senderos/relieve son decorativos; el movimiento puede atravesarlos y las fichas pueden coincidir en un mismo destino. No hay combate, colision, rutas fisicas, consumo, fatiga dinamica, niebla, IA, calendario civil, economia, guardado ni integracion con atlas. No demuestra equivalencia entre renderizadores ni rendimiento objetivo. Ninguna regla de esta fixture se aprueba como balance o contrato de dominio.

## Evidencia local reproducible

Comandos desde la raiz:

- `node --test prototype/military-lab/check.mjs` (Node v22.16.0): 6/6 PASS. Comunidades y 80 IDs unicos, seleccion individual/grupal y ajena, t4/t5 sin desplazamiento y t6 con desplazamiento, llegada, entradas invalidas, avance por lotes/particiones, camara sin mutacion, reemplazo de orden pendiente.
- `CHROMIUM_EXECUTABLE=/usr/bin/chromium python prototype/military-lab/browser-check.py` (Chromium 144.0.7559.96, Playwright Python 1.57.0): PASS 1280x800 y 390x844 emulado tactil. 80 fichas, clic/toque, selector y teclado, orden pendiente/entrega/movimiento, zoom sin avance, reinicio, destino en mapa, velocidad/pausa, sin errores JS ni overflow horizontal. Opcional `SCREENSHOT_DIR` apuntando a una carpeta existente.

El segundo ensayo inyecta el HTML y los modulos concatenados en Chromium, sin navegar por HTTP; el servidor local fue bloqueado por el entorno anterior. No acredita carga ES desde servidor ni Android fisico, ni el POC completo. No hubo divergencias en las aserciones ejecutadas. Las regresiones ajenas a esta carpeta y la CI del repositorio no se declaran superadas. No se ha ejecutado MIL-10b-e. Revisar la PR borrador antes de aprobar casilla o integrar.
