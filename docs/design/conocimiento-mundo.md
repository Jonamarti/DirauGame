# DIRAU · Conocimiento del mundo y niebla de guerra

Estado: diseño aprobado conceptualmente por el propietario; parámetros, contratos y ejecución pendientes de revisión. Roadmap #1, épica #24, contratos #56. Fuera del POC E00–E08. No modifica puertas ni autoriza implementación anticipada. Base de documentación b56a1930d3928a318f724306ed3e27e60bfc4a6b.

## Principio
El mundo existe y cambia aunque ningún observador lo sepa. El jugador representa la continuidad del Estado, no un observador omnisciente. Cada actor institucional tiene una representación propia del mundo, formada por observaciones, informes, mapas, rumores y archivos. La IA comparte estas restricciones. La niebla de guerra es una proyección visual del conocimiento, no una máscara sobre datos verdaderos entregados al cliente.

## Cartografía y capas
Separar descubrimiento geográfico, precisión cartográfica, actualidad, calidad atribuida a la fuente y cobertura. Una provincia puede ser geográficamente conocida pero políticamente desconocida. Estados visuales derivados por capa: desconocido (sin forma, nombre ni hitbox); intuido (área aproximada, sin geometría verdadera); explorado (geometría observada); desactualizado (último registro fechado); actualizado (observación reciente); supervisado (flujo continuado, sin garantía de exactitud). No borrar mapas al perder contacto salvo pérdida efectiva de archivos. No confundir ausencia de observación con observación de ausencia.

Capas independientes: geografía física; soberanía reconocida, gobierno y control efectivo; demografía y culturas; economía y precios; presencia militar; tecnología; recursos naturales; infraestructura; situación social. Descubrir una montaña no revela su subsuelo. Conocer un gobierno no concede acceso a sus planes militares. Las unidades propias también pueden quedar incomunicadas. El interior del Estado tiene censos, auditorías y cobertura administrativa imperfectos.

## Fuentes, transmisión y acciones
Exploradores, cartógrafos, comerciantes, diplomáticos, tropas, armada, viajeros, refugiados, científicos, aliados, prensa, aviación y satélites aportan temas distintos con cobertura, precisión, frecuencia, coste, capacidad y permisos. Observar → registrar → transmitir → recibir → evaluar → publicar. Mensajes viajan por rutas conocidas por el sistema material; interrupciones, bloqueo, distancia y capacidad condicionan la entrega. El actor no recibe informes antes de su llegada. Compartir con aliados requiere permisos por tema/área; revocar no borra lo recibido. Comprar cartas, financiar expediciones, abrir embajadas, asignar presupuesto a reconocimiento/inteligencia, censos, archivos y comunicaciones son decisiones estratégicas, no micromanejo de individuos. Costes conciliados con economía.

Los informes pueden ser parciales, erróneos, contradictorios o manipulados. Mantener procedencia y fecha, corroborar fuentes independientes sin contar republicaciones como observaciones nuevas. No usar la verdad oculta para decidir que una fuente miente. Contrainteligencia y espionaje son abstracciones de juego con consecuencias, no instrucciones operativas reales.

## Evolución histórica
Antigüedad: geografía local, tradición oral y rutas parciales. Edad Media: mapas regionales, mercaderes, embajadas y mensajeros. Edad Moderna: exploración oceánica, cartografía y misiones permanentes. Era industrial: telégrafo, ferrocarril y prensa. Contemporánea: radio, aviación, satélites y redes digitales; geografía ampliamente conocida, secretos políticos y militares persistentes. Futuro: nuevas capacidades de observación y ocultación. Las capacidades dependen de tecnología, instituciones, infraestructura y acceso efectivo, no del año. Escenarios fijan conocimiento inicial; aislamiento puede mantener regiones desconocidas en cualquier época.

## Contrato propuesto
- WorldState: verdad material, IDs estables y reglas versionadas.
- KnowledgeState: registros dispersos por custodio persistente (Estado/actor); no por gabinete.
- IntelligenceReport: ID, tema, referencia observable/área, valor o intervalo/unidad, calidad inicial, precisión, cobertura, procedencia accesible y raíz de evidencia si conocida, tick observado y recibido, versión. Informes inmutables; conservar historial y conflictos.
- InformationNetwork: fuentes, permisos, capacidad, coste, rutas y mensajes pendientes.
- CartographicKnowledge: fragmentos/elementos observados con precisión y procedencia; no duplicar mundo completo por nación.
- NationReadModel: proyección inmutable filtrada por actor/competencias; UI, IA, consultas, rutas visibles, notificaciones y exportaciones normales consumen sólo esta proyección. Diagnóstico omnisciente exclusivamente en LAB explícito.
- SaveEnvelope: incluye registros, historial, archivos, permisos, cola, IDs procesados, versiones y RNG; carga atómica, replay determinista y rechazo idempotente conforme #56.

Alternancia conserva archivos. Pérdida institucional puede destruir copias; un sucesor sólo recupera conocimiento conservado y transferido. No mostrar IDs, geometrías, conteos, errores, costes estimados, rutas o eventos que permitan deducir entidades ocultas. La simulación material sí puede resolver efectos con la verdad; separar su publicación de la ejecución y entregar consecuencias sólo mediante observaciones permitidas. En una partida local el archivo global y la memoria del proceso no son frontera de seguridad contra herramientas externas; el objetivo es no omnisciencia funcional de UI/IA. Multijugador/seguridad adversarial requiere diseño separado.

## Tiempo y vigencia
Usar ticks simulados y fecha civil según #34/#56. Edad = tick de consulta − tick de observación, no fecha de recepción. Calidad, precisión y vigencia no equivalen a probabilidad calibrada. Propuesta de fixture entera en puntos básicos: semivida H positiva en semanas, q=floor(edad/H), r=edad mod H; V=floor(10000*(2H−r)/(2H*2^q)), q>=14 da 0; H=null conserva vigencia física hasta corrección/pérdida. Aritmética exacta, sin reloj real. H=4: edades 0/2/4/6/8 -> 10000/7500/5000/3750/2500. No usar fórmula para inferir verdad. Tropas/precios caducan más rápido que población, infraestructura o geografía. Umbrales, semividas y combinación de evidencia pendientes de calibración; conservar registros históricos al caducar. Resolver orden de fases antes de codificar: ejecución material, captura autorizada, envío/recepción según latencia, evaluación, publicación; una decisión sólo consume el snapshot ya publicado. Latencia cero y simultaneidad requieren contrato explícito.

## Ejemplo emergente
1120 rumores de un reino; 1124 expedición documenta tres puertos; 1131 embajada proporciona informes; 1145 ruptura de contacto; 1162 llega noticia de que el reino desapareció en 1153. El mundo no esperó al jugador ni el mapa cambió antes de recibir noticia. La UI muestra fronteras anteriores fechadas, no fronteras nuevas bajo un sombreado.

## Grafo de trabajo
Las dependencias son conceptuales y textuales, no desbloquean las puertas. La primera separación debe estar acordada antes de desarrollar IA geopolítica #14; el contrato básico no depende de espionaje #24 completo.
| Issue | Entrega | Dependencias internas |
| --- | --- | --- |
| #105 | Contrato y aislamiento | ninguna |
| #106 | Cartografía | #105 |
| #107 | Informes y vigencia | #105 |
| #108 | Redes y diplomacia | #105, #107 |
| #109 | Reconocimiento militar | #105, #106, #107, #108 |
| #110 | Espionaje y desinformación | #105, #107, #108 |
| #111 | Tecnología, administración y archivos | #105, #106, #107, #108 |
| #112 | Atlas filtrado | #105, #106, #107, #108, #109, #111; #110 para capa de espionaje completa |
| #113 | Integración y QA | #105–#112 |
Dependencias externas: #11 mundo, #13 comercio, #14 IA, #15 diplomacia, #16–#17 militar/guerra, #18–#19 continuidad, #21 tecnologías, #33–#40 contratos/LAB y #10/#62–#64 experiencia móvil. No introducir ciclo #105↔#14; #105 se define y prueba con fixtures sintéticas antes de IA, y las extensiones dependen de sus dominios reales.

## Matriz de pruebas obligatorias (propuestas, no ejecutadas)
| Fixture | Semilla | Oráculo principal |
| --- | --- | --- |
| CW-LAB-01 | 101 | conquista oculta t1 no modifica conocimiento A; recepción t2 sólo modifica A |
| CW-LAB-02 | 102 | rumor t1 sin geometría; fragmento F1 t2; retiro t3 conserva F1; F2 t4 |
| CW-LAB-03 | 103 | H=4, edad 4 → 5000 pb; informe observado t2 recibido t6 no se rejuvenece |
| CW-LAB-04 | 104 | observado t1 y latencia 3 llega t4; interrupción y reanudación llegan t7; coste 10 una sola vez |
| CW-LAB-05 | 105 | tropas ocultas se trasladan t2, sólo visibles al recibir t4; intervalo 400–600 no revela 525 |
| CW-LAB-06 | 106 | misión coste 20; rechazo no consume RNG; informe falso no se corrige solo |
| CW-LAB-07 | 107 | mismo año, tecnologías distintas: latencias 6/1; alternancia conserva archivos; copia superviviente recuperable |
| CW-LAB-08 | 108 | dos mundos indistinguibles para actor producen DOM/SVG equivalentes; capas independientes |
| CW-LAB-09 | 109 | IA idéntica hasta informe distinto t5; checkpoints, replay, escala y regresión |

Cada issue detalla positivos/negativos/límites. Añadir prueba metamórfica de no interferencia: variar hechos ocultos manteniendo entradas observables, comparar proyección, decisiones, errores y notificaciones hasta nueva observación. Mutación deliberada que filtra WorldState debe fallar. Probar duplicados, orden canónico, informes fuera de orden, permisos, datos desconocidos vs cero, límites, archivos corruptos, guardado en tránsito, cambio de gobierno y reproducción a distintas velocidades. Comparar fixtures idénticas con y sin recarga por tick, registrar primero divergente. LAB consume motor real y no duplica reglas. Medir escala (100 naciones, 10.000 regiones, 520 ticks y cobertura 1/10/100% como fixture de estrés, no meta aprobada), memoria, tamaño save y p50/p95. Fijar presupuesto con ADR y verificar Android físico. Registrar en #31 SHA, reglas, seed, entorno, comandos, esperado/observado y estado pasó/falló/pendiente/no aplica justificado. No cambiar baselines ni declarar aprobada una condición sin ejercitar.

## Límites de esta entrega
Sólo documentación y backlog. No se crean módulos, no se modifican contratos vigentes, no se ejecutan pruebas de mecánica inexistente, no se aprueba ninguna puerta. Las decisiones de balance, granularidad geográfica, latencia, fusión de evidencias, seguridad multijugador y presupuestos de rendimiento quedan pendientes de revisión.
