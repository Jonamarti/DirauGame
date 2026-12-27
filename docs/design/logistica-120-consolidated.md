# #120 · Preparación logística consolidada (P0/P3)

**Estado: candidato para revisión.** G0 activa. Refs #120, #115, #1, #56, #30, #31, AGENTS.md. Esta entrega reúne documentación, oráculos y pruebas aisladas, no implementa producto ni aprueba puertas/casillas. Decisiones D1–D3 propuestas en [revisión transversal](https://github.com/Jonamarti/DirauGame/issues/120#issuecomment-8123987793), todavía sin conformidad explícita de propietarios. Declaración de archivos y alcance [8124201234](https://github.com/Jonamarti/DirauGame/issues/120#issuecomment-8124201234).

## Procedencia y lectura

Base de esta PR: main 721cfcf335328fa09d2a70c882accefa08475f96, árbol 3a9e7558174f4e7b8090e429e93842baedc9480c. Fuente final de los 18 archivos: #194 dc072523bf3ab9d8b9341a9af56596f0ab290375, árbol 3b7e767a2c5a6d6e8b13905f7c208564d8ccb519. Copia exacta de blobs (sin reescritura ni cherry-pick de cambios ajenos); 18 rutas nuevas sobre main, más este índice. No se toca ningún archivo existente, CI, motor, UI ni dependencias. Se preservan las seis PR abiertas para trazabilidad, no son seis fusiones adicionales a realizar. Si se autoriza integrar esta preparación, usar sólo la consolidada y revisar qué hacer con las originales después, sin perder historial ni comentarios.

| Casilla / revisión | PR y SHA de procedencia | Documento | Pruebas en la fuente final |
| --- | --- | --- | ---: |
| 120a | #140 63e4cc1037de45053085e4a0f4a7ea8b07797bbe | [red y carga](logistica-120a.md) | 24 + 32 |
| 120b | #179 24292266c0585c40ce1ee7cf6a66cfd8b4ec799b | [reserva y salida](logistica-120b-preflight.md) | 59 |
| 120c | #183 b2c5f882cf5ddf65ec3adbfe317d42616a444c92 | [tránsito y mermas](logistica-120c-preflight.md) | 86 |
| 120d | #184 0f816816213bdd4cedf740d5e06598c5723f649c | [abastecimiento](logistica-120d-preflight.md) | 47 |
| 120e | #188 f24cac73d2caa58a2aae43d7de6dd212e513b7d7 | [handoff y QA](logistica-120e-preflight.md) | 41 |
| Auditoría A1–A6 | #194 dc072523bf3ab9d8b9341a9af56596f0ab290375 | [correcciones](logistica-120-audit-corrections.md) | incluidas arriba (+41 respecto a 248) |

Leer las correcciones de auditoría antes de usar los documentos históricos b/c/e. Sus fixtures finales son v2; a original/v2 y d v1 se conservan. Los documentos históricos registran pruebas de su SHA, no el recuento vigente. A1–A6 corrige oráculos de pasos/flota, compromiso de demanda, caducidad utilizable, ETA de retorno, identidad de recibo y fase. Los bancos no demuestran la implementación del motor, atomicidad, permisos, persistencia, no interferencia o replay reales.

## D1. Caducidad: propuesta no aprobada

Referencia #119a/#119d, #121a/c, #41. Vencimiento excluyente: fecha efectiva >= expires impide reserva, salida, recepción como stock utilizable y consumo; null sólo para política sin caducidad. Preservar fecha y procedencia, no rejuvenecer por cambiar titular, dividir o trasladar. #120 posee la custodia en tránsito, #119 el stock almacenado; el custodio aplica el hecho de baja una sola vez. No duplicar merma al recibir. Diferenciar pérdida de utilidad/registro de la disposición física. La pérdida de utilidad no libera por sí sola peso, volumen, flota, cupo histórico o espacio de terminal.

Caso testigo: 50 origen, 45 en tránsito, 5 perdidos; llegan vencidos. A (perfil agregado preferido): baja única de 45 del bien utilizable en tránsito, saldo origen50 + pérdida50, sin alta utilizable; si permanece residuo físico, ocupación/disposición explícita en contrato aprobado. B (perfil con segregación): origen50 + segregado45 + pérdida5, stock útil destino0; sólo al disponer el segregado se registra baja de 45, no dos veces. No contar como pérdida física y stock segregado simultáneamente; no inventar otro inventario ni resolver el perfil de residuos aquí.

En el perfil comercial de riesgo del vendedor hasta aceptación neta, pedido totalmente resuelto de 50 unidades a 2 u, hold100, sin tasas: 45 aceptadas implican 90 pago/10 devolución; cero aceptadas implica 0/100. No liquidar por ETA ni por recepción segregada, ni transferir título automáticamente. Costes de transporte devengados, parcialidad, disputa, reservas indivisibles, reaprovisionamiento y otras políticas de riesgo requieren términos explícitos de #121/#41/#119. No liberar hold de obligaciones vivas o mercancía ajena. #122 nunca cuenta caducado o ETA como stock útil.

## D2. Tiempo y espacio: propuesta no aprobada

Conservar la semántica civil de #115 de las fixtures. #185 (#162) propone SimSecond y fases 10/20/30/40/50/60, #189 (#163) posición material y movimiento exacto. No son sustitución automática de #56. Un solo reloj para todos los dominios; sus cadencias son configurables y versionadas. El movimiento devengado en [prev,t) no se reescribe por una orden nueva en t. En el candidato continuo se propone resolver hechos físicos de frontera, cierre anterior, informes, órdenes nuevas, transiciones y publicación; producción/reserva/salida/consumo y liquidación atómica requieren suborden común, no simple renumeración de #115.

Oráculos de frontera para revisión conjunta (no se incorporan como nuevas pruebas en esta PR):
- Revocación explícita nueva en t frente a llegada debida: movimiento previo no retroactivo; llegada física y aceptación de recepción son distintas. Si la recepción no se ha confirmado antes de revocar, revalidar y conservar custodia si se bloquea. Perfil comando-primero #115 puede negar recepción en t; resolver precedencia con #34/#35/#43/#56/#116/#162/#163.
- Vencimiento natural de permiso/reserva [from,until) en t: no permite nueva acción que lo requiera en t. No revertir recorrido legítimo anterior. Caducidad D1 igual.
- Llegada exactamente al comenzar febrero: asignar el recibo efectivo al nuevo periodo como propuesta, sin utilizarlo para consumo retroactivo de enero. Separar devengos y recepción, incluso si hecho físico precede a cierre. #43/#56 deben confirmar.
- ready=t sólo permite nueva salida si disponibilidad y todas las guardas se han confirmado; reservar y despachar causalmente, sin reserva vencida ni retroactividad.
- 7 días sintéticos=604800 s; 600 m a 1 m/s=600 s; segmentos 1250+1250 mm a 1000 mm/s=2,5 s exactos, evento en t3, no t4. No redondear cada subdivisión ni confundir una frontera material de acceso/cupo con subdivisión geométrica. No equiparar semanas y meses.

#120 posee red/cupo/custodia/agenda; LegRef identifica la red del dueño, LegExecutionId un recorrido. Preferencia por referencia a posición autoritativa #163 para movimiento continuo; adaptador de agregado pendiente, sin coordenadas/posiciones paralelas. #46/#164 aporta personas y referencias de asignación, #105 vista conocida y antigüedad de informes. No consultar mundo oculto para responder al jugador/IA. Contratos candidatos de #162/#163/#164 siguen en revisión.

## D3. Perfiles de carga: propuesta no aprobada

#119 conserva catálogo único, GoodId, unidad mínima, masa, versión y referencia de perfil. #120 consume coeficientes modales versionados y administra pools. #139 tool tiene massG=2500 y loadG=3000 por pieza; wood aparece en adiciones sintéticas #154 como kg/massG1000 sin loadG/conservación completos; wheat de comercio no se equipara implícitamente a grain. #118b integrado como preparación (#191) usa un perfil aislado: 100 grain +60 wood +4 tool a2 kgEq +48 personas a70 kgEq=3528 kgEq. Con herramienta de3 kgEq y los otros supuestos iguales serían3532; 3528 rechaza, 3532 admite en esa dimensión. No cambiar banco histórico ni presentar los coeficientes como históricos o universales.

Preferencia: factor racional exacto sobre loadG o sustitución explícita por GoodId/catálogo/perfil/versión; cuantizar al g superior una vez por reserva/pool de carga (dos líneas de 1/2 g en una carga=1 g), sin compartir residuos entre reservas salvo consolidación autorizada. Mantener independientes masa física, carga útil, volumen, plazas, dimensiones de bulto, flujo, pasos, flota y terminal. 2 kgEq no convierte una herramienta de masa 2500 g en 2000 g físicos. Flotas homogéneas, 1 paso por vehículo sólo en perfil sintético; heterogéneas requieren selección por clase/pool. Personas no son Goods: referencia de #46/#164 y equipo #119 no duplicado en equipaje/masa. Marcha a pie no necesita vehículo si perfil no lo exige; validar recursos físicos y derechos correspondientes.

## Validación reproducida en esta consolidación

Node v22.16.0, Git 2.47.3. Copia aislada /tmp/dirau120-review. Se comprobó que los 12 blobs de fixtures y tests locales coinciden con la fuente #194. Desde esa copia, no desde un checkout completo:

    git hash-object docs/lab/fixtures/logistics-120*
    node --test docs/lab/fixtures/logistics-120*.test.mjs

Resultado esperado y observado: 289/289, salida 0, fail/cancelled/skipped/todo=0. Seed 120. Repetidos los 14 controles negativos descritos en el documento de correcciones usando /tmp/dirau120-review/run-mutations.py (script local, no forma parte del repo); cada mutación se ejecutó en una copia temporal de los JSON y del test correspondiente, salida 1, con caso fallido. Primeros fallos: A1 quantity audit-single-passage-two-vehicles, A2 quantity audit-order-already-committed, A3 receipt guard audit-expired-at-receipt, A4 continuous tape blocked-return, A5 handoff receipt reconciles net delivery with provenance and unique fact, A6 continuous tape blocked-return. Los recuentos de las 14 variantes coinciden con la tabla de correcciones. No hay tick divergente real del motor. El script es un medio de repetición de las mutaciones documentadas, no un runner de producto. No se añadieron tests ni se alteraron las fixtures.

### Manifiesto de blobs reutilizados

- `ac11da7a075b6acd5331f3203f0df4e095f5ab65` · `docs/design/logistica-120-audit-corrections.md`
- `8454b3ef8691841fd9d835d7bf50915bf057bad1` · `docs/design/logistica-120a.md`
- `be4d893fd32a359063bfba0cc89878a31af31aaa` · `docs/design/logistica-120b-preflight.md`
- `98b271846de4b3c1d5a6ba3d469e9c1aa4308a34` · `docs/design/logistica-120c-preflight.md`
- `267eda5557572881c97d4e9ee3e557e67c22489e` · `docs/design/logistica-120d-preflight.md`
- `c8a0406b2aa709c5e85108b3a42f966c10bb207b` · `docs/design/logistica-120e-preflight.md`
- `2a06c1b8dcfbf3c9d60eef69929efc82f36fcb4e` · `docs/lab/fixtures/logistics-120a.capacity-v2.json`
- `1fc2be5bbd379d6d11c3008bc6274c50df7f111d` · `docs/lab/fixtures/logistics-120a.capacity-v2.test.mjs`
- `52585fc72dcf6126222a40b932562f0e2353c8d7` · `docs/lab/fixtures/logistics-120a.json`
- `df12d23c21a1e9643286e118a1aeaaabdfd89fc8` · `docs/lab/fixtures/logistics-120a.test.mjs`
- `5aa9ae13a57b2cf77be71cd0309c6ed2fbc7b8d1` · `docs/lab/fixtures/logistics-120b.cases.json`
- `97e0aa6287b0f641002fa951f4ea2c2a94e4ca32` · `docs/lab/fixtures/logistics-120b.test.mjs`
- `8b41f42d017d04322b793254eb037937e865d719` · `docs/lab/fixtures/logistics-120c.cases.json`
- `be59911bd5178b71cbcfa8e7fd60c155210c4ab6` · `docs/lab/fixtures/logistics-120c.test.mjs`
- `d322433581e1a2e2dc3301f4c406bfe600a262d8` · `docs/lab/fixtures/logistics-120d.cases.json`
- `c89e24fc06e35ab00fdf78c7e4c1cf124fef9d08` · `docs/lab/fixtures/logistics-120d.test.mjs`
- `129bca582017a067c407a8a6a854c5e8507d167e` · `docs/lab/fixtures/logistics-120e.cases.json`
- `f0f1f379f2e7d20423112ffa501ab74005beca57` · `docs/lab/fixtures/logistics-120e.test.mjs`

### Límites y revisión

git ls-remote sobre GitHub falló con código 128 (DNS); Node fijado 24.24.0 no es el Node local. No checkout completo, regresión global #31, motor, ScenarioFixture/SaveEnvelope, pruebas de seguridad reales, móvil físico, integración de otros dominios o escenario 24 meses. Revisadas PR recientes #195 comercio y #196 fundación (rutas sin solape) y candidatos #116/#119/#121/#162/#163/#164; no importarlos ni afirmar que sus pruebas se ejecutaron aquí. #195 ya entregada como preparación, no aprobación. Main incorpora #118a/b como preparación. No hay conformidad explícita de D1–D3. Revisar propietarios y resolver políticas pendientes en issues antes de implementar. CI-preview automática de PR a main puede verificar empaquetador/prototipo con Node fijado, no esta suite logística ni G0; Pages sólo para main no PR. validate-engine manual no se invoca. No modificar workflows, no lanzar workflow manual.

Revisión solicitada: comprobar manifiesto y ausencia de cambios fuera de las 19 rutas, revisar D1–D3 y compatibilidad de referencias, ejecutar pruebas con toolchain acordada, verificar CI del SHA exacto y revisar preparación conjunta. La eventual fusión de documentación y oráculos no autoriza la implementación del producto. No cerrar issues, marcar casillas, fusionar ni publicar sin autorización.
