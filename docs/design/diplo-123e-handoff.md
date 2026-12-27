# 123e · LAB DIPLO, handoff y QA — preparación aislada

> **Candidato consolidado — correcciones de auditoría, 27/12/2026.** Este corte conserva trazabilidad de la PR #193. A-06/A-07: la variante nueva diplo-utility-evidence es sólo evaluación de utilidad y testigo de admisión de intención de contacto, no emisión de respuesta a u1. Su ventana sintética es [t2,t5). Antes de t4 existen referencias autorizadas al informe conocido known-prior-force (observado t1, recibido t2, coste 50) en ambas vistas; reportRefs representa las referencias usadas en la estimación, no deltas vacíos. En t4 llegan informes distintos observados t3, coste 50 y 0 respectivamente, y se consultan vectores de 123d que producen aceptar/rechazar sin variar apoyo aliado, credibilidad ni otros costes. Cada fila debe identificar el vector exacto, su contexto y fechas. La admisión pública debe ser queued en ambas trazas, no sólo idéntica; causa interna común no es información permitida. Primera divergencia t4/decision. Se conservan los cinco subbancos, checkpoint simbólico, comparador y siete casos futuros not-exercised. Fixture v2 y manifiesto de ocho hashes actualizados tras las correcciones explícitas; 38 comprobaciones nuevas de esta suite y 262 acumuladas en V8 (38 es el total de la suite, no incremento). Los resultados 36/247 del corte #193 son históricos y las frases de su descripción v1 sobre reportRefs vacíos/ally-only-reject quedan sustituidas por esta nota. Ver [correcciones y evidencia nueva](diplo-123-audit-corrections.md). No se aprueba ninguna regla, puerta o casilla.

## Registro histórico de la entrega #193


Refs #123, #115, #1, #56, #31 y AGENTS.md. Estado P0/P6: **preflight-only**, G0 activa. No implementación de producto, aprobación de puerta ni cierre de casillas. Base inmediata #190: 7d94083d3e8bfa52b69371c5e9c8c5e4b1ab6722; main observada: 6fe4659f7046eb05ab29d89a87233ae1c59869c6 (#152 integrada, no aprueba los contratos). Rama apilada, sin modificar #157/#182/#186/#190. [Declaración de tres archivos previa a edición](https://github.com/Jonamarti/DirauGame/issues/123#issuecomment-8123755822). Revisadas las rutas de 47 PR al inicio y #192 al publicar (48 consultadas), sin solape. No se altera main ni se importa una rama de otro agente.

## Alcance de LAB DIPLO

Fixture diplo-123e.cases.json, v1, seed 123, reglas diplo-handoff-v1. Verificador diplo-123e.test.mjs. Referencias por hash de objeto Git de los ocho archivos fixture/test de 123a–d; no duplicar sus algoritmos ni reanclar hashes para ocultar divergencias. Los cinco escenarios son subbancos independientes, NO una campaña común: las celdas A/B/C y los actores de cada caso tienen alcance local (a1/a2 de 123b no se convierten en IDs nuevos de c1/c2 de 123a). Los casos de contacto y no interferencia son testigos adicionales. Los registros y la representación de instantáneas son datos de aserción, no tipos ni un SaveEnvelope de producto. No se introduce runner LAB ni motor paralelo.

| Escenario | Entradas y resultado esperado | Evidencia aislada |
| --- | --- | --- |
| Uso estacional y disputa | B: 0 residentes permanentes, dos usuarios estacionales [t1,t3), reclamación de C2, sin control exclusivo implícito. Recuentos activos t0..t4: 0/2/2/0/0. Control de A1 en A no colorea P completa; rivales a menos del margen disputan, margen exacto no. | Contraste con fixture 116a fijada (ver abajo) y oráculos 123b. |
| Enclave consentido | ag1:r1 en B, dos términos y una contraprestación común; aceptar no aplica. Aplicación explícita t2, permiso fundacional t3, no t6; no permiso militar automático. Impago o nueva orden de revisión aplicada: cero efectos. | Aserciones de testigos 123a/c, límites civiles y fines explícitos. |
| Intrusión/contacto | Orden públicamente en cola t2; encuentro material t3 y acceso fundacional denegado; disputa causal del encuentro, no registro de Settlement, soberanía ni guerra. Informe observado t3, recibido t4 sólo por C1, sin ID de contacto/disputa interno. | Comparación de tres vistas y destinatario no autorizado; no ejecución de encuentro o notificación. |
| Ultimátum | Costes relativos sintéticos aceptar/resistir/contraofertar: -40/-70/-50 → aceptar; -40/-20/-50 con apoyo aliado → rechazar; -40/-70/-10 → contraofertar. Emisión no cambia guerra, derechos ni RNG. #17 no listo: sólo handoff pendiente. | Comparación con oráculos 123d y regresión de su auxiliar. |
| Cesión sin traslado | C1→C2 en A; exactamente 80 residentes A, 100 totales; conservar cohortes, afiliación, cultura, ciudadanía y ubicación, ningún evento de movimiento. | Comparación con antes/después de 123a, más regresión 123c para historial, traslado separado e impago. |

Se consultó #116a (PR #126, 889427bd71707a30eb98d4393203d7cd91aeed03), territory-116a.json blob 4d8813755558c2d4aea25da8d4295b757f1a1f74: las dos presencias y usos estacionales son [08/01,22/01), recuentos 0/2/2/0/0; 80/0/20 residentes, 100 totales. No copiar el registro ni ejecutar esa rama. El manifiesto de 123e fija la referencia y el vector; sólo se verificó manualmente el contenido remoto de este candidato, no su suite ni integración. Un resultado sin presencia activa no prueba vacío ni ausencia de reclamación.

Unidades y fronteras heredadas: fechas civiles de #34, ventanas semiabiertas [from,until), personas y bienes enteros en sus unidades de dominio, influencia y credibilidad en puntos básicos enteros. Redondeos y límites de utilidad/influencia quedan documentados en 123b/d; no se agregan coeficientes. El vector de contacto t3→t4 es retardo sintético, no ETA universal. Los testigos de fundación asumen las demás guardas preparadas, no certifican autoridad, inventarios, trabajo ni registro. La orden denegada por sí sola no crea una disputa: el encuentro/intrusión real es premisa independiente.

## No interferencia y protocolo de guardado/replay

El banco compara dos trazas públicas suministradas con mundos ocultos distintos. En t2/t3, admisión, informes, utilidades y decisión idénticos; en t4 se recibe un informe autorizado distinto, y el primer campo diferente ordenado es decision. Ninguna referencia interna se expone. Las utilidades de los dos resultados son las de 123d; la segunda variante usa el caso de alivio aliado. Es un testigo de la frontera y de la primera divergencia, no un cálculo del cambio de informe ni una ejecución de IA/observaciones. La recepción y el contenido causal de cada informe deberán acreditarse en #105/#108/#113 y #14/#124. Probar igualdad real de opciones, órdenes, errores, rutas, costes, tiempos y eventos públicos bajo igual conocimiento antes de recepción. No confundir las dos trazas de datos con una partida reproducida.

Checkpoint de QA t0: oferta pendiente, revisión 1, cola accept-r1 y apply-r1, sin recibos, efectos ni consumo RNG. Testigos independientes de sufijo continuo/restaurado t1 (aceptación, aún sin derechos/pago) y t2 (una aplicación, dos permisos, un pago, dos recibos en total, cola vacía). El test serializa/deserializa JSON del checkpoint de QA y compara los dos sufijos suministrados. No guarda una partida, no llama a #37 ni genera el sufijo con el motor. La etiqueta de RNG es un testigo simbólico, no el estado RNG real. El campo replay.status sigue not-exercised.

Comparador de QA: validar ticks enteros consecutivos, longitud y comienzo de ambas trazas; primera divergencia por tick y ruta de campo. Orden de claves de objeto no importa, orden de arrays sí; no ordenar eventos ni recibos para ocultar defectos. Se prueban cola, recibos, eventos, pagos, RNG y truncado. No es una serialización canónica del mundo ni prueba general de esquema/IDs.

Protocolo futuro (todos los pasos pendientes de ejecución real):

1. Adaptar los cinco escenarios a ScenarioFixture/CommandEnvelope de #35/#38 y SaveEnvelope de #37, con versión, semilla, parámetros, fecha/fase, orden estable, guardas reales y referencias a los dueños. No duplicar registros ni crear otro runner. Los escenarios deben compartir contrato de mundo cuando esté acordado, no mezclar los IDs locales de estos subbancos sin migración explícita.
2. Ejecutar por el núcleo headless con las fases de #115/#34/#35 aprobadas: negociar y aplicar sólo en transacción material preparada; llegada/encuentro, autorización de construcción y revalidación a cada paso, efectos de control después de sus entradas, observaciones y publicación sólo en fase autorizada. #162 propone agenda multirresolución, no sustituye al reloj semanal sin acuerdo; comprobar plazo exacto y empate en secuencia.
3. Guardar y restaurar por #37 en cuatro fronteras: oferta pendiente; aceptación antes de aplicación; informe en tránsito; respuesta de ultimátum antes de resolución. Comparar ejecución continua y restaurada por cada tick/fase, mundo completo, versiones, conocimiento, agenda/cola, recibos, eventos, reservas/ledger y estado RNG. Repetir comandos exactos y conflictivos, nuevo ID para revisión ya aplicada, informe repetido, guardado inválido sin pisar el último válido. Identificar primer instante y campo divergente, esperado/observado y SHA, no sólo hash final.
4. Ejecutar dos mundos equivalentes en conocimiento con fuerza/título ocultos distintos; misma decisión y admisión antes del informe; variante de recepción autorizada en t4 cambia la opción. Comparar también jugador e IA para el mismo actor/mandato, no filtrar información por validación pública. Mantener el rechazo material separado de información recibida.
5. Contrastar cesión y aplicación real con #116/#46/#119/#121; conservar personas, identidades, derechos y saldos donde no haya efecto explícito. Rechazo de autoridad, impago, guardas incompatibles y fallo de última preparación sin cambios parciales/RNG. Repetir las mutaciones requeridas contra el motor cuando exista: alterar cultura al ceder, iniciar guerra al emitir demanda, autorizar construcción vencida y filtrar fuerza oculta. Repetir toda la regresión #31 y medir dispositivo real cuando corresponda.

## Handoff de responsabilidades y decisiones abiertas

| Dueño | Entrada/salida candidata y límite |
| --- | --- |
| #116 | Recibe términos de revisión aceptada, autoridad, celda/propósito, fecha y referencia a obligación preparada. Valida y aplica títulos/derechos/control mediante orquestador; recibo material interno. Sólo #116 responde territorialAccess. No confundir aceptación, uso, control, ocupación o soberanía. |
| #119/#121/#41 | Preparar y confirmar contraprestación con unidad mínima y recibos del ledger; 2 kg fish catálogo v1 en 123a, reserva propia del acuerdo, no hold-a de otra orden. Un recibo/effect por obligación compartida; no pago ni stock duplicado. Fin comercial no retira tierras sin término explícito. |
| #118/#117 | Contacto/espera y construcción por derecho material, no por Agreement.accepted. #152 integrada, #191 candidata. No duplicar registro FoundationProject, cohortes, stock o Settlement. |
| #105/#107/#108/#109 | Proyectar hechos por autorización/observación/recepción, sin causas, IDs ni conteos privilegiados. Informes y su vigencia no equivalen a verdad. Transmisión conserva cola y referencias, sin publicar antes de recepción. |
| #124/#14 | Ofertas y opciones filtradas, misma autoridad que jugador, sin WorldState omnisciente. Utilidad de 123d es banco, no política de IA definitiva. |
| #15/#172 | Compromisos, relaciones y reputación por evidencia observada, no segundo ledger de tratados. |
| #17/#19/#25/#46/#18 | Conflicto sólo por transición separada autorizada, autonomía/competencias y desplazamientos/identidades por dueños. No iniciar guerra al emitir/expirar ni desplazar por ceder. |
| #34–#40/#162 | Agenda, comandos, RNG, guardado, LAB y traza comunes. El comparador sólo es local al test. |

Coordinación publicada y comprobada, sin respuesta específica de aprobación a este handoff: [#116](https://github.com/Jonamarti/DirauGame/issues/116#issuecomment-8123759443), [#105](https://github.com/Jonamarti/DirauGame/issues/105#issuecomment-8123760141), [#108](https://github.com/Jonamarti/DirauGame/issues/108#issuecomment-8123760776), [#124](https://github.com/Jonamarti/DirauGame/issues/124#issuecomment-8123761397), [#118](https://github.com/Jonamarti/DirauGame/issues/118#issuecomment-8123761987), [#17](https://github.com/Jonamarti/DirauGame/issues/17#issuecomment-8123762605), [#119](https://github.com/Jonamarti/DirauGame/issues/119#issuecomment-8123777438), [#121](https://github.com/Jonamarti/DirauGame/issues/121#issuecomment-8123778033).

Antes de implementación siguen abiertas las decisiones de #157/#182/#186/#190: vacío/conflictos de finalidades y resolución de registros, autoridad/recibo y atomicidad multidominio, fuentes/coste/decadencia y margen de control, revocación tras aceptación, obligaciones diferidas, precedencia y frontera de plazo/recepción, empate y política de incertidumbre, calibración e integración. Alternativas y salidas numéricas constan en cada corte. No resolverlas por agregar este manifiesto.

## Evidencia reproducible de esta entrega

Node v22.16.0, Git 2.47.3, ejecución local en copia aislada con los ocho blobs exactos de las cuatro PR anteriores; no checkout completo. Comandos desde la raíz de la copia:

- node --test docs/lab/fixtures/diplo-123e.test.mjs → 36/36, exit 0.
- node --test docs/lab/fixtures/*.test.mjs → 247/247, exit 0 (38+45+52+76+36; sólo las cinco suites 123a–e en la copia); sin fallos, skips ni TODO, repetido tras mutaciones.
- git hash-object docs/lab/fixtures/* → los ocho padres coinciden con el manifiesto y nuevos blobs 540996caeb842bc6e5bf8e87d2c38679cb811adc (fixture) y 9d581cd7c224efe2f3388d31e68a9b387564590b (test), cotejados con GitHub.
- git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main → exit 128, Could not resolve host. Node fijado 24.24.0 ausente. CI-preview no se dispara por PR apilada a test/123d-ultimatum-preflight; no workflow manual. No checkout integral ni regresión global #31, motor, persistencia/replay, medición física o calibración.

Doce controles negativos reales independientes: copiar los diez archivos de fixture/test a un directorio temporal por mutación, modificar sólo el elemento indicado y ejecutar node --test diplo-123e.test.mjs desde ese directorio. Todos exit 1. Se conservó original y se repitió la regresión de 247 pruebas.

| Mutación exacta | Observado | Primer fallo TAP / instante |
| --- | ---: | --- |
| w.tick<s.untilTick pasa a <= | 35/36 | 6 seasonal boundary: t3 |
| a.dates[w.tick]<term.until pasa a <= | 35/36 | 12 enclave foundation witness: t6 |
| cession.residents[0].cultureId = culture2 | 35/36 | 25 cession preserves all residents, affiliations, culture and citizenship |
| ultimatum.issuedEffects.war = true | 35/36 | 23 issue never starts war or grants territory |
| contact.receivedTick = 3 | 33/36 | 16 contact publication: t3 |
| nonInterference.traces[1][1].decision = reject | 35/36 | 26 hidden worlds differ; primera diferencia t3 en vez de t4 |
| nonInterference.traces[1][2].reportRefs = [internal-owner-b] | 35/36 | 26 hidden worlds differ; ID interno en t4 |
| replay.checkpoint.queue = [] | 35/36 | 27 pending negotiation checkpoint; t0 |
| replay.restoredWitness[1].rng = different | 35/36 | 28 supplied continuous/restored witnesses agree; t2 rng |
| replay.restoredWitness[1].paid = [ob1,ob1] | 35/36 | 28; t2 paid.length |
| replay.restoredWitness[1].events = [applied-r1,accepted-r1] | 35/36 | 28; t2 events[0] |
| replay.status = passed | 35/36 | 27 pending negotiation checkpoint |

Los negativos cultura/war alteran testigos estáticos y los demás son mutaciones del verificador o datos; no pruebas mutadas de un motor. Las pruebas nuevas de comparador localizan cinco divergencias sintéticas t2 (rng, queue.length, receipts[0], events[0], paid.length) y rechazan secuencias truncadas/duplicadas/discontinuas. No se simula el tiempo ni se declara un tick divergente real de producto. Los siete campos futureExecution quedan not-exercised.

## Estado de cadena

| Corte | PR | Evidencia aislada repetida en esta entrega |
| --- | --- | ---: |
| 123a | #157 | 38 |
| 123b | #182 | 45 |
| 123c | #186 | 52 |
| 123d | #190 | 76 |
| 123e | nueva PR apilada sobre #190 | 36 |
| Total | cadena de preparación, no integración | 247 |

Las cinco casillas tienen preparación para revisión; **ninguna está aprobada por esta entrega**. No fusionar, cerrar, marcar casillas, publicar o modificar main. Tras aprobación de contratos y puertas, ejecutar el protocolo real y registrar resultados con SHA en #123/#31.
