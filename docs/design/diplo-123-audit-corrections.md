# 123 · Consolidación experimental y correcciones A-01–A-07

**Estado: preflight-only, revisión requerida.** Refs #123, #115, #1, #56, #31, AGENTS.md. G0 activa. Corrección autorizada tras [auditoría transversal](https://github.com/Jonamarti/DirauGame/issues/123#issuecomment-8124030658); [declaración previa de alcance](https://github.com/Jonamarti/DirauGame/issues/123#issuecomment-8124246018). Sin motor, módulos vacíos, publicación, modificación de main, aprobación de contratos/puertas o cierre. Candidato nuevo test/123-audit-corrections directamente sobre main 721cfcf335328fa09d2a70c882accefa08475f96, tree 3a9e7558174f4e7b8090e429e93842baedc9480c. #152/#191 integradas como preparación, no como aprobación. CI de esa base [52130764716](https://github.com/Jonamarti/DirauGame/actions/runs/52130764716) verde; no acredita DIPLO. Se leyeron los nuevos #194/#195/#196/#197 y sus rutas; no solapes ajenos. Cincuenta y dos PR abiertas al último control; la cadena propia comparte intencionadamente los 15 paths, sin modificar sus ramas. Una sola PR nueva con 16 archivos añadidos sobre main: los quince de los cinco cortes y este documento. No importar código ni fixtures de otras ramas.

## Trazabilidad

Histórico inalterado de cinco PR borrador, base común b56a1930d3928a318f724306ed3e27e60bfc4a6b:

| Corte | PR | Head histórico | Comprobaciones históricas | Candidato corregido V8 |
| --- | --- | --- | ---: | ---: |
| 123a | #157 | 6dfd24d5c9305f0a2531a8a118def8d42ff7dd0d | 38 | 40 |
| 123b | #182 | 474245b075179d480823baa60284284f48c9c22a | 45 | 47 |
| 123c | #186 | 167f841eb15248ae59286e86302474faa26d4e18 | 52 | 54 |
| 123d | #190 | 7d94083d3e8bfa52b69371c5e9c8c5e4b1ab6722 | 76 | 83 |
| 123e | #193 | caa9bedd666b3f83e6627f5705b11ba8067db840 | 36 | 38 |
| Total | | | 247 | 262 |

Los cinco documentos conservan el registro histórico de cada entrega con una nota de corrección que sustituye únicamente la parte afectada. Las reglas no aprobadas siguen sin aprobar. No atribuir al candidato corregido las ejecuciones nativas históricas de otros SHA. Se consolida mediante un único commit de archivos sobre main, no merge/squash de las cinco ramas originales. Las PR originales se mantienen como evidencia; no fusionarlas además del consolidado. Su disposición futura requiere autorización.

## Correcciones y criterios

| ID | Cambio mínimo de oráculo/fixture | Positivo / negativo y frontera |
| --- | --- | --- |
| A-01 | Pertenencia propia de GoodId al catálogo, unidad de cadena explícita y no vacía | fish/kg 2 conserva válido; unlisted+undefined, unidad ausente y clave heredada constructor denegados |
| A-02 | Validar ambos extremos antes de tratar null o ruta vacía | a→a vacía = 0; a→b vacía = null; fuera→fuera vacía y extremos inválidos (incluido null) se rechazan con aserción. No crear grafo ni política de permiso |
| A-03 | Sólo revisión suministrada (r1), orden de esa revisión y firmas; además distinguir vencimiento de obligación | r0/r2/r99 no inventan términos; aplicación t2 válida; t5 sin política tardía, desconocida o denegada no se acredita; t5 con allowed-witness y ready sí; impago o t6 no |
| A-04 | Referencia opaca identificada y autorizada por premisa, observador/sujeto/área/tema, fecha/vigencia | informe conocido de c1 en known-b para c2 mantiene -40/-70/-50; ref vacía/ausente/ajena, lista ambigua, sujeto/área/tema ajeno producen -40/null/-50 y ninguna elección |
| A-05 | ID de evidencia y causa pertinente; resolución correlacionada con hecho suministrado, estado/decisión/resultado, demanda y términos | evidencia fulfilled de known-u1 válida; id vacío, espacio, ausente, causa ajena denegados; applied-ag1-r1 para fulfilled de la demanda ag1:r1:term1 válido como testigo, recibo ajeno o de distinto resultado no |
| A-06 | Validar vocabulario/admisión pública, además de igualdad de trazas | queued válido; la misma causa interna en ambas trazas antes de recepción falla aunque su igualdad no se rompa |
| A-07 | Evidencia previa explícita y nuevo informe causal, variantes independientes de u1 | t2/t3 ambas usan known-prior-force (coste 50) → aceptar; t4 reciben informes observados t3, coste 50 frente a 0 → aceptar/rechazar; mismos factores restantes. Cada fila referencia vector exacto y contexto autorizado. La primera divergencia sigue t4/decision. Ventana separada [t2,t5), utilidad-only, no orden de respuesta real. Ausencia de ref previa, vector ajeno o fecha fuera de ventana fallan |

A-03: la política de mora no se fija. El banco anterior permitía t5 con obligación ready pese a due=t2; ahora sólo la variante explícita allowed-witness permite esa expectativa. Una política estricta, o ausencia de decisión, no la permite. #119/#121/#41 deben decidir cuándo está preparada y autorizada una liquidación tardía; no inferirlo de la mera vigencia del permiso. Ni pago ni reserva ni título real se confirman. Las firmas de r2 no están modeladas; no aceptar una revisión nueva con los términos de r1.

A-04/A-05: autorización, referencia y ámbito son premisas proporcionadas por los dueños, no un registro paralelo ni verificación criptográfica de recibos. Los hechos de resolución tienen correspondencia sintética con demanda inmutable, tipo de resultado y estado; cumplir term1 no implica ratificar term2 ni transferir derechos extra. El cálculo de vigencia de informe y la autenticidad/causalidad reales pertenecen a #105/#107/#108, #35 y #15/#123c/#116. Mantener unknown distinto de cero.

A-07: ambos mundos de este vector muestran inicialmente el mismo informe previo autorizado, no ausencia de conocimiento. En el caso de prueba el nuevo informe acredita coste de fuerza 50 o 0; se suministra como dato, no se computa verdad oculta ni se asume exactitud general del informe. Los dos mundos ocultos se distinguen en fuerza y titular interno, las demás entradas autorizadas se mantienen. El receptor c2 dispone del informe observado t1 y recibido t2; la variante usa actor/área/tema de los vectores 123d. No usa u1 vencido t3 para justificar una respuesta t4. La admisión es un testigo independiente de intención de contacto, no resultado de una orden diplomática ejecutada. Los cinco escenarios de LAB DIPLO siguen independientes; no se mezclan identidades ni se crea un segundo runner. Las variantes de tres respuestas históricas conservan los costes de 123d (incluido apoyo aliado); la variante nueva de no interferencia cambia sólo fuerza percibida.

## Evidencia de ejecución

1. Recuperación por conector de los diez archivos de fixture/test del SHA histórico final; cálculo independiente SHA-1 de objeto Git sobre UTF-8 (prefijo blob, longitud en bytes y NUL). Diez hashes originales exactos; baseline de 247 funciones de prueba sin fallos.
2. **Pruebas primero (red):** se añadieron los casos A-01..A-07 sobre copias de los auxiliares anteriores, antes de cambiar sus guardas. Resultados de evaluación independiente V8 (no TAP nativo):

| Suite | Pasan | Fallan esperadas |
| --- | ---: | --- |
| 123a | 38 | 2: unknown goods with missing unit; inherited catalogue keys |
| 123b | 46 | 1: invalid endpoints |
| 123c | 52 | 2: matching command/state revisions; late settlement policy |
| 123d | 76 | 3: force report scope; evidence ID/cause; resolution correlation |
| 123e | 36 | 2: A-07 prior/received evidence y manifiesto padre (las pruebas padre ya cambiaron deliberadamente) |

Al mutar las dos admisiones anteriores a t4 con la misma causa interna, A-06 falla también en red. No considerar el fallo esperado de manifiesto como una vulnerabilidad o un test nuevo del motor.

3. **Green:** tras cambios y actualización explícita de hashes, 40+47+54+83+38 = 262/262, sin fallos. Las quince comprobaciones añadidas (11 tests nuevos agrupados y cuatro vectores de utilidad) amplían, no sustituyen por expectativas permisivas, las 247 anteriores. Los tests previos de 123e sobre no interferencia se adaptan a evidencia causal; se preserva el primer tick/campo y el contraste de mundos. Los casos con fuente desconocida siguen pasando sus expectativas de incertidumbre.

4. **Mutaciones adicionales** independientes sólo sobre JSON v2 de 123e, conservando los otros nueve archivos:

| Mutación | Esperado | Observado / primer fallo |
| --- | --- | --- |
| admission='denied: undisclosed-territorial-cause' en ambas trazas t2/t3 | detectar incluso igualdad | 37/38; A-06 public admission |
| reportRefs=[] en ambas trazas t2/t3 | no fingir informe previo | 36/38; hidden worlds differ; también A-07 |
| utilityCase del mundo B t4 = diplo-received-a-t4 | rechazar evidencia ajena al resultado | 37/38; A-07 |
| demandWindow.untilTick=4 | no evaluar fuera de ventana del vector | 37/38; A-07 |

No se mutó el motor. Los primeros puntos sintéticos afectados son t2 para admisión/ref previa y t4 para vector/ventana. Las otras pruebas negativas A-01..05 son los contraejemplos de red que pasan al rechazar/limitar correctamente. No sumar estas cuatro mutaciones con 45 históricas como si fueran una única campaña mutada actual.

Método de evaluación usado aquí: se recuperó el contenido exacto por conector y se ejecutaron los cuerpos de las cinco suites en un arnés efímero V8, sustituyendo imports Node e import.meta.url por readFileSync en memoria, callbacks test sincrónicos, asserts de igualdad/throws, SHA1, URL y clonación estructural para los datos JSON. El hash SHA1 pasó un vector conocido. No es node:test nativo ni CI, no instala módulos, no se incluye un nuevo runner en el repositorio. Los diez contenidos corregidos/reutilizados se cotejan con los hashes siguientes; los ocho blobs nuevos fueron creados sólo tras green y negativos. El orden de arrays se conserva. No se afirma replay, atomicidad, no interferencia integrada, motor, persistencia, calibración ni ejecución cruzada de otras ramas.

Entorno local comprobado: node --version = v22.16.0, git --version = 2.47.3; git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main falla por resolución DNS. No se obtuvo checkout nativo del candidato ni Node fijado v24.24.0. No se ejecutó suite nativa de estos SHA ni regresión global #31. Protocolo reproducible pendiente, sobre checkout exacto del candidato con Node fijado:

```sh
node --test docs/lab/fixtures/agreement-123a.test.mjs docs/lab/fixtures/control-123b.test.mjs docs/lab/fixtures/agreement-123c.test.mjs docs/lab/fixtures/ultimatum-123d.test.mjs docs/lab/fixtures/diplo-123e.test.mjs
git hash-object docs/lab/fixtures/agreement-123a.json docs/lab/fixtures/agreement-123a.test.mjs docs/lab/fixtures/control-123b.cases.json docs/lab/fixtures/control-123b.test.mjs docs/lab/fixtures/agreement-123c.cases.json docs/lab/fixtures/agreement-123c.test.mjs docs/lab/fixtures/ultimatum-123d.cases.json docs/lab/fixtures/ultimatum-123d.test.mjs docs/lab/fixtures/diplo-123e.cases.json docs/lab/fixtures/diplo-123e.test.mjs
```

No usar glob de todas las suites para atribuir pruebas ajenas a #123. Esperado 262 tests nativos sin fallos y hashes exactos; no marcar ejecutado hasta disponer de evidencia. Repetir regresiones de #116/#118/#119/#121 cuando se autorice candidato compatible y #31; no introducir ni arrancar workflow manual. El workflow CI-preview existente se dispara automáticamente en PR hacia main y verifica empaquetador/navegador; no incluye la suite DIPLO ni acredita G1. Pages queda excluida por evento PR; no cambiar permisos.

## Hashes y manifiesto

| Archivo en docs/lab/fixtures | Git blob histórico | Git blob corregido |
| --- | --- | --- |
| agreement-123a.json | f3a9cf6a8a31904288e4d4c2f35b45ef8be0fed8 | f3a9cf6a8a31904288e4d4c2f35b45ef8be0fed8 |
| agreement-123a.test.mjs | bdbc79eccc949e7d82c30af9415368e56ff6e174 | db459c3229d61f305b83dc3c4db7e1b1a4241518 |
| control-123b.cases.json | adf25282b4cc4fbfdfc57234a30568c567ed05a5 | adf25282b4cc4fbfdfc57234a30568c567ed05a5 |
| control-123b.test.mjs | 9b1d314643706b388dd22869c7df4585af0b2791 | 1eb9f724e26310299cc2e6e53b821518872f7e8b |
| agreement-123c.cases.json | 26aa8681447ecf14a665e97c1278b8d7a1879ff9 | 9eb3c9199693e0d6d9813de495dc4de2d0702e2f |
| agreement-123c.test.mjs | 4ecda6a47873cf25b52aa6ad067955502974112c | 85abd9e11bf257dd1fb06815c75b59e69532f232 |
| ultimatum-123d.cases.json | 63024ae1023352d7a04c3945952a7063d4a99a9e | ce689feeff2459c219ef06bbca3e9db38e78b9df |
| ultimatum-123d.test.mjs | aff720eb291cbf255e9db482fed6de3607137002 | 7aa4a1c64bd62007763ca4d9668355a51d7f7885 |
| diplo-123e.cases.json | 540996caeb842bc6e5bf8e87d2c38679cb811adc | 6d59bec72514b905ae8791b407182186a7ef59f0 |
| diplo-123e.test.mjs | 9d581cd7c224efe2f3388d31e68a9b387564590b | cdf627760d5793ad962945e5b767a0052084b263 |

A/B JSON v1 intactos, C/D/E JSON v2; seed 123 conservada. 123d actualiza hash de C; 123e fija los ocho padres nuevos/inalterados. Las dos fixtures originales intactas y ocho blobs corregidos reproducen exactamente los hashes calculados. No ocultar red por reanclar hashes: la actualización sólo sucede después de registrar los contraejemplos y cambios deliberados.

## Coordinación y decisiones no aprobadas

- [#116](https://github.com/Jonamarti/DirauGame/issues/116#issuecomment-8124261067): titularidad/registro/autoridad material; ruta física y acceso pertenecen a #148/#120/#116. No fijar vacío, matriz de finalidades, asignación multi-origen ni parámetros de control.
- [#121](https://github.com/Jonamarti/DirauGame/issues/121#issuecomment-8124261709), #119/#41: mora explícita como premisa sintética; no adoptar política de expiración/retorno/liquidación de #194/#195 por leerlas. Se mantiene una obligación compartida, sin duplicar ledger.
- [#105](https://github.com/Jonamarti/DirauGame/issues/105#issuecomment-8124262391) y #108/#124/#14: contexto de informe, valor previo autorizado y recepción; no IA omnisciente ni nueva proyección. #117c usa otro retardo independiente.
- [#15](https://github.com/Jonamarti/DirauGame/issues/15#issuecomment-8124263085), #172/#17/#123c: evidencia causal, revisión, mandato y resolución; sin reputación omnisciente ni guerra por emisión/expiración. #118/#46/#19/#25 mantienen responsabilidades. No se afirma conformidad por registrar comentarios.

Pendientes que no se convierten en reglas aprobadas: capacidad administrativa asignada realmente enlazada a cada celda, autoridad y atomicidad interdominio, política de mora y revocación, términos exigidos y efecto de cumplimiento real, calendario/recepción simultánea y credibilidad, calibración, persistencia/replay, no interferencia integrada y dispositivo. El banco de QA no acredita ejecución de esos dominios: los siete futureExecution permanecen not-exercised.

**Revisión requerida antes de consolidar en main:** comprobar SHA/base y diff exactos, ejecutar suites nativas con versión fijada, regresión aplicable y revisar dependencias y reglas. Las correcciones cierran los contraejemplos de los auxiliares, no los criterios de aceptación de #123. No fusionar, cerrar ni marcar casillas; no publicar.