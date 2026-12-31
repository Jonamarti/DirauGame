# Laboratorio del atlas de conocimiento · #233/A

Parte del grafo de #21 y de la campaña experimental #229; el contrato de
capacidades de #169 comparte este mismo grafo. No se integra todavía en
el motor, la UI ni la versión de guardado de una campaña.

## Primer corte: 16 nodos candidatos

Piedra: identificación, talla, herramientas, enmangado, pulido, reparación.
Fuego: conservación, obtención, hogar protegido, cocción.
Subsistencia: secado. Agricultura: crecimiento vegetal, selección de
semillas, siembra, preparación del terreno y rotación. Los IDs existentes
`tools`, `fire`, `sowing`, `rotation` se conservan; los otros son propuestas
para ampliar, no un segundo atlas activo.

### Unidades de laboratorio

- Una orden sintética se refiere a una localidad y una secuencia entera
  consecutiva. `personHours`: horas-persona efectivamente trabajadas;
  enteros positivos, hasta 1.000.000. `expertise`: 0–3 como valor de
  prueba, pendiente de enlazar con las carreras nativas. Sólo cuentan
  oficio y conjunto completo de oportunidades habilitadas; una visita,
  tiempo inactivo o actividad ajena no aporta evidencia.
- Evidencia por nodo: `min(umbral, evidencia + personHours × (1+expertise))`.
  Evalúa los requisitos de idea AND/OR al inicio de cada orden. Al alcanzar
  el umbral registra una idea única; una idea nueva no desbloquea otra
  en la misma observación. No hay azar global ni reloj real.
- La investigación exige idea revelada, alguna ruta completa de
  conocimientos y los medios de experimentación; registra horas-persona
  de estudio hasta el límite del nodo (1–8 personas, no es aún una
  reserva real de censo). Horas sobrantes se descartan en esta prueba,
  no se prestan a otro nodo. No se consume material en este módulo:
  esos contextos son testigos sintéticos, la reserva y el libro físico
  deben integrarse al motor antes de aplicar efectos.
- `capabilityStatus` verifica conocimiento y objetos/instalaciones
  requeridos. Devuelve sólo elegibilidad y un identificador de efecto,
  no cambia producción ni inventario. Dominio, difusión, adopción
  material, pérdida y transferencia aún no están implementados.
- Estado versionado local, copia inmutable, evidencia acotada por nodo
  y recibo de última orden. Repetir exactamente esa última orden es
  inocuo; reutilizar su secuencia con contenido distinto, saltar una
  secuencia o reenviar una más antigua se rechaza. Los adaptadores
  futuros deberán conservar orden por localidad y fuente causal.
- Los números son sintéticos, no equilibrio histórico. Ejemplo:
  8 horas de observación de piedra útil, 8 de estudio; fuego 24 horas
  de oportunidad tras conservación y 16 de investigación. Más personas
  realizan las mismas horas-persona en menos horas de calendario.

## Pruebas

`node --test prototype/origins/continuo/knowledge-pilot.test.mjs`

Casos: referencias y ciclos, ideas ocultas, oficio/contexto ajenos,
experiencia, persistencia, duplicados, rutas alternativas, prerequisitos,
idea sin medios, investigación parcial y objetos requeridos, localidad
independiente. El primer fallo test-first fue la inexistencia del módulo.
La prueba no ejecuta una campaña ni representa producción real.
No alterar los guardados legacy ni añadir `pace` hasta definir el perfil
explícito, conciliar el censo, recuperar #228 y probar la migración.
