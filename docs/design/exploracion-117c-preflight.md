# 117c · Preparación de contacto y autorización fundacional

Refs #117, #115, #1, #56, #31 y AGENTS.md. G0 activa y #116/#105–107/#11/#16/#34–40 pendientes; #159/#166 abiertos en borrador sin revisiones. Base inmediata #166 e2e9a25547d242bd8023c54cc4049b5df27a5f4f, base histórica de cadena 7170f20aaddcbf19a73826f7914d1233945a8ef9; main observada al asumir 18ce8647f2ff60ea0512ca75609f3b789724f50a (#158). Revisadas las rutas de 33 PR abiertas, sin solapes al asumir (incluidas #170 y #161). Rama apilada para reutilizar las fixtures y contratos de 117a/b sin modificarlos. Sólo preparación de 117c, sin motor, negociación, fundación, guerra, registro de conocimiento, UI, MapLab ni 117d.

## Dueños y frontera contractual

Reutilizar exclusivamente la interfaz candidata de #116a (#126) y 116c (#136): territorialAccess(snapshot material fechado, {cellId, actorId, purpose, date}), resultado interno allowed/denied/needs-resolution e inválido interno. La consulta no crea derechos ni muta mundo/RNG. #116 posee registro de presencia/uso/claim/control/soberanía y alta de Settlement autorizada; #118 posee proyecto y guardas de construcción, consume la consulta territorial antes de actuar; #123 (#157) posee negociación y revisiones de acuerdos, no registro territorial. Acuerdo aceptado requiere aplicación material explícita de #116 mediante el orquestador y todas las guardas. #123 no es dependencia obligatoria de una fundación ya consentida. #46 posee población, residencia, cultura y ciudadanía según sus contratos. #117 conserva referencia a grupo, misión y evento interno de encuentro; #105–107 son dueños de observación, referencias públicas, geometría, entrega y vigencia. #35 posee autoridad de órdenes, recibos e idempotencia. No importar ni editar ramas de otros agentes. No usar #117 como segundo autorizador, censo, archivo de informes o registro de títulos.

El encuentro es una señal material con ID interno, misión, causa, participantes y tick/fase, no una conquista o permiso. Llegar a un sitio no equivale a recibir autorización de fundación. Si se encuentra ocupación/uso incompatible o falta autorización, detener actos irreversibles en ese lugar, conservar ubicación y disposición real de personas/bienes, esperar, informar, negociar o regresar según las guardas aprobadas. No crear Settlement, control, soberanía ni transferencia de población al recibir el evento. Revalidar inmediatamente antes de cada acto autorizado; el paso o presencia temporal no habilita construcción. Sólo allowed satisface la guarda territorial y otras guardas deben concurrir (recursos, capacidad, autoridad, llegada, espacio, etc.). No simular obra ni afirmar registro ejecutado aquí.

Admisión pública: mismas órdenes, conocimiento y compromisos propios autorizados producen el mismo recibo público aunque varíe la verdad oculta. La admisión no garantiza éxito material. #105 publica sólo informes efectivamente recibidos por el custodio autorizado; opciones públicas de contactar son intenciones y no garantía de acuerdo o de acceso al territorio. No usar IDs internos, conteos de habitantes no observados, motivos de bloqueo, tiempos/rutas reales o geometría oculta como señal anticipada en API/UI/IA/errores. La observación de ausencia debe expresar alcance, fecha, fuente y límites; nunca prueba vacío material ni autoriza construir. Las diferencias de respuesta sólo se justifican por hechos legítimamente conocidos o efectos recibidos. Rechazo material no altera estado ni RNG; una suspensión posterior y un recibo son distintos del efecto de la orden.

Unidades y límites: personas enteras, identidad por ID opaco, zona material por celda, fechas civiles [from, until) (inicio inclusivo, fin exclusivo; null abierto), ticks semanales de #34, fases candidatas #115. Sin redondeo, probabilidad, puntuación de control, cálculo de coste o regla de diplomacia en esta preparación. Fases del caso: salida t1/p5, encuentro al llegar t3/p2, regreso e informe recibido t5/p2, publicación t5/p8. Actos materiales posteriores revalidan en su fase de ejecución; scheduler/precedencia simultánea pendientes. El ejemplo de permiso usa fechas civiles incluso intermedias entre ticks, como testigos de vigencia, no un reloj adicional. La autorización se suministra como dato de prueba, no se computa por inspección real del mundo. Los IDs de fixture son sintéticos; no representan una cadena de autoridad completa ni un esquema de almacenamiento.

## Oráculos escritos

`../lab/fixtures/exploration-117c.cases.json` seed 117 v1 referencia los blobs de 117a y 117b. W1 y W2 son alternativas, no dos lugares de una misma partida. Se conservan el mismo plan público, misión y salida de 8 personas de 117a/b. W1 tiene 0 residentes y no se suministra uso activo incompatible; W2 tiene 80 residentes propios de otra comunidad y uso estacional activo en t3. La población de origen es 100 en ambos escenarios, no el total de W2 (180 en el perímetro descrito). El campo activeUse es un testigo de uso, no demuestra soberanía ni que el titular sea única autoridad. Se declara como premisa en W2 falta de autorización para fundar hasta una concesión posterior. No se resuelve la política de verdadero vacío de #116.

| Caso | Esperado |
| --- | --- |
| Plan y salida t1 | Mismo recibo de admisión de 117a y mismo comando público en W1/W2 |
| Llegada t3 | W1: evaluar acceso material; W2: encuentro interno, await-authority; ambos 92 origen + 8 visitantes, más los 80 locales de W2; 0 nuevos asentamientos, títulos, controles, pasos de obra |
| Antes de t5/p8 | A no recibe nuevos fragmentos, contactos, informes ni opciones; B tampoco |
| W1 t5/p8 | F1 y observación acotada no-person-seen (observada t3, recibida t5) para A, no certeza de ausencia general |
| W2 t5/p8 | F1 e informe de contacto con contact-A-1 opaco; opción request-contact, no 80 habitantes ni IDs internos; B no recibe información |
| W1 verdadero vacío | Variante sin política explícita: needs-resolution; variante con política abierta autorizada y estado compatible: allowed; alternativas no fijadas en producto |
| W2 sólo contacto o acuerdo aceptado no aplicado | denied; ninguna obra |
| Concesión de fundación | Premisa sintética de consentimiento de todas las autoridades y compatibilidad: [05/02/2026, 12/02/2026); antes del inicio o en fecha final no cubre; inicio y último día sí |
| Concesión de paso / otro titular / otra celda | No cubren la solicitud de fundación de A sobre W2 |
| Permiso vigente pero faltan otros insumos/guardas | No habilita la solicitud material de construcción |
| Plan permitido, ejecución caducada | allowed 05/02, denied 12/02; no reutilizar la decisión |
| Enclave autorizado independiente | Tras obra y registro autorizados por #118/#116, añadir un único ID de Settlement y conservar los 80 residentes locales, cultura, ciudadanía, comunidad, soberanía y control previos |

Los campos de vista contienen sólo deltas de conocimiento de la misión, no el ReadModel completo. El informe geográfico F1 se reutiliza de 117a/b. Los campos adicionales del informe son una proyección reducida para comprobar alcance/fecha y que no contiene IDs internos o recuento no observado; no modelan aún fuente completa, calidad, cobertura, validación de referencias ni transmisión de la geometría. Esos campos deben venir de #105/#106/#107 y de la procedencia común al adaptar al motor; no se valida la atribución de fuente real aquí. La prueba de encuentro verifica referencias del evento de ensayo, no lo produce. La coincidencia de una concesión explícita comprueba sólo finalidad, titular, celda y fechas bajo la premisa de autoridad y compatibilidad suministradas, no es un algoritmo de territorialAccess ni demuestra que se otorgue un permiso. La variante de enclave contiene una postcondición independiente, no una obra ejecutada. Los oráculos de no interferencia comparan los datos suministrados, no demuestran ausencia real de filtraciones.

## Decisiones y coordinación

- Mantener abiertas las alternativas de #116 para verdadero vacío: política abierta aprobada frente a resolución previa; no asumir que falta de residentes, mapa desconocido o ausencia observada equivale a derecho. No inventar una matriz entre finalidades/uso estacional y fundación. W2 presupone falta de consentimiento, no una prohibición general de coexistencia.
- #105/#106 deben confirmar esquema de observación de contacto/ausencia, fuente, referencias por custodio y opciones publicables; #107 calcula vigencia sobre observado, no recibido. No se fija semivida ni mecanismo de transmisión.
- #118 recibe EncounterEvent/MissionRef internos y referencia del informe autorizado, consulta #116 antes de obra/registro. #123 consume contacto publicado y gestiona negociación si corresponde; no conceder derechos por aceptar sin aplicación. Handoff registrado en #118 comentario 8122203054. Las solicitudes anteriores en #105/#11/#118/#119 y coordinación territorial/diplomática siguen como propuestas, no consenso ni puertas aprobadas.
- Preservar política pendiente de retorno, presupuesto, suministros y borradores de 117a/b. Al integrar, comprobar guardas y sus efectos por fase, incluyendo rechazo con control al mismo tick, recibos, eventos, RNG, lotes y censo. No implementar negociación ni trabajo de #118. 117d ejecutará CW-LAB-01/02/03 y guardado/replay/no interferencia cuando estén disponibles sus dependencias.

## Evidencia reproducible de preparación

Node v22.16.0 y Git 2.47.3. Comando `git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main` terminó 128 (Could not resolve host: github.com). Copia local aislada de cuatro archivos anteriores y dos nuevos, no checkout completo. Se verificaron los seis blobs locales con `git hash-object` y fetch GitHub del commit de pruebas f59c52381dc4862a51bed4ac6da0374f284587a0:

| Archivo | Blob |
| --- | --- |
| exploration-117a.json | 42bbc4b666689b35a82a2d6bc62088649f749633 |
| exploration-117a.test.mjs | 478f42371a2cd42d6e4beacd3037c2a116063524 |
| exploration-117b.cases.json | 86df397129d506fc66f73ce70f9b10b2d1b7e625 |
| exploration-117b.test.mjs | 0274953bb04490243ca1d0f7eedf80263fdee46d |
| exploration-117c.cases.json | 4b3820fb7e90f3ddc0d00838f2d93e1a96ebf08a |
| exploration-117c.test.mjs | 36aa94b00bf777c576ea991404b11d9580ae9d0f |

Desde raíz de la copia aislada se ejecutó:
```sh
node --test docs/lab/fixtures/exploration-117a.test.mjs docs/lab/fixtures/exploration-117b.test.mjs
node --test docs/lab/fixtures/exploration-117*.test.mjs
```
Observado 70/70 anteriores, después 97/97 (27 nuevas +70 anteriores), salida 0, sin fallos, skips, TODO ni cancelaciones. Nuevas: 3 metadatos/admisión/encuentro, 2 conservación de llegada, 2 informes, 5 muestras de visibilidad, 12 autorización, 1 revalidación, 1 enclave y 1 estado pendiente. No se ejecutó motor; no hay primer tick divergente real.

Controles negativos independientes, ejecutados sobre copia desechable:
```sh
tmp=$(mktemp -d)
cp docs/lab/fixtures/exploration-117a.json docs/lab/fixtures/exploration-117b.cases.json docs/lab/fixtures/exploration-117c.cases.json docs/lab/fixtures/exploration-117c.test.mjs "$tmp/"
node --input-type=module - "$tmp/exploration-117c.cases.json" <<'JS'
import {readFileSync,writeFileSync} from 'node:fs';
const p=process.argv[2]; const x=JSON.parse(readFileSync(p)); x.publicViews.find(v=>v.tick===3).W2.contacts=['contact-A-1']; writeFileSync(p,JSON.stringify(x));
JS
node --test "$tmp/exploration-117c.test.mjs"
status=$?
test "$status" -eq 1
cp docs/lab/fixtures/exploration-117c.cases.json "$tmp/"
sed -i 's/date<g.until/date<=g.until/' "$tmp/exploration-117c.test.mjs"
node --test "$tmp/exploration-117c.test.mjs"
status=$?
rm -rf "$tmp"
test "$status" -eq 1
```
Esperado detectar publicación prematura y vencimiento inclusivo incorrecto. Observado: primer control 26/27, salida 1, fallo esperado visibility witness: t3/p8; segundo 25/27, salida 1, fallos esperados authorization witness: grant-expired y authorization must be revalidated at execution, not reused from plan. Fecha divergente 12/02/2026; el testigo mutado encuentra coincidencia en fecha final cuando debe excluirla. Originales conservan hashes. Son mutaciones de dato/testigo, no del motor.

## Estado y bloqueos

Regresión local 117a/b efectivamente repetida 70/70. No se ejecutaron motor, #116/#118/#123, CW, guardado/replay, #31 global ni navegador/móvil. Checkout bloqueado por DNS y Node 24.24.0 fijado ausente; puertas/contratos no aprobados. No se prueba la main observada ni se rebasan ramas ajenas. CI-preview sólo dispara para PR hacia main/dot/62-mobile-map-prototype; esta PR apilada no coincide. Validate-engine manual no se solicita; no afirmar cobertura CI ni cambiar workflows, permisos, costes o publicación. Sin modificar main, fusionar, retarget, cerrar #117, marcar casillas ni iniciar 117d.
