# 123d · Ultimátums e IA diplomática — preparación aislada

> **Candidato consolidado — correcciones de auditoría, 27/12/2026.** Este corte conserva trazabilidad de la PR #190. A-04/A-05: el informe de fuerza requiere referencia opaca no vacía, pertenencia al conjunto de referencias autorizadas suministrado, observador, sujeto, área, tema force-cost y fechas/vigencia admisibles. Informe ausente/ajeno implica coste desconocido, no cero. La reputación exige ID no vacío y causa de la demanda pertinente; resolve exige un hecho sintético correlacionado con estado, decisión, resultado, referencia de demanda y términos exigidos. Esto NO autentica recibos ni ejecuta #105/#15/#123c. El hecho de cumplimiento para term1 no ratifica term2 ni otra obligación por sí solo. Añadidos cuatro vectores de evidencia de 123e: informe previo conocido t2/t3 y dos informes recibidos t4 con coste 50/0; los demás factores se mantienen. Son una variante de valoración independiente de u1, no respuestas posteriores a su expiración. Fixture v2, 83 comprobaciones en V8; recuentos y controles de #190 son históricos. Ver [correcciones y evidencia nueva](diplo-123-audit-corrections.md). No se aprueba ninguna regla, puerta o casilla.

## Registro histórico de la entrega #190


Refs #123, #115, #1, #56, #31, AGENTS.md. Estado P0/P6: sólo propuesta, oráculos y testigos; G0 activa y puertas/dependencias pendientes. Base inmediata #186: 167f841eb15248ae59286e86302474faa26d4e18. Main observado: 6fe4659f7046eb05ab29d89a87233ae1c59869c6 (integración de #152, 118a; no aprueba los contratos ni puertas). No rebase ni modificación de #157/#182/#186. Declaración previa de los tres archivos nuevos en [#123](https://github.com/Jonamarti/DirauGame/issues/123#issuecomment-8123580101). Revisadas las rutas de 42 PR abiertas al iniciar y las tres nuevas #187/#188/#189 antes de subir: sin solape. No avanzar 123e.

## Propiedad y dependencias

- #123a define Ultimatum y demanda por referencia a términos/revisión inmutable; #123c posee propuesta, consentimiento y aplicación contractual; #116/#119/#121/#41 poseen efectos materiales. Aceptar una demanda no equivale a ratificar/aplicar todos sus términos ni a pagar. #123b separa control efectivo de soberanía.
- #14/#124 poseen planificador y opciones filtradas. La decisión consume exclusivamente información autorizada del receptor; no consulta WorldState ajeno ni duplica IA. #105/#107/#108/#109/#117 poseen observaciones, calidad, vigencia, transmisión y percepción militar; un informe reciente no es necesariamente correcto y su recepción no rejuvenece su observación.
- #15/#172 poseen relaciones, reputación y compromisos; #123d entrega referencias causales a resultados observados, no un nuevo registro ni un índice global omnisciente. #16/#17/#168/#171 poseen fuerzas y consecuencias de conflicto, no una transición automática de demanda a guerra.
- #34/#35/#36/#37/#40 poseen tiempo, órdenes, recibos, RNG, persistencia y trazas. #162/#185 propone reloj multirresolución y agenda; no se adopta sin revisión. El banco anterior usa fechas/ticks semanales de #34, no segundos reales ni un segundo reloj.

Coordinación registrada, confirmación pendiente: [#105](https://github.com/Jonamarti/DirauGame/issues/105#issuecomment-8123585549), [#14](https://github.com/Jonamarti/DirauGame/issues/14#issuecomment-8123586087), [#15](https://github.com/Jonamarti/DirauGame/issues/15#issuecomment-8123586717), [#17](https://github.com/Jonamarti/DirauGame/issues/17#issuecomment-8123587348), [#162](https://github.com/Jonamarti/DirauGame/issues/162#issuecomment-8123587903). No modificar archivos de esos agentes ni afirmar aprobación por registrar comentarios.

## Máquina de estados candidata

Reusar los tipos de #123a y CommandEnvelope/DomainEvent/recibo comunes cuando estén aprobados. Demanda de prueba u1, emisor c1, receptor c2, mandato y referencia ag1:r1:term1, revisión 1. Los términos permanecen inmutables; una respuesta no los altera. Actor institucional persistente, no gobierno ni nombre visible. Las guardas de autoridad se revalidarán en ejecución, tanto al emitir como al responder, retirar o resolver. La referencia de resolución futura deberá acreditar un resultado del dominio competente.

| Estado previo | Acción y premisa | Estado resultante y decisión |
| --- | --- | --- |
| none | emitir por emisor autorizado, fecha de emisión válida anterior al plazo | issued, sin decisión |
| issued | receptor autorizado, recibido y dentro de plazo, revisión exacta | accepted / rejected / countered, conservar decisión |
| issued | emisor autorizado retira antes del plazo | resolved, outcome withdrawn, sin decisión |
| issued | scheduler autorizado, fecha >= deadline | expired, sin decisión |
| accepted | referencia de cumplimiento aplicado o disputa por incumplimiento | resolved, conservar accept y outcome fulfilled / breached |
| countered | referencia de nueva negociación #123c | resolved, conservar counter y outcome negotiation-transferred |
| rejected / expired | cierre político explícito sin guerra | resolved, conservar decisión previa |
| cualquier otro caso | revisión incorrecta, mandato revocado, estado terminal u orden no permitida | rechazo, sin mutar el testigo anterior |

La retirada directa issued→resolved es una extensión candidata; alternativa: estado withdrawn separado y cierre posterior. No se permite retirar unilateralmente una demanda ya aceptada como si deshiciera obligaciones o derechos: requiere resolución según #123c/#116/#15. Aceptación y cumplimiento son distintos; incumplimiento se referencia a disputa. La contraoferta se tramita como negociación con nueva revisión, no cambia materialmente los términos originales. Resolver no inicia guerra. Los indicadores de autoridad y referencia de resultado son entradas sintéticas; verificar que una referencia no está vacía no equivale a comprobar un recibo real.

## Fecha, recepción y concurrencia

u1 emitido el 15/01/2026 (t2), plazo 22/01/2026 (t3), recepción sintética 16/01. Candidato de vigencia de respuesta [emisión, deadline), condicionada además por recepción efectiva: no se responde antes de recibir; el 21/01 se admite, el 22/01 no, incluso si se recibe ese mismo día. Las fechas intermedias son vectores civiles independientes, no una afirmación de que el reloj semanal ejecute pasos diarios. Expirar en t3, no anticipadamente. Si el mensaje llega tarde, conservar evidencia histórica; no extender por defecto. Alternativa pendiente: incluir todo el día 22 o negociar prórroga explícita desde recepción; cambiaría la aceptación del 22/01, no es la regla del banco. Resolver con #34/#35/#108/#162 antes de integrar, preservando la distinción con vigencia de términos de #123c.

La fecha efectiva de ejecución manda; no reloj del host ni momento del clic. En el oráculo de respuestas simultáneas de la misma fecha se ordena por secuencia entera no negativa; dos secuencias iguales invalidan el lote de prueba; primera respuesta válida cierra la opción para las siguientes. Orden de inserción no altera resultado. En fecha vencida, ni siquiera responder antes del evento expire dentro del mismo lote concede respuesta. Es un comparador de vectores, no una agenda de producto: falta resolver fases de recepción/órdenes/expiración en el mismo instante, pasos civiles exactos, notificación de expiración y política de conflictos. #162 propone clave (instante, fase, secuencia, ID) y no redefine el contrato semanal sin aprobación.

Duplicado exacto se representa por receipt=same y retorna estado sin nuevo efecto incluso tras vencimiento o revocación del mandato; receipt=conflict rechaza. Un nuevo ID para segunda respuesta tras decidir no reabre la demanda. No se compara payload real, ni se restaura un recibo persistido: eso corresponde a #35/#37. Rechazo no muta materia ni consume RNG; el reloj y otras órdenes sí pueden avanzar. La fixture congela testigos de war=false, rights=[], territorialEffects=[], rngDraws=0 durante emisión, aceptación, rechazo, contraoferta, expiración y retirada. No implica que el mundo entero esté quieto ni que se haya ejecutado el motor.

## Utilidad relativa — números sintéticos, no balance

La IA y el jugador deberán usar la misma frontera de autorización y el mismo conjunto de opciones admisibles. Sólo se evalúan alternativas en este banco; no se ejecutan órdenes ni se otorga autoridad por maximizar utilidad. El ejemplo usa costes relativos enteros no negativos en puntos abstractos, no moneda, población ni probabilidad calibrada: valor territorial V, coste de legitimidad L, coste base percibido de resistencia D, alivio aliado A, coste de contraoferta Q y coste percibido atribuible a fuerza F, todos entre 0 y 10000. Credibilidad percibida C en puntos básicos enteros 0..10000 o null. El coste F proviene de un testigo de informe autorizado y recibido, no efectivos reales. Parámetros candidatos, no modelo histórico.

- aceptar: U_a = -(V+L)
- resistir/rechazar: U_r = -max(0,D+floor(F*C/10000)-A), sólo si F y C son conocidos y admisibles.
- contraofertar: U_c = -Q.

Maximizar entre las tres utilidades si todas son conocidas. Productos <=100000000 y sumas <=20000 en el banco; enteros exactos, redondeo hacia abajo antes de sumar, sin RNG ni redondeo de entrada. Normalizar -0 a 0; rechazar entradas inválidas de costes/credibilidad (fracciones, negativos, cadenas, exceso de rango, -0). Alivio aliado no produce ganancia por resistencia; queda truncado a coste cero. En empate, orden fijo counter, accept, reject, no por orden de inserción ni por información oculta. Alternativa de empate aceptando primero cambia el caso -40/-70/-40; resolver con #14/#15. No fijar pesos o priorización estratégica definitiva.

| Escenario | V/L | D/F/C/A | Q | Aceptar / resistir / contraofertar | Decisión |
| --- | --- | --- | ---: | --- | --- |
| Base | 35/5 | 20/50/10000/0 | 50 | -40 / -70 / -50 | aceptar |
| Sólo cambia apoyo aliado | 35/5 | 20/50/10000/50 | 50 | -40 / -20 / -50 | rechazar |
| Contraoferta menos costosa | 35/5 | 20/50/10000/0 | 10 | -40 / -70 / -10 | contraofertar |
| Empate | 35/5 | 20/50/10000/0 | 40 | -40 / -70 / -40 | contraofertar |
| Credibilidad desconocida | 35/5 | 20/50/null/0 | 50 | -40 / null / -50 | sin elección |
| Credibilidad conocida cero | 35/5 | 20/50/0/0 | 50 | -40 / -20 / -50 | rechazar |

Falta de capacidad conocida o credibilidad no significa cero: U_r=null y ninguna elección automática en el banco. Alternativas futuras: intervalos de utilidad, actitud ante incertidumbre, pedir información/negociar; no decidir una política de riesgo por defecto ni congelar el reloj. El planner real puede considerar opciones aún cuando una valoración sea desconocida, pero exige revisión. No asumir que una amenaza sin observación es falsa. Diferenciar cero observado de desconocido y fuerza de credibilidad.

## Conocimiento y reputación

Los testigos de informe validan observador, permiso, fechas de observación y recepción, recepción <= consulta, y vigencia suministrada por #107. Umbral sintético de vigencia 5000 pb inclusivo (4999 no se usa en estimación, 5000 sí). No se calcula antigüedad ni calidad desde WorldState; la fecha de recepción no reinicia vigencia. Informe histórico puede mantenerse en #105/#107, aunque no se use como actual. No confundir vigencia con exactitud o probabilidad. El oráculo recibe también datos inválidos/no recibidos para comprobar el límite; eso no autoriza a entregar esos datos al ReadModel. Los dos mundos sintéticos (fuerza y aliado interno distintos) comparten exactamente la vista autorizada; idénticas utilidades y decisión; una mutación que usa fuerza real falla. La prueba es de la frontera del auxiliar, no una prueba integrada de no interferencia en UI/IA ni de rutas/errores/tiempos.

Reputación: sólo propuesta de evidencia referenciada por informe recibido, observador, sujeto, causa y resultado verificado (fulfilled, breached, withdrawn). Aceptar no acredita cumplimiento. Sin informe recibido, autorización, verificación o con duplicado/conflicto no se emite nueva evidencia. Retirada no presupone valor positivo o negativo; contexto, credibilidad y efecto de reputación pertenecen a #15/#172 y conocimiento #105. Se valida una referencia sintética y flags, no un registro ni la correspondencia causal real entre actor y cumplimiento; validar el responsable concreto y el recibo antes de integrar. No modificar una puntuación de reputación ni publicar información privada.

## Handoff sin conflicto automático

En rejected/expired se puede considerar una orden política posterior distinta, con autoridad revalidada y guardas propias del dominio de conflicto; sólo si #17 está disponible se refiere la orden a su API. Si no está listo, pending-domain sin resultado militar. Sin orden nueva o autoridad, no handoff. issued/accepted no activan esta salida. El resultado refer-only no declara guerra, ni garantiza permiso de combate, ni cambia derechos. La continuación desde un estado ya resuelto y la política de cierre/retirada tras remisión requieren revisión. Reusar #17/#168/#171 y no crear reglas de combate. No ejecutar consecuencias políticas, de población, ocupación o cesión en este corte.

## Evidencia reproducible

Fixture v1, seed 123, reglas ultimatum-oracle-v1. Los auxiliares y testigos son aislados, no implementación de comandos, IA, autoridad, agenda, informes o motor. Reusan las fixtures exactas 123a–c por hash de objeto Git. Entorno local Node v22.16.0, Git 2.47.3. Comandos ejecutados desde la raíz de la copia aislada:

- node --test docs/lab/fixtures/ultimatum-123d.test.mjs: 76/76, exit 0.
- node --test docs/lab/fixtures/*.test.mjs: 211/211, exit 0 (135 anteriores +76 nuevas; directorio contiene sólo las cuatro suites 123a–d), sin fallos, skips ni TODO; repetido tras mutaciones.
- git hash-object docs/lab/fixtures/*.json docs/lab/fixtures/*.mjs: ocho blobs locales cotejados con hashes conocidos de las PR. Nuevos: fixture 63024ae1023352d7a04c3945952a7063d4a99a9e; suite aff720eb291cbf255e9db482fed6de3607137002; ambos coinciden con objetos subidos. Padres sin modificación; no reanclar hashes para ocultar divergencias.

Doce controles negativos independientes: copiar los ocho archivos a un directorio temporal, mutar sólo el elemento indicado y ejecutar node --test ultimatum-123d.test.mjs desde ese directorio. Todos exit 1. Original intacto, regresión repetida 211/211.

| Mutación exacta | Observado | Primer fallo TAP |
| --- | ---: | --- |
| `if(q.date>=u.deadline) return denied;` pasa a > | 73/76 | 11 receive-at-deadline |
| quitar ` || q.received>q.date` | 75/76 | 9 before-receipt |
| quitar ` || q.revision!==f.demand.revision` | 75/76 | 15 stale-revision |
| sustituir `[...w.commands].sort((a,b)=>a[0]-b[0])` por w.commands | 75/76 | 36 first-valid-wins |
| cambiar `const force=perceivedCost(view.forceReport,view);` a perceivedCost(...)??0 | 70/76 | 47 unknown-force |
| quitar ` || report.freshnessBp<p.minFreshnessBp` | 75/76 | 49 stale-report |
| en decisionForWitness sustituir `return utility(world.view);` por `return utility({...world.view,forceReport:{...world.view.forceReport,cost:world.hidden.trueForceCost}});` | 75/76 | 59 equal authorized view |
| usar [accept,reject,counter] como orden fijo en vez de p.tieOrder (cadenas) | 75/76 | 43 tie-counter |
| quitar ` || r.receipt!=='none'` | 74/76 | 67 reputation duplicate |
| quitar ` || !q.newCommand` | 75/76 | 73 conflict handoff: 3 |
| añadir accepted a resultados válidos de reputation | 75/76 | 63 acceptance-not-fulfilment |
| materialWitness.issued.war=true en JSON | 75/76 | 69 demands and responses do not themselves grant rights or start war |

Primer instante divergente cuando hay fecha: recepción en plazo exacto 22/01 (t3) aceptada en lugar de rechazada; respuesta 15/01 (t2) antes de recibir 16/01; decisión simultánea 21/01 altera aceptada por rechazada al ignorar secuencia. Resto: primer test identificado; no ticks ejecutados del motor. El negativo de guerra muta un testigo estático, no una implementación de combate. Los auxiliares no acreditan guardas reales, comprobación de payload, transacción, no interferencia integral o idempotencia persistente.

## Pendientes

git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main falla por DNS (128). Node fijado 24.24.0 no disponible localmente. Sin checkout integral, regresión completa #31, integración con #14/#15/#17/#105/#116/#123c, reloj/agenda, persistencia, replay, Android físico ni calibración. CI-preview no se dispara por PR a test/123c-agreements-cession-preflight; no lanzar workflow manual ni publicar. Las regresiones aisladas no sustituyen las puertas.

Tras aprobación: adaptar al ScenarioFixture/CommandEnvelope/SaveEnvelope comunes; validar emisión, recepción, expiración exacta, revisión y autoridad; persistir respuesta y recibo para reenvío exacto/conflictivo; observar cumplimiento con referencia autorizada; comprobar decisiones de jugador/IA con información equivalente y órdenes reales por #123c; probar la ausencia de efecto material hasta aplicación autorizada y ausencia de guerra hasta transición separada por #17. Guardar durante demanda pendiente, informe en tránsito y respuesta antes de aplicar; comparar ejecución continua/restaurada (cola, RNG, decisiones, efectos, recibos, eventos) y registrar primera divergencia. Repetir regresiones, medir y revisar según #31. No marcar ninguna casilla aprobada, no fusionar/cerrar ni avanzar 123e.
