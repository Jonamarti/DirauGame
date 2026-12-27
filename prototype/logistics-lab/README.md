# DIRAU · LAB Logistics / #120

**Ensayo ficticio desacoplado, no producto.** Base revisada: `c5c8cbe3a3f7e903776d905313d38cec31045377`. Autorización y declaración: [#120](https://github.com/Jonamarti/DirauGame/issues/120#issuecomment-8129027734). Contratos de referencia: #115, #56, #197 y `docs/design/logistica-120-consolidated.md`. G0 activa. Este ensayo no se importa desde el juego, no modifica los 19 archivos de #197 y no aprueba D1–D3. Usa balances físicos de MARKET/MEDIEVAL y los oráculos de #120 como referencias, no copias de un motor de producto. Las geometrías, capacidades, flotas, cosechas y ritmos son sintéticos.

## Uso

Desde la raíz del repositorio, con Python 3 (servidor estático local, sin instalación de paquetes para el LAB):

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory prototype/logistics-lab
```

Abrir `http://127.0.0.1:8000/`. Cerrar el servidor con Ctrl+C. Sin servicios externos ni almacenamiento automático; exportar JSON antes de salir. No abrir el módulo ES con file://. Escenario manual: Reiniciar, crear Costa→Bosque, pescado 90 kg, pulsar Reservar. Quedan 100 almacenados y 50 reservados; +1 día: 50 origen y 50 tránsito; +2 días: 45 destino, 5 merma. Para probar espera, cerrar Tierra después de salir y avanzar más allá de ETA, reabrir y avanzar un día. Retornar es una solicitud explícita; acaba el tramo y reserva la vuelta desde un nodo, no teletransporta. Con automatización desactivada, reservar cada transbordo manualmente. El modo mensual emite pedidos al empezar el periodo; el botón Hasta 31/12/2028 ejecuta los 24 periodos iniciados (enero 2027–diciembre 2028). +30 días no significa un mes civil. Se puede cerrar cualquier combinación de enlaces antes de avanzar. Guardado: exportar o descargar el JSON de comandos, copiarlo al campo y Restaurar; un error conserva la partida en memoria.

## Perfil y reglas del experimento

- Tres nodos, tres bienes en kg enteros. Costa abre con 100 de pescado y protege suelo30; Bosque abre 100 madera y Cantera 100 piedra, suelo10. Producción mensual desde febrero 2027: 60 pescado, 40 madera, 40 piedra. Consumos mensuales desde febrero: Bosque20 pescado, Cantera15 pescado, Costa15 madera y20 piedra. Déficit explícito sin satisfacer; no es nutrición, población ni producción económica general. Apertura contiene stock inicial; enero no simula un consumo de cierre anterior.
- Por mes se solicitan 30 pescado Costa→Bosque, 20 madera Bosque→Costa, 20 pescado Costa→Cantera y 30 piedra Cantera→Costa. Prioridad pescado, luego antigüedad e ID ordinal. Pedidos manuales sin periodo siguen abiertos; periodos mensuales vencidos no abren compromisos nuevos, los ya reservados se resuelven. No arrastre implícito. Pendiente = objetivo − despachado; demanda libre descuenta reservas propias. Consumo protege reservas; suelo es restricción de exportación, no de consumo.
- Tierra 2 días / 50 kg / 10% merma, Mar 3 / 80 / 0%, Río 2 / 60 / 0%. Ambos sentidos comparten cupo de masa y dos pasos por ventana fija de 7 días desde 01/01/2027. Cada tramo tiene dos vehículos agregados en cada extremo, payload50 por vehículo. Una reserva toma vehículo/paso/cupo para mañana; salir convierte hold en uso histórico, no devuelve cupo al llegar. Cancelar antes de salir libera sólo su reserva. Llegar libera vehículo en destino al día siguiente. No hay reposición automática de flota ni devolución vacía; cada retorno de carga es un nuevo viaje.
- Ruta más corta por duración entre enlaces abiertos, empate por ID, sin reservas de todo el recorrido. Si el primer tramo abierto no tiene recursos se espera (no optimiza rutas congestionadas); cierre puede provocar desvío en el siguiente nodo. Los transbordos requieren nueva reserva y no acreditan stock intermedio. El corte en movimiento deja la carga y el vehículo en custodia al vencer ETA hasta que se reabra; se procesa al día real, no retroactivamente. Merma floor(q × bp / 10000) una vez por tramo, sin arrastre de residuos, no por día. La vuelta solicitada en tránsito conserva el trayecto comprometido y cambia el objetivo; vuelta efectiva usa duración y cupo real. No se resuelve caducidad D1 ni elección de semántica temporal D2; son perfiles de ensayo.
- Orden de un día: llegadas/esperas, disponibilidad de flota, salidas reservadas, nueva fecha mensual/producción/consumo, nuevas reservas. Semántica local, no renumeración de #115/#162. Sin RNG, reloj real, UI en el núcleo ni dependencias de otros módulos. `apply` clona estado, valida y devuelve otro snapshot, los rechazos no sustituyen el previo; no hay autorización material de producto ni IDs de comando externos idempotentes. Se conserva registro causal y orden estable. `save/load` reproduce escenario y comandos, versión1, máximo 10 años y 4000 acciones, no SaveEnvelope #37 ni persistencia durable. Sin IA, dinero, derechos, niebla de guerra, perecederos, volumen, plazas, terminales, flota heterogénea, clima ni costes. No adoptar como balance ni como segundo mundo/ledger autoritativo.

## Evidencia ejecutada

Node v22.16.0 y Git 2.47.3, copia local aislada `/tmp/dirau-lab`. Sin dependencias npm. Desde raíz:

```sh
node --test prototype/logistics-lab/check.mjs
```

Resultado final 20/20, salida 0, 0 fallos/skip/TODO/cancelaciones. Aserciones positivas, negativas y frontera: reservas, salida, recepción neta, capacidad bidireccional, compromiso propio, cancelación, pérdida, espera y retorno, suelo, flota, fechas bisiestas, periodos, 24 meses, replay/partición y corrupción. Primera ejecución 17/18: la prueba de retorno encendía automatización y también iniciaba un nuevo envío del pedido abierto (86 vs 91 esperado); se aisló el retorno mediante transferencia manual; el nuevo resultado prueba 91 origen y pérdida9. Un primer control de compromiso propio sobrevivió porque el invariante rechazaba igual; se añadió caso de reserva parcial válida (50+10 de objetivo60), ahora detecta la regresión. No se rebajaron invariantes.

| 24 periodos | Despachado kg | Recibido kg | Merma kg | Déficit kg |
| --- | ---: | ---: | ---: | ---: |
| Red abierta | 2400 | 2280 | 120 | 0 |
| Cierre total | 0 | 0 | 0 | 1610 |
| Tierra cerrada, desvío mar/río | 2400 | 2400 | 0 | 0 |

Conciliación exacta por bien (apertura + producido = almacenado + tránsito + consumo + merma); flota y cupo se concilian cada día. En red abierta: pescado 100+1380=603+0+805+72; madera 100+920=627+0+345+48; piedra 100+920=560+0+460+0. El desvío entrega más porque el perfil ilustrativo de ambos enlaces tiene pérdida0, no implica superioridad económica (sin costes).

Controles negativos: copiar core.mjs y check.mjs a directorio temporal independiente por variante, sustituir exactamente la expresión indicada, ejecutar `node --test check.mjs`, borrar copia. Las cinco mutaciones dan salida1; suite limpia intacta:

| Mutación (original → alterada) | Aprobadas/20 | Primer fallo |
| --- | ---: | --- |
| `if(leg.eta>s.day)return;` → `if(false)return;` | 13 | test 1, reserva/salida/recepción |
| `Math.min(p.free,e.payload)` → `Math.min(e.cap,e.payload)` | 19 | test 2, cupo compartido |
| `Math.floor(x.qty*e.bp/10000)` → `Math.floor(x.qty*e.bp/10000)*2` | 16 | test 1, merma |
| `p.held-=x.qty;p.heldTrips--;s.fleet[b.edge][b.from]++;` → `s.fleet[b.edge][b.from]++;` | 18 | test 4, cancelación |
| `o.target-o.sent-committed(s,o.id),free` → `o.target-o.sent,free` | 19 | test 19, compromiso parcial |

Interfaz: Chromium 144.0.7559.96, Playwright Python 1.57.0, viewports 1280×900 y 390×844; 2/2 recorridos: seleccionar manual, crear/reservar, avanzar, bloquear, guardar, reabrir/recibir45, restaurar, rechazar JSON roto sin cambiar fecha, reiniciar mensual y ejecutar 24 periodos, 2280 kg recibidos, sin pageerror ni desbordamiento de viewport. Navegación HTTP local bloqueada por la configuración del contenedor (`ERR_BLOCKED_BY_ADMINISTRATOR`), por lo que la prueba de navegador usa `page.set_content` con el mismo HTML y la URL del módulo sustituida por `data:text/javascript;base64,` + bytes de core.mjs; no se acredita navegación HTTP ni móvil físico. Repetir el recorrido en servidor local con los controles descritos. No se ejecutaron las 289 pruebas históricas de #197 en este entorno ni #31 global, Node fijado 24.24.0, CI de producto, integración o publicación. `git ls-remote` falló DNS (128); no checkout completo. No se modifican gates, issues ni contratos ajenos.
