# 123c · Acuerdos y cesiones — preparación aislada

> **Candidato consolidado — correcciones de auditoría, 27/12/2026.** Este corte conserva trazabilidad de la PR #186. A-03: el oráculo de aplicación sólo dispone de términos y firmas de r1. Debe exigir revisión real de la fixture y coincidencia de la orden; r0/r2/r99 no son aplicables aunque los dos números coincidan. La fecha due de ob1 (t2) y [t2,t6) de los términos son fronteras independientes: después de due sólo el testigo de liquidación tardía explícitamente permitida por el dominio (lateSettlement=allowed-witness), junto con obligación ready, conserva la variante positiva t5. Ausencia de esa premisa o denied-witness rechaza en el banco; t6 sigue denegado. No se decide política de mora ni se acredita pago real. Fixture v2, 54 comprobaciones en V8. La evidencia de v1 se conserva como histórica. Ver [correcciones y evidencia nueva](diplo-123-audit-corrections.md). No se aprueba ninguna regla, puerta o casilla.

## Registro histórico de la entrega #186


Refs #123, #115, #1, #56, #31, AGENTS.md. Estado P0/P6: sólo propuesta, oráculos y testigos. G0 activa, puertas y dependencias sin aprobar. Base inmediata #182: 474245b075179d480823baa60284284f48c9c22a; #157: 6dfd24d5c9305f0a2531a8a118def8d42ff7dd0d; main observado 568fcc0fa585a98b06f7041cf9f6018583c2c589. Rama apilada sin modificar #182/#157. Declaración previa [#123](https://github.com/Jonamarti/DirauGame/issues/123#issuecomment-8123394361). Se comprobaron las rutas de 40 PR abiertas al iniciar (la declaración decía 39; se corrige el recuento), más #184 al publicar, sin solapes. Sólo los tres archivos nuevos declarados.

## Propiedad y dependencias

- #123a define Agreement/Term y separa consentimiento, aplicación y observación. #123b separa influencia/control de soberanía. Reutilizar sus fixtures exactas, no copiar ni modificar registros.
- #116 (#126/#135–#137) posee títulos, usos, control y autorización material. Cierre/alta de título del banco coincide con propuesta de #137, no aprueba su representación. #11 posee celdas, #33 identidad institucional. #118 (#152) consume autorización material a cada paso de construcción y al registrar Settlement; un acuerdo aceptado no basta. #117/#105/#108 poseen informes y publicación, #14 IA.
- #119 (#139/#141/#154/#155) posee catálogo, lotes, stock y reservas; #121 (#151/#161/#177/#180) liquidación y obligaciones, #41/#42 caja/fiscalidad; #120 tránsito. Una reserva no es pago. Reusar referencias de obligación y recibos, no otro ledger. #15 negocia relaciones, #172 pacto/confederación; no un segundo registro de tratados.
- #46 mantiene cohortes disjuntas, #25 movimientos, #18 identidad/cultura, #19 competencias y #17/#171 resultados de conflicto y consecuencias sociales. Ni cesión ni final de comercio son orden de evacuación. No implementar guerra, anexión por ocupación, traslado forzoso, naturalización ni colonización.
- Coordinación registrada en #116 ([8123395067](https://github.com/Jonamarti/DirauGame/issues/116#issuecomment-8123395067)), #119 ([8123395716](https://github.com/Jonamarti/DirauGame/issues/119#issuecomment-8123395716)), #121 ([8123396348](https://github.com/Jonamarti/DirauGame/issues/121#issuecomment-8123396348)) y #118 ([8123396925](https://github.com/Jonamarti/DirauGame/issues/118#issuecomment-8123396925)). No afirmar consenso ni aprobar interfaces.

## Propuesta de contrato y fronteras temporales

Usar futuro CommandEnvelope/DomainEvent/recibo de #35; IDs opacos, revisión entera positiva e inmutable, autoridad institucional revalidada, fechas civiles #34; no reloj real. El banco tiene dos partes, c1/c2. Cada oferta conserva su revisión, términos, consentimientos y fecha límite. La propuesta incluye la firma del proponente como premisa sintética; aceptar exige la otra firma válida de la revisión exacta. La contraoferta referencia revisión vigente, crea una nueva revisión con nuevo proponente y reinicia consentimientos; no altera derechos ni reutiliza firmas de una revisión anterior. El rechazo y revocación de oferta pendiente registran estado, no mutación material. No reabrir estados terminales por aceptar de nuevo.

| Acción | Entrada mínima candidata | Resultado de ensayo |
| --- | --- | --- |
| proponer | actor parte autorizado, ID, revisión inicial 1, fecha anterior al plazo | offered, consentimiento del proponente |
| aceptar | revisión vigente, contraparte autorizada, oferta pendiente y no vencida | accepted cuando ambas partes firman |
| rechazar | revisión vigente, contraparte autorizada y oferta pendiente | rejected |
| contraofertar | revisión vigente, contraparte autorizada y oferta pendiente | countered, revisión +1, sólo firma del nuevo proponente |
| revocar | proponente autorizado, oferta pendiente | revoked |
| expirar | scheduler autorizado, oferta pendiente, fecha >= plazo | expired; no efecto material |
| aplicar | acuerdo aceptado, revisión exacta, todas las firmas, vigencia y dominios preparados | un único commit o cero efectos |

La fecha de expiración de oferta es 15/01/2026 (t2) en esta variante: t1 admite aceptación, t2 no; alternativa a debatir: admitir hasta fin de ese día. El banco elige fin excluido sólo para este ensayo. Aceptación previa t1 no se revoca al vencer el plazo de oferta; la vigencia de los términos es otra cosa, [t2,t6) = [15/01,12/02). Aplicación inicial antes de t2 o en t6 se rechaza; [t2,t6) permite la finalidad explícita mientras exista derecho material. No renovar tácitamente. Si una parte desea revocar después de aceptar, se necesita una regla de resolución/autoridad explícita, no retirar derechos por cambiar estado de oferta. Alternativas: exigir resolución mutuamente ratificada o permitir cláusula unilateral explícita y revalidada; para una revocación simple del proponente sobre acuerdo aceptado, el banco espera rechazo sin cambios. No implementar la alternativa hasta revisión.

La futura fase de comandos usa fecha efectiva de ejecución, no fecha de emisión. Orden por tick/secuencia y recibo estable; expiraciones y órdenes simultáneas requieren contrato común #34/#35. La consulta de vigencia no depende de que se haya emitido el evento de limpieza. En la aplicación, preparar la autoridad, consentimiento de revisión exacta, términos vigentes, compatibilidad #116 y contraprestación de #119/#121/#41; si algo no está preparado, no confirmar ningún cambio. En este banco ready de obligación significa preparada para confirmación conjunta, no pago ya consumado; el efecto conjunto cuenta dos términos y una obligación compartida (tres efectos, una transacción). La variante de revocación de mandato o impago rechaza sin efecto. Si la obligación se difiere, la política de incumplimiento y resolución requiere revisión; no asumir que es la misma que condición previa simultánea.

Duplicado exacto de un comando ya procesado debe recuperar su recibo anterior, incluso si ya venció el término o se perdió autoridad, sin nuevo efecto; mismo ID con otra carga es conflicto; distinto ID intentando aplicar otra vez la misma revisión ya aplicada se rechaza. Deduplicación e idempotencia reales pertenecen a #35/#37; los casos usan indicadores de recibo suministrados, no implementan persistencia ni comparación real de payloads. No aceptar una revisión nueva como si las firmas antiguas la cubrieran. Cantidad de contraprestación y unidad exacta vienen de 123a (2 kg de fish, catálogo v1); no redondeo ni cálculo de precio en este banco. La política de cantidad mínima, lote, vencimiento de reserva y atomicidad siguen en los dominios dueños. Rechazo de orden sin efecto material/RNG; el reloj y otras órdenes pueden avanzar.

## Oráculos de territorio y población

- Los términos de 123a son dos permisos sobre B, extracción y fundación, cada uno explícito. Sólo se evalúa el permiso de esta concesión, no todos los derechos del mundo: c1/B/foundation permitido t3 después de aplicación, denegado t6; extraction permitido t3, passage o military no concedidos por el enclave; otras celdas/titulares y aceptación sin aplicación no otorgan permiso. #118 revalida también sus demás guardas. No cambiar soberanía/control por permiso, ni otorgar acceso por ausencia de datos.
- Historial de título A: old-a/C1 [01/01,15/01), new-a/C2 [15/01,null), un titular en t1/t2/t6. Los testigos de 123a mantienen 80 residentes A y 100 globales, cultura, ciudadanía, afiliaciones, control, ocupación, derechos y RNG iguales salvo título. La variante de historial no constituye un registro territorial nuevo.
- Un movimiento separado y autorizado es una premisa de ensayo, no consecuencia de cesión: de las 80 personas de h1 permanecen 60 en A; un hijo de cohorte con ID estable y parentRef h1 representa 20 personas en tránsito, después en B. H2 conserva 20 en C. Total residente + tránsito 100; ninguna persona aparece en dos ubicaciones, se preservan identidades y título. No simular ruta, autoridad, refugio, pérdidas ni costes reales; #46/#25/#17 deben conciliarlos y registrar eventos propios. No inventar bajas ni desplazamiento por cambiar color del mapa.
- Incumplimiento posterior de obligación abre disputa causal ob1 sobre B, con partes explícitas y sin anexión, guerra ni retiro automático de derecho. Es distinto del rechazo por contraprestación no preparada al intentar aplicar. Terminar contrato comercial separado conserva título, derechos y pagos históricos salvo una operación territorial explícita. Los dos testigos sólo cubren estas variantes sin cláusula adicional.
- #105 recibe hechos internos mediante adaptador autorizado, no causas ocultas, identificadores ni conteos privilegiados. 123a/b ya contienen testigos de no interferencia; aquí se repiten sus suites. La autoridad real, las observaciones y sus tiempos quedan sin ejecutar.

## Evidencia reproducible

Fixture v1, seed 123, reglas agreement-cession-oracle-v1. Nuevos archivos de datos y pruebas; no módulos de producto. El test usa las fixtures de 123a/b por hash Git exacto: f3a9cf6a8a31904288e4d4c2f35b45ef8be0fed8 y adf25282b4cc4fbfdfc57234a30568c567ed05a5. Cambiar una fixture padre requiere revisión explícita; no reanclar hashes para ocultar divergencias. Los casos de contraoferta sólo prueban consentimiento/revisión, no ejecución de términos de una revisión 2. El test de aplicación usa los términos de la revisión 1. Los auxiliares son comparadores de oráculos locales, no motor de comandos, validación general de entradas, registro, comprobación de pago real ni autorización material.

Entorno local Node v22.16.0, Git 2.47.3. Comandos ejecutados:
- node --test docs/lab/fixtures/agreement-123c.test.mjs : 52/52, exit 0.
- node --test docs/lab/fixtures/agreement-123a.test.mjs docs/lab/fixtures/control-123b.test.mjs docs/lab/fixtures/agreement-123c.test.mjs : 135/135 (83 anteriores +52), exit 0, sin fallos, skips ni TODO; repetida tras mutaciones.
- git hash-object de los seis archivos de fixture/test: 123a f3a9cf6a8a31904288e4d4c2f35b45ef8be0fed8 y bdbc79eccc949e7d82c30af9415368e56ff6e174; 123b adf25282b4cc4fbfdfc57234a30568c567ed05a5 y 9b1d314643706b388dd22869c7df4585af0b2791; 123c 26aa8681447ecf14a665e97c1278b8d7a1879ff9 y 4ecda6a47873cf25b52aa6ad067955502974112c. Los dos nuevos blobs se cotejaron al subir.

Controles negativos reales: copiar independientemente los seis archivos a un directorio temporal, introducir sólo una mutación y ejecutar node --test agreement-123c.test.mjs desde ese directorio. Las diez ejecuciones devolvieron exit 1. Original intacto.

| Mutación exacta | Observado | Primer fallo TAP |
| --- | ---: | --- |
| eliminar ` || requested!==rev` de la guarda de oferta | 51/52 | 7 stale-revision |
| cambiar `date>=f.offerUntil || !parties.includes(actor)` por comparación > | 51/52 | 13 deadline-exclusive, t2 |
| cambiar `date<term.until` a <= | 49/52 | 22 apply-at-expiry, t6; también permiso e historial |
| retirar obligation de la lista de ready | 51/52 | 29 unpaid |
| eliminar `s.appliedRevision===null && ` | 51/52 | 32 new-id-already-applied |
| eliminar `t.purpose===c.purpose && ` | 50/52 | 38 military-not-granted, t3; también paso |
| evacuation.arrival[1].people=19 | 50/52 | 48 separate movement conserves residents plus transit |
| evacuation.arrival[1].cultureId=culture2 | 51/52 | 49 movement preserves cohort lineage and cultural and civic identities |
| breach.materialAfter.war=true | 51/52 | 50 breach creates a causal dispute, not annexation, revocation or war |
| tradeTermination.after.sovereignty={a:c1}, rights=[] | 51/52 | 51 terminating commerce does not remove territorial rights or past payments |

Primera divergencia temporal cuando hay fecha: oferta t2 aceptada en lugar de rechazada, aplicación t6 con efectos en lugar de cero, uso militar t3 concedido en lugar de denegado. En los demás casos se registra el primer test; no hay ejecución de ticks del motor. El banco no prueba que una transacción real sea atómica, que la autoridad sea válida o que se haya transferido el stock.

## Límites y protocolo posterior

git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main devolvió 128 por DNS. Node fijado 24.24.0 ausente localmente. No checkout integral, motor, regresión global #31, integración de #116/#118/#119/#121/#46, guardado/replay, medición física ni calibración. CI-preview no se dispara por PR a test/123b-local-control-preflight; workflow de motor manual no solicitado. Sin publicación ni relanzamiento. No se modifican archivos ajenos, main, ni anteriores PR.

Cuando puertas y contratos se aprueben: adaptar al ScenarioFixture/CommandEnvelope/SaveEnvelope comunes, probar propuesta/revisión/consentimiento y rechazo real, aplicar transacción entre dueños, verificar los débitos/recepción exactos y los dos permisos, revalidar fundación t3/t6, incumplimiento causal, títulos e identidad sin cambios implícitos. Guardar con oferta pendiente y con recibo aplicado; comparar ejecución continua/restaurada por tick, estado, RNG, cola, recibos y eventos. Reenvío exacto/conflictivo y nuevo ID de revisión aplicada; observar sólo vía #105; comprobar dos mundos ocultos con conocimiento igual. Cualquier pérdida o traslado requiere comando/evento separado y conciliación #46/#25/#17. No dar por ejecutados estos protocolos. No avanzar 123d/e, fusionar, cerrar ni marcar casillas.
