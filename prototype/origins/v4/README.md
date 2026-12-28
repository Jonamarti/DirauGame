# Orígenes v4 · escenario civil aislado

Base 4170d3e (#214). No migra campañas ni define reglas del POC.
A (#34 #103) precede a B (#21 #218) y al inventario común. C (#118) usa ese inventario y A. D (#119–122) consume C para todos los portes. E (#116 #117 #123 #217) requiere C y D validados.

## A · Agenda
Horas enteras desde cero. A igualdad de hora se atiende menor prioridad numérica y después menor secuencia. Solo se programa a futuro. Un lote hasta h incluye todos los vencimientos de h. El núcleo opera sobre el borrador privado de una orden. JSON conserva secuencia y cola. Pausa inicial, 1× equivale a una hora por segundo. El adaptador cancela esperas obsoletas sin recuperar tiempo. Paso explícito permitido en pausa. Viaje 0, jornada 1 cada 24 h, cosecha 2 cada 720 h (estación ficticia de 30 días). A h24 se espera una jornada aunque se avance hora a hora.
