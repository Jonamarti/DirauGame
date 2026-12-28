# Orígenes v4 · escenario civil aislado

Base 4170d3e (#214). No migra campañas ni define reglas del POC.
A (#34 #103) precede a B (#21 #218) y al inventario común. C (#118) usa ese inventario y A. D (#119–122) consume C para todos los portes. E (#116 #117 #123 #217) requiere C y D validados.

## A · Agenda
Horas enteras desde cero. A igualdad de hora se atiende menor prioridad numérica y después menor secuencia. Solo se programa a futuro. Un lote hasta h incluye todos los vencimientos de h. El núcleo opera sobre el borrador privado de una orden. JSON conserva secuencia y cola. Pausa inicial, 1× equivale a una hora por segundo. El adaptador cancela esperas obsoletas sin recuperar tiempo. Paso explícito permitido en pausa. Viaje 0, jornada 1 cada 24 h, cosecha 2 cada 720 h (estación ficticia de 30 días). A h24 se espera una jornada aunque se avance hora a hora.
## Contrato común aprobado · #115 #118 #119
Astra posee stock.mjs, game.mjs, UI y orquestación. B posee learning*, C travel*, D economy*. Módulos ES sin ciclos. Funciones internas mutan un borrador descartable, lanzan Error en orden inválida. El adaptador de órdenes valida secuencia y conserva la partida si hay rechazo.

Estado s={clock,towns:[],trips:[],nextTrip:1,log:[],...}. Town={id,name,terrain,owner,people,housing,food,wood,tools,held:{people,food,wood,tools},deficit:0,operational:true}. IDs de lugar enteros: 0 Alba meadow, 1 Pinar forest, 2 Vega meadow, 3 Nara forest. owner 'home' o 'nara'. Cada lugar aparece una vez. Unidades enteras: personas, plazas, raciones diarias, haces, herramientas físicas. stock.mjs exporta town(id,name,terrain,owner,people,housing,food,wood), free(t,key), can(t,bundle), take(t,bundle), give(t,bundle), hold(t,bundle), release(t,bundle). Bundle parcial {people,food,wood,tools}. held incluido en existencias, solo se resta al salir. Los residentes reservados comen. take solo consume libres. Reserva y liberación atómicas. Una persona libre aporta hasta 8 horas por jornada. Cada jornada se resuelve en orden construcción, estudio, producción y necesidades. Los portadores viajeros no trabajan. Para cada localidad operativa, workers=free(t,'people') menos asignados a estudio; si no está operativa workers=0 para producción. Solo viajes con kind 'travel' prioridad 0 y data=id de proyecto. Sin RNG.

## Interfaz regional · #115 #21 #34 #117

Dos superficies por vista. Región muestra un mapa esquemático y el lugar elegido. La posición gráfica no determina la distancia. Solo se identifica Nevero tras un informe. Viajes agrupa formulario y proyectos sin superponer los datos de las demás localidades. Tecnología sustituye el mapa por el grafo AND/OR local y un detalle de trabajo. Contacto muestra el último informe. La barra mantiene pausa, 1× y selector de velocidades en una línea. Los controles de avance manual no programan tiempo real.

El grafo presenta todos los nodos. Las ideas sin requisitos cumplidos se oscurecen y llevan interrogación. Al seleccionarlas se puede investigar qué condiciones faltan y priorizar incluso una idea bloqueada, igual que antes. Se distinguen ideas viables, trabajo iniciado y difusión completa. Estas categorías de presentación no cambian el guardado. La prueba de navegador debe cubrir visibilidad a 320 px, aparición del vecino, acceso al árbol, cambio de estado, pausa y recorrido civil original.
