# 123b · Control local y disputas — preparación aislada

> **Candidato consolidado — correcciones de auditoría, 27/12/2026.** Este corte conserva trazabilidad de la PR #182. A-02: verificar ambos extremos contra las celdas conocidas antes de consultar ruta, incluso si es vacía o null; referencia rota es entrada inválida (aserción), no distancia cero ni falta de acceso. Ruta vacía entre extremos válidos distintos sigue sin acceso. No se altera la regla de influencia, topología ni fixture v1. El recuento nuevo es 47 comprobaciones en V8; 45 es evidencia histórica. Ver [correcciones y evidencia nueva](diplo-123-audit-corrections.md). No se aprueba ninguna regla, puerta o casilla.

## Registro histórico de la entrega #182


Refs #123, #115, #1, #56, #31, AGENTS.md. Estado: propuesta P0/P6, G0 activa, sin implementación de producto ni aceptación. Base inmediata #157: 6dfd24d5c9305f0a2531a8a118def8d42ff7dd0d; base original de 123a b56a1930d3928a318f724306ed3e27e60bfc4a6b. Main al preparar 18ce8647f2ff60ea0512ca75609f3b789724f50a; al publicar 568fcc0fa585a98b06f7041cf9f6018583c2c589. Main avanzó en MapLab; no se reescribe la rama. Declaración previa [#123](https://github.com/Jonamarti/DirauGame/issues/123#issuecomment-8121804471). Revisadas las rutas de PR abiertas al asumir y las nuevas PR #159/#161/#166/#174/#175/#177/#179/#180; sin solape con los tres archivos nuevos. No modificar #157 ni archivos de otros agentes.

## Fronteras de dominio y reutilización

- #11/#147/#148 producen celdas, topología y costes físicos versionados; MapLab es un experimento, no el grafo de producto. #120 (#140) posee rutas, transporte, capacidad logística y accesibilidad dinámica. Distancia en metros no equivale a ETA, coste monetario, carga ni autoridad. No crear otro grafo, pathfinding o ledger.
- #116 (#126/#135–#137) posee el registro material: Control, UseRight, Claim, Sovereignty, Presence y Settlement. #123 propone cambios derivados del control, no escribe por fuera de su API ni duplica el registro; #33/#46 poseen identidad y población. #118 consume autorización material, no la puntuación de influencia.
- #119 conserva inventarios y reservas; disponibilidad de soporte es una entrada de dominio, no una copia del stock. No confundir capacidad administrativa con capacidad de transporte ni generar recursos por puntuar.
- #105/#107/#109/#108 controlan conocimiento, captura, vigencia y transmisión. #123a separa acuerdos, título, autoridad y hechos materiales; #14 y UI sólo consumen lectura filtrada. #16/#17 poseen fuerzas, guerra/ocupación; #19/#25 autonomía, identidad y consecuencias sociales. Aquí no se calculan combate, obediencia, asimilación, anexión o secesión.
- Consultas publicadas a #116 ([8121850364](https://github.com/Jonamarti/DirauGame/issues/116#issuecomment-8121850364)), #148 ([8121857300](https://github.com/Jonamarti/DirauGame/issues/148#issuecomment-8121857300)) y #105 ([8121859988](https://github.com/Jonamarti/DirauGame/issues/105#issuecomment-8121859988)); respuestas específicas pendientes. No se afirma aprobación.

## Regla acotada candidata

Sólo oráculo para fixtures sintéticas, no balance ni implementación. Entradas congeladas por actor y celda: presencia efectiva P en puntos básicos enteros 0..10000 (índice de capacidad de presencia, no número de personas ni origen cultural); administración asignada A y requerida N, enteros de una misma unidad abstracta, 0 <= A <= N, N > 0; distancia material d en metros enteros no negativos, o null si no hay trayecto admisible; influencia previa I en 0..10000. El actor es una comunidad persistente, no un gobierno. La capacidad se asigna explícitamente: una fila por actor/celda, suma de A <= presupuesto del actor; no copiarlo a todas las celdas. La fixture comprueba límites y unicidad de esas filas por separado; todavía no integra su asignación con un scheduler o consumo real.

Parámetros de ensayo v1: M=10000 pb; alcance R=100000 m; subida G=2500 pb/tick; pérdida L=2000 pb/tick; umbral U=5000 pb; margen D=1000 pb. Ticks semanales simulados para el banco, no temporizador de UI; alcance y velocidades dependen del balance por revisar.

- Si d=null o d>=R, objetivo T=0. Si existe ruta, C=floor(M*A/N), F=floor(M*(R-d)/R), T=floor(min(P,C)*F/M). División entera hacia abajo en cada etapa, no sólo al final; BigInt local para productos exactos, no formato de guardado alternativo. Rechazar inválidos, fracciones, negativos, referencias rotas y exceso de rango seguro, no redondear cantidades de entrada para aceptar órdenes. Caso P=10000, A=1, N=3, d=1: C=3333, F=9999, T=3332. A=1/N=1, d=25000 => T=7500; A=1/N=2 => 3750. Cero asignación o presencia => cero objetivo. Un índice no es porcentaje probabilístico ni permiso.
- Siguiente I: si I<T, min(T,I+G); si I>=T, max(T,I-L). No salto por pérdida de ruta; no sobrepasar objetivo. Sin RNG. La presencia efectiva debe venir de los dominios reales, no inferirse de un edificio, derecho o cultura. No se calcula en el banco.
- Clasificación por celda: considerar sólo actores con I>=U; ninguno -> sin control; si uno lidera y los demás elegibles quedan al menos D por detrás -> exclusivo de hecho; si más de uno está a distancia estrictamente menor que D del máximo -> disputado, con todos esos titulares ordenados por ID ordinal estable. La diferencia exactamente D no disputa. El umbral es inclusivo. Se preserva la posibilidad de influencias simultáneas sin control exclusivo. No elegir ganador por orden de inserción; no inferir guerra por disputa.
- Distancia: se comprueba un trayecto dirigido ya suministrado en la fixture; enlaces consecutivos, abiertos y autorizados, sin deducir enlace inverso; ruta local vacía válida sólo si origen=destino; null no es cero. Barreras o falta de permiso => sin ruta efectiva. No se prueba búsqueda óptima ni autorización material real. El grafo físico y la logística serán los de #11/#148/#120, no estos cuatro arcos sintéticos. Los derechos se revalidan por #116 para finalidad y fecha efectiva.

Propuesta de fase futura: al cierre de control de cada tick tras liquidar transporte/consumo y entradas administrativas, congelar las aportaciones y resultados anteriores, calcular objetivos simultáneos para pares actor/celda relevantes, comparar y entregar transiciones autorizadas a #116; sólo después captura/transmisión/publicación por #105/#108/#109. No reinyectar control recién calculado en el acceso del mismo paso. No registrar efectos desde consultas; si falla una orden de autoridad, no hay efecto de esa orden ni RNG. El avance normal del reloj puede seguir cambiando influencia. El estado futuro se persistirá con SaveEnvelope de #37 y regla/versiones, sin segundo mapa material ni segundo formato. No implementar esa fase ni persistencia en este corte.

## Oráculos reproducibles

Banco P={A,B,C}; A1 controla A, A2 controla C, B sin control aunque ambos tienen uso estacional. Presupuesto inicial de una unidad para A1 cubre sólo A; asignar simultáneamente otra unidad a B se rechaza; con presupuesto explícito de dos se puede asignar a ambas. No inferir cobertura de toda P. La serie de B es un escenario separado con asignación adicional válida como premisa; no simula cómo se obtiene presupuesto ni el mantenimiento de A/C.

| Tick | Entrada relevante de B | Objetivo | Influencia A1 | Control B |
| --- | --- | ---: | ---: | --- |
| 0 | Sin enlace/apoyo | 0 | 0 | Ninguno |
| 1 | Ruta 25 km, presencia y administración suficientes | 7500 | 2500 | Ninguno |
| 2 | Igual | 7500 | 5000 | A1 |
| 3 | Igual | 7500 | 7500 | A1 |
| 4 | Barrera | 0 | 5500 | A1 (de hecho, transitorio) |
| 5 | Ruta abierta pero sin asignación | 0 | 3500 | Ninguno |
| 6 | Sin presencia | 0 | 1500 | Ninguno |
| 7 | Sin enlace/apoyo | 0 | 0 | Ninguno |

Casos de frontera: 4999 no controla, 5000 sí; 6000/6000 y 6999/6000 disputados; 7000/6000 exclusivo A1. Distancia de 100000 m y superior produce objetivo cero; la ruta A->B->C de 100000 m no da alcance positivo. Límite de pérdida desde 1 pb termina en 0. La fixture prueba aritmética exacta con máximo entero seguro. Resultados independientes del orden de entrada de los dos candidatos.

Testigo jurídico separado: incluso si hay fortificación en B y control efectivo A1, el título B sigue siendo de A2, los derechos estacionales, residentes, cultura, ciudadanía y estado de guerra no cambian. Tratado de no extensión: la orden no está autorizada; no se convierte en cesión ni se borra un hecho de ocupación por falsificar el registro. Distinguir prohibición jurídica, posible infracción factual y su consecuencia futura; las postcondiciones son datos, no ejecución de una orden prohibida. Los tratados prevalecen para autorizar/limitar actuaciones y derechos, no convierten un hecho en título ni adjudican automáticamente control. Falta integrar validez/autoridad y conflictos entre tratados con #116/#123c. El test no acredita que el motor haga cumplir tratados.

Testigos de conocimiento: dos mundos difieren en control oculto de B, pero la vista inicialmente desconocida es idéntica. Último informe A2 en t0, cambio material t1 a A1 sin recepción: sigue A2 fechado en t0; al recibir t2 el informe observado t1 aparece A1. No equiparar ausencia de observación con ausencia de control, ni consultar causa/IDs/valor verdadero en UI/IA. Son testigos de datos, no una implementación del filtro; no actualizan ni observan por sí mismos.

## Decisiones aún no aprobadas

1. Decadencia: con I=7500 y enlace perdido, caída inmediata a 0 vs caída limitada a 5500 (candidato). La segunda conserva inercia de hecho sin conceder autorización. Revisar si distinguir pérdida de apoyo y retirada física completa, y si ciertos hechos de ocupación #17 requieren tratamiento explícito.
2. Margen: 7000 vs 6000, comparación estricta da exclusivo A1, inclusiva da disputado. Propuesta estricta del banco; revisar histéresis y frecuencia para evitar parpadeos.
3. Alcance, coste administrativo por población/terreno, tecnología, origen de capacidad y unidad de presencia requieren #11/#120/#16/#46, calibración por era y medición Android. Distancia física acumulada no decide por sí sola el acceso; duración de comunicación/suministro y disponibilidad podrían ser métricas adicionales. No fijar 100 km como radio histórico.
4. Si el mismo actor tiene varias fuentes, no sumar presupuestos o contar dos veces el mismo recurso; asignación multi-origen, topología de celdas, disputa multipartita y conversión a registros Control están pendientes de acuerdo. La fixture usa dos actores y una ruta explícita; no prueba un algoritmo global.
5. Política de vacío, conflicto de derechos entre finalidades y precedencia de tratados pendientes de #116/#123c; no derivar legitimidad, anexión, ocupación o guerra de los índices.

## Ejecución y límites

Repetición local real sobre copias de los blobs exactos, Node v22.16.0, Git 2.47.3; seed 123, fixture v1. Los hashes git hash-object coinciden: control-123b.cases.json adf25282b4cc4fbfdfc57234a30568c567ed05a5; control-123b.test.mjs 9b1d314643706b388dd22869c7df4585af0b2791. También se reconstruyeron y cotejaron los dos blobs exactos de #157 (f3a9cf6a8a31904288e4d4c2f35b45ef8be0fed8 y bdbc79eccc949e7d82c30af9415368e56ff6e174).

- node --test docs/lab/fixtures/control-123b.test.mjs: 45/45, exit 0, sin fallos, skips ni TODO; repetición tras controles negativos: 45/45.
- node --test docs/lab/fixtures/agreement-123a.test.mjs docs/lab/fixtures/control-123b.test.mjs: 83/83 (38 previas y 45 nuevas), exit 0, sin fallos, skips ni TODO.

Controles negativos en seis directorios desechables independientes, mismo node --test control-123b.test.mjs, cada uno parte del original, sin alterar los blobs entregados:

| Mutación exacta | Esperado | Observado | Primer fallo TAP |
| --- | --- | --- | --- |
| Eliminar la condición ` || !e.open` de distance | Detectar barrera | 43/45, exit 1 | 16 route: barrier; también la serie t4 |
| Cambiar `eligible[0].value-s.value<p.marginBp` a <= | Detectar margen inclusivo | 44/45, exit 1 | 32 classification: exact-margin |
| Cambiar `<=BigInt(limits[a])` a `<=2n*BigInt(limits[a])` | Detectar doble presupuesto | 44/45, exit 1 | 22 budget: double-spend |
| Sustituir `Math.max(t,previous-p.lossBp)` por t | Detectar caída instantánea | 43/45, exit 1 | 37 step: loss-cap; también la serie t4 |
| fixture legalWitness.after.sovereignty.b = a1 | Detectar anexión implícita | 44/45, exit 1 | 42 fortification and control do not alter legal title, residents or culture |
| fixture knowledge.views[1].control = a1 | Detectar actualización oculta | 44/45, exit 1 | 43 hidden changes do not replace the last report until authorized receipt |

Primera divergencia por tick del oráculo temporal en las mutaciones de barrera y decadencia: t4, respectivamente objetivo esperado 0 frente a 7500 e influencia esperada 5500 frente a 0; casos no temporales identificados arriba. No son pruebas mutadas de un motor.

Git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main devuelve 128 (DNS); Node fijado v24.24.0 no disponible localmente. No se ejecutó el checkout completo, regresión global #31, integración territorial/logística, persistencia/replay, medición física o calibración. No se reanclaron baselines. Los resultados son pruebas de aritmética y testigos, no simulación de campaña, autoridad real, pathfinding, control de recursos ni proyección de producto.

Protocolo futuro: adaptar fixture al LAB aprobado, comprobar asignaciones conservadas y entradas/versiones por fase; contrastar serie de B y caso rival; comparar ejecuciones continuas/restauradas por tick (mundo, control, autoridad, cola, eventos y RNG), probar corte real de ruta y cambio de conocimiento sin filtración, informe con retraso, tratado vigente/vencido, orden no autorizada y ausencia de efectos jurídicos implícitos. Registrar primera divergencia, no declarar aprobado hasta ejecutar las pruebas reales. La PR apilada tiene como base docs/123a-agreement-contract, fuera de los filtros de CI-preview; no lanzar workflow manual, publicar, fusionar ni cerrar. No avanzar 123c–e.
