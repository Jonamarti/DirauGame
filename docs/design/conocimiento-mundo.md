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


## Plan de implementación para agentes

Propuesta de ejecución, 27/12/2026. La mecánica sigue en backlog posterior al POC. No autoriza construir módulos ahora ni altera las puertas de #1/#56. El SHA revisado de main es b56a1930d3928a318f724306ed3e27e60bfc4a6b; antes de cada encargo volver a comprobar la base y las PR. Los bancos actuales `prototype/g1-contract/contract.ts`, `prototype/g1-state/snapshot.ts`, `prototype/g1-rng/rng.ts`, `prototype/g1-contract-lab/example.json` y `docs/lab/fixture-contract.md` son referencias experimentales, no contratos de producto aprobados. No duplicar su calendario, RNG, persistencia ni runner. El atlas experimental está en `prototype/ui-map`; sus cinco provincias fijas no son el mapa mundial final.

### Secuencia y entregas

| Oleada | Tarea | Entrega revisable que desbloquea la siguiente |
| --- | --- | --- |
| 0 | #105a | Contrato de observador/registro/proyección, frontera de imports y política de guardado aprobados. Acordarlo antes de IA #14; no depende de IA ni de espionaje avanzado. |
| 1 | #105b–c | Banco aislado: dos observadores, no interferencia, ingestión, publicación, save/replay; adaptar al motor cuando se habilite. |
| 2 | #106a–c y #107a–d | Cartografía parcial y evaluación de informes, en paralelo tras contrato #105. |
| 3 | #108a–d | Canales, colas, coste y permiso, con cronología exacta. |
| 4 | #109a–d, #110a–d, #111a–d | Adaptadores militar, inteligencia y tecnología/administración/archivos, en paralelo si las dependencias externas y los contratos ya están aprobados. |
| 5 | #112a–d | Atlas sobre DTO filtrado. Maqueta sintética anticipable según AGENTS.md; integrar sólo capas disponibles y exigir #110 para completar espionaje. |
| 6 | #113a–e | Orquestación real, IA sin privilegios, matriz LAB, regresión, rendimiento y móvil físico. |

Las 9 issues contienen sus casillas concretas y oráculos. #105 no requiere cerrar #24 ni #14: es prerrequisito de contrato de la IA; #110 y #113 sí necesitan el dominio IA/diplomacia disponible. Evitar ciclos y no interpretar la preparación de una fixture como autorización de integrar. Revisar #11, #13, #14, #15, #16, #17, #18, #19, #21, #33–#40 y #62–#64 según la tarea. #112 completo espera #110; una vista parcial no acredita esa capa.

### División de archivos y propiedad

Si el propietario habilita un banco desacoplado, la estructura orientativa es `prototype/world-knowledge/`. No se crea en esta PR; al implementar, sustituir rutas por las aprobadas en ADR y coordinar cualquier cambio en archivos compartidos. Cada agente escribe sólo sus módulos y tests; arquitectura mantiene contrato, integración y política de imports. No importar código de presentación en núcleo ni crear un directorio especulativo vacío.

| Issue | Rutas orientativas relativas al banco | Contrato consumido |
| --- | --- | --- |
| #105 | contracts.ts, knowledge.ts, projection.ts | identidad, reloj, autoridad, save |
| #106 | cartography.ts | contrato de observación y referencias |
| #107 | reports.ts, freshness.ts, evidence.ts | registros y reglas versionadas |
| #108 | network.ts, delivery.ts, sources.ts | ingestión, evaluación, economía y permisos |
| #109 | reconnaissance.ts, control-observations.ts | captura, cartografía, red |
| #110 | intelligence.ts, mission-policy.ts | informes, RNG, red, economía |
| #111 | capabilities.ts, administrative-observations.ts, archives.ts | identidad, tecnología, red y custodia |
| #112 | atlas-read-model.ts, ui/atlas.* | proyección, geometría, evaluación |
| #113 | integration.ts, bench.mjs | orquestador, adaptadores, LAB y persistencia |

Cada issue tiene su fixture y tests (p. ej. `fixtures/cw01.json`, `tests/cw01.test.mjs`; #112 añade navegador). No es un diseño de rutas aprobado. Si el banco se integra en los perfiles actuales, la política de imports de `prototype/g1-validation/architecture.mjs` y el tooling enumeran archivos explícitamente; el responsable de integración debe actualizar ambos de forma coordinada, con control negativo que demuestre que la nueva carpeta realmente se comprueba.

### API y frontera de conocimiento (borrador)

```ts
// Pseudocódigo de contrato: nombres/tipos finales por #105.
type KnowledgeValue =
  | { kind: "unknown" }
  | { kind: "observedAbsence" }
  | { kind: "value"; value: string | number | boolean }
  | { kind: "interval"; min: number; max: number; unit: string };

// Registro inmutable y serializable; la proyección sólo expone
// referencias y procedencia autorizadas para el observador.
type Report = {
  id: string;
  observerId: string;
  key: { knownRef: string; topic: string; attribute: string };
  value: Exclude<KnowledgeValue, { kind: "unknown" }>;
  observedTick: number;
  receivedTick: number;
  qualityBp: number;
  sourceRef: string;
  evidenceRoot?: string;
  rulesVersion: string;
};
```

Incluir precisión, cobertura y unidad en el contrato final. Las variantes de dato compuesto y cartografía requieren validadores propios (#106/#107). El registro unknown es un resultado de consulta, no evidencia de ausencia. `ingestReport(knowledge, report, context)` valida y devuelve estado/eventos; `project(knowledge, authorizedObserver, tick, rules)` devuelve DTO inmutable sin WorldState. `evaluate` deriva vigencia y alternativas desde informes recibidos, sin consultar verdad. La captura material transforma hechos en informes de valor limitado; sólo ella puede consultar los hechos necesarios. La UI y la IA no reciben sus dependencias, ni el registro global de eventos. Las referencias públicas deben ser opacas, locales al observador y reproducibles; no delatar actores ocultos mediante IDs secuenciales globales, recuentos, índices, mensajes de error, costes, notificaciones, geometría o rutas.

Los rechazos dejan intacto estado material y RNG según #56; registrar recibos internos no debe revelar metadatos de otros actores. Dedupe por ID/payload canónico dentro de su ámbito y distinguir repetición exacta de conflicto. Para IA empezar sin azar o acordar con #36 un flujo separado por actor/dominio, versionado y serializable: mismo estado de conocimiento no debe cambiar la decisión porque otro actor oculto consumió RNG global. El objetivo es no interferencia funcional cuando los efectos observables también son iguales; no impedir consecuencias reales observadas de hechos ocultos. SaveEnvelope completo sigue siendo diagnóstico/partida local, no garantía contra inspección externa de memoria.

### Orquestación propuesta por fronteras de tick

Un snapshot publicado en t sólo cambia con datos autorizados recibidos hasta t. La decisión estratégica en t+1 consume snapshot t (no el estado real que se está resolviendo). Acordar fases definitivas con #34/#35/#56 antes de codificar:

1. Validar autoridad/órdenes contra snapshot público precedente y resolver acciones materiales en orden canónico. Rechazos no consultan verdad para producir oráculos de error.
2. Capturar observaciones autorizadas, registrar fecha y procedencia, encolar mensajes. Captura no equivale a recepción.
3. En cada intervalo [t,t+1) avanzar sólo mensajes despachados y enlaces habilitados al inicio del intervalo. Una llegada en t+1 se integra antes de publicar ese snapshot. Despachar en t con latencia 3 → llega t+3. La fase de llegada y el orden de eventos simultáneos se fijan en el contrato; para primer banco usar latencia positiva, sin eventos retroactivos.
4. Recibir, validar permisos y deduplicar; aplicar evaluación a los registros, archivar contradicciones. Publicar proyecciones por observador después del tick, respetando contrato LAB. Calcular vigencia al consultar, no reescribir todo el mundo por tick.
5. Conservar en save todos los elementos necesarios para replay: cola y tiempo restante, informes, IDs, archivos, permisos, versiones, RNG y curso de decisiones.

Oráculos de cronología: #108 salida t1, progreso [1,2), cierre t2..t5 deja 2 intervalos; reapertura t5, llegada t7. #113 publicación de informe distinto t5 → divergencia de ReadModel t5; IA que usa snapshot anterior puede reaccionar por primera vez t6. No confundir primer tick de publicación con primer tick de decisión. Si el orquestador aprobado tiene otra convención, documentar ambas salidas y acordar cambio de fixture antes de codificar, no ajustar oráculos después de ver resultados.

### Decisiones que requieren aprobación, no improvisación

| Decisión | Propuesta de primer banco | Alternativa o límite |
| --- | --- | --- |
| Granularidad | Fragmentos/celdas cuantizadas con referencias estables | Provincia completa sólo si #11 permite revelar esa extensión; no asumir contorno real |
| Evaluación de informes | Vigencia entera, último tick observado, evidencias contradictorias visibles | Fusión estadística posterior con política explícita y calibración |
| Transmisión | Latencia positiva, capacidad entera, bloqueo pausa, coste al despacho | Pérdida/redirección/coste al recibir según contrato |
| Revocación | Bloquea nuevos envíos y revalida permiso al recibir | Permitir que tránsito autorizado termine; comparar oráculos antes de decidir |
| RNG | Planificador sin azar en banco, RNG inyectado para misiones | Flujos independientes si #36 los aprueba; no crear algoritmo alternativo |
| Archivo | Acceso si existe copia autorizada; pérdida del último soporte bajo regla explícita | Memoria oral/institucional y duplicación, revisar antes de borrar conocimiento |
| Escala | Datos dispersos; índices por actor/clave y cola por entrega; vigencia a demanda | Benchmark gradual, sin prometer presupuesto hasta medir Android y ADR |

### Flujo obligatorio de cada agente

- Leer issue/casilla, dependencias, #1, #56 y AGENTS.md. Verificar puertas, SHA, ramas y PR abiertas; declarar archivos y responsable de contrato. Si un prerrequisito falta, documentar bloqueo y no empezar código dependiente.
- Escribir mini contrato y fixture, mostrar prueba roja por condición real; incluir positivo, negativo, límite, duplicado, orden canónico y evidencia no omnisciente. Implementar cambio mínimo; conectar al contrato aprobado, no crear reglas duplicadas en LAB/UI.
- Validar pruebas aisladas, replay/save donde corresponda, luego integración y regresión; prueba de mutación deliberada sobre copia temporal y restauración. Si una suite falla al arrancar o no ejerce la condición, registrar pendiente/falló, no pasar.
- Entregar PR por issue con referencia, SHA completo de base y revisión, archivos, versiones, comandos, fixture, seed, esperado/observado, primer tick divergente, riesgos y decisiones pendientes. No fusionar, cerrar, desplegar ni cambiar workflows sin autorización. Mantener #31 como registro de evidencia y #24 como índice.
- No usar Codex, ChatGPT Work, servicios de pago ni equipo del propietario; respetar autorización de runners estándar del repositorio y no disparar manualmente workflows fuera de permiso.

### Receta de comprobación existente y futura

En la revisión de base, `docs/quality/fast-checks.md` y `prototype/g1-validation/README.md` describen esta herramienta fijada (verificar versiones y rutas vigentes al ejecutar):

```sh
toolchain=prototype/g0-headless/toolchain
npm --prefix "$toolchain" ci --ignore-scripts --no-audit --no-fund
npm --prefix "$toolchain" run check:fast
npm --prefix "$toolchain" run test:quality
node prototype/g1-validation/verify.mjs --headless-only
# Con Playwright/Chromium configurados según README:
node prototype/g1-validation/verify.mjs
```

Estos comandos son regresión del candidato existente, no ejecutan por sí mismos CW-LAB-01–09. Añadir a la receta de #31 el comando de compilación/runner del nuevo banco cuando exista, cubrir explícitamente los archivos y comprobar recuentos sin skips/TODO. Modo headless-only es parcial. Verificar versiones exactas (base: Node 24.24.0, TS 5.9.3), no simular verde con versiones distintas. El flujo manual de motor no se dispara por esta PR. La CI de PR no publica Pages; no se ha ejecutado manualmente ninguna acción. El móvil físico sigue siendo necesario.

### Evidencia actual

Sólo planificación documental: 105a–113e son casillas pendientes. No existen aún los módulos ni fixtures CW ejecutables y no se han corrido pruebas nuevas. La especificación original, el plan, los oráculos y las issues no aprueban G0/G1 ni E22. Los agentes deben resolver las propuestas de contrato contra dependencias y añadir evidencia real.
