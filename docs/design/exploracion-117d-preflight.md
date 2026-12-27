# 117d · Preparación de regresiones de conocimiento del mundo

Refs #117, #115, #1, #56, #31 y AGENTS.md. G0 activa. #105–107/#116/#11/#16/#34–40 pendientes; #114 contiene sólo docs/design/conocimiento-mundo.md, no motor ni suites CW. #159/#166/#174 siguen en borrador sin revisiones. Base inmediata #174 1bcbec554642a8adbee474dc4946faec14c17d09; base histórica de cadena 7170f20aaddcbf19a73826f7914d1233945a8ef9; main observada al asumir 8cb3107298d1b0002954e01aac93aa725282aa7a. Revisadas 33 PR abiertas y rutas sin solapes al asumir; declarados tres archivos nuevos antes de editar. PR apilada para reutilizar sin modificar 117a/b/c, sin rebase, sin motor, UI, MapLab ni registro de conocimiento paralelo.

## Dependencias CW: estado real

| Banco del propietario | Seed | Oráculo exigido por su issue | Estado de ejecución |
| --- | ---: | --- | --- |
| #105 CW-LAB-01 | 101 | A conserva propietario A tras cambio material a C t1; sólo informe t2 cambia A a C; B desconocido; equivalencia pública en variantes | No ejercitado: suite de propietario no disponible |
| #106 CW-LAB-02 | 102 | rumor t1 sin geometría; F1/P1 t2; retiro t3 conserva; F2/P2 t4; B sin mapa compartido | No ejercitado: suite de propietario no disponible |
| #107 CW-LAB-03 | 103 | H=4, edad4 = 5000 pb; observado t2 recibido t6 no se rejuvenece; selección e historial por fecha observada y tema | No ejercitado: suite de propietario no disponible |

Referencias verificadas: #105–107 y diseño #114, commit cc42d89d0b67fb21004ebd546ca5ddb0d931cc7b, blob 51d87f273067f4359fe8494e3058e4866d8cba90. Árbol de main 8cb3107 consultado completo: no rutas del banco world-knowledge ni CW01–03. No se crean sustitutos ni se presentan los tests de 117d como ejecución de CW. Las tres suites se invocarán desde sus rutas y comandos aprobados cuando existan. #105–107 conservan ingestión, cartografía, evaluación/semivida, proyección y pruebas propias. #117 conserva misión/encuentro y entrega observación a esos contratos. #46/#118 conservan personas/proyecto, #119/#120 bienes y custodia, #116 registro y consulta territorial, #123 negociación, #35/#36/#37 comandos, RNG y guardado. No introducir FogOfWarState ni otro esquema de guardado.

Unidades heredadas de 117a/b/c: personas, kg de grain y piezas de tool enteros, distancia de ensayo en metros enteros, ticks semanales del calendario civil #34, fases #115, IDs opacos. El campo vigencia esperado se expresa en puntos básicos 0..10000, edad en ticks enteros, H de ensayo 4. No se implementa ni recalcula fórmula de #107, ni se establecen redondeos, velocidades, coste, calidad o política de acceso nuevos. La edad de un informe se refiere a observado, no recibido. No igualar cuatro semanas a un mes. Reutilizar límites de rango, autoridad, orden y rechazo sin mutación/RNG de contratos aprobados.

## Oráculos adicionales de integración de #117

Fixture `../lab/fixtures/exploration-117d.cases.json`, seed117 v1, fija los tres blobs previos. Sus perfiles son **muestras suministradas de salidas esperadas**, no resultados de una función de proyección ni un ReadModel completo. No contienen geometría real: geometryRefs/hitboxRefs son referencias sintéticas de muestra; routePreview, decision y errors son testigos reducidos, no algoritmo de navegación/IA. El comparador comprueba igualdad de los perfiles públicos y listas explícitas de referencias permitidas, no igualdad del estado global. La primera diferencia se busca en la secuencia suministrada de perfiles serializados de forma fija; en integración comparar proyección canónica real (orden de claves irrelevante, orden semántico de eventos preservado). No certificar DOM/SVG, side channels, seguridad del archivo local ni ausencia de fugas reales con estas aserciones.

| Caso | Esperado del escenario |
| --- | --- |
| Admisión W1/W2 | Igual orden y conocimiento: accepted/mission-A-1 con 0 vs 80 habitantes ocultos |
| Perfiles t0/p8, t1/p8, t3/p8, t4/p8, t5/p7 | Deltas de conocimiento iguales; ninguna geometría, hitbox, contacto, informe, notificación ni error privilegiado; ruta incierta |
| Primera diferencia t5/p8 | A recibe F1 en ambos; W2 añade contacto y opción request-contact, W1 sólo ausencia acotada; B sin deltas |
| Fuga igual en ambos | Igualdad sola insuficiente: cada perfil debe tener referencias geométricas/hitboxes exclusivamente de fragmentos recibidos, notificaciones de informes recibidos |
| Informe retrasado de 117b | Observado t3, recibido t6, consulta t7: edad4, H4, oráculo #107 5000 pb, no edad1 |
| Historial | Político observado/recibido t5 sigue como reciente al llegar en t7 otro observado t1 y un informe económico; histórico conserva ambos políticos, edad2 |
| Retorno fallido/bloqueado | Muestra independiente sin recibos adicionales: 92 origen+8 sitio; custodia y 3 kg ya consumidos como en bloqueo t3; informe capturado no recibido/no publicado. No prueba supervivencia ni coste de esperar |
| Repetición | cmd-launch idéntico espera recibo previo y una sola salida; mismo ID con missionRef distinto espera conflicto sin efecto; entradas verificadas, no bus de comandos ejecutado |

No se infiere que el actor B carezca de cualquier otro conocimiento; perfiles sólo describen novedades de esta misión. El caso fallido no presume que los exploradores mueran, se teletransporten o vuelvan sin recibo. La muestra mantiene el estado a falta de entradas adicionales, no fija consumo durante espera. Vigencia/historial se contrastan con valores suministrados por los oráculos, no con evaluador real. Política de verdadero vacío, retorno, custodia, presupuesto y autoridad siguen pendientes de 117a–c/#116/#105.

### Checkpoints propuestos de 117b, fin de fase 8

| Tick | Referencia de muestra | Procesadas | Pendientes de orden | Borrador / informe recibido |
| --- | --- | --- | --- | --- |
| 2 | eat-out, 92 origen+8 tránsito | plan, launch | return | ninguno; llegada pendiente |
| 4 | eat-back, 92 origen+8 tránsito, 6 kg consumidos | plan, launch, return | ninguna | draft-1 pendiente; retorno y entrega pendientes |
| 5 | publish, 100 origen, 14 kg en origen, 6 consumidos | plan, launch, return | ninguna | report-A-1 recibido/publicado |

Son metadatos declarados de puntos de control, no SaveEnvelope. Premisa del banco futuro: toda la secuencia de órdenes se agenda de antemano y los IDs de órdenes procesadas se conservan; las referencias de recibos esperados son etiquetas sintéticas, no una API/cola de #35. t2/t4 son muestras de 117b en fase6 llevadas al cierre 8 bajo premisa de no más efectos hasta cierre. Las aserciones cotejan el dato con la traza, y una ida/vuelta JSON conserva sólo esos metadatos. No se ha ejecutado guardar/cargar, reanudar, RNG, entrega ni deduplicación de producto.

## Protocolo real pendiente y criterios de aceptación

1. Aprobar contratos y puertas correspondientes; usar el núcleo común #35/#36/#37/#38, no banco G1 como producto. Ejecutar CW-LAB-01/02/03 de los dueños con sus fixtures y seeds, no reescribir sus tests. Registrar comando, versión, SHA, resultado y primera divergencia. Si suite ausente o condición no ejercitada, mantener not-exercised.
2. Adaptar seed117 y conservar sus oráculos por fase. Ejecutar dos mundos equivalentes en conocimiento público (W1/W2 con ocupación/uso y geometría diferentes). Mantener mismas entradas observables, actor, perfil y orden, y RNG según dueño. Comparar proyecciones canónicas, admisión, IDs públicos, errores, decisiones IA, rutas, hitboxes, viewport, notificaciones y datos exportados antes de cualquier nuevo efecto observado. A t5/p8 sólo las diferencias autorizadas por informe; comprobar B. Variar además geometría oculta sin tocar ocupación para aislar esa condición. Revisar imports: planificador/proyección no reciben WorldState; render no recibe geometría oculta para enmascararla.
3. Ejecutar control negativo real en copia desechable del motor: sustituir la validación pública por lectura de población oculta o introducir geometría oculta en el payload de render. Deben fallar pruebas diferenciales/allowlist. Probar fuga igual en ambos mundos y comparación de todos los campos, no sólo número de polígonos. Restaurar la copia, no reanclar resultados. Los controles de esta entrega son mutaciones de los perfiles de ensayo, no esas mutaciones de motor.
4. Ejecutar retraso de informe y retorno fallido, encuentro, espera de autoridad y revalidación; consultar vigencia e historial por #105–107 sin duplicar reglas. Conservar ubicación única, recursos consumidos, trazabilidad y autorización vigente por #116. Comparar rechazo al mismo tick con control sin orden (distinguir avance del reloj y recibo), material y RNG sin cambios indebidos. Repetir orden idéntica y report ID/payload, luego conflicto de ID, comprobar efecto/recibo únicos y no duplicar informe.
5. Con mismo seed, reglas y órdenes, ejecutar continua hasta t5 y tres ramas que guarden/restauren en cierre t2, t4, t5. Comparar desde cada checkpoint por tick/fase material completo, censo, bienes, misión, autoridad, observaciones congeladas, historial y permisos por custodio, referencias de colas, IDs/recibos procesados, eventos ordenados, reloj/cierres y estado RNG; compare también vistas A/B e IA. En t5 restaurado y tras reenvíos no repetir salida, consumos ni publicación. Continuar un tick adicional cuando se habilite para comprobar que la carga no duplica efectos. Carga inválida o versión no reconocida conserva sesión activa; migrar sólo si hay regla aprobada. Registrar menor tick/fase y campo divergente, no ajustar el oráculo.
6. Repetir #31 headless y perfil completo con versión fijada, verificación de imports, integración y móvil físico cuando proceda. No marcar ninguna casilla aprobada por el presente documento.

### Integraciones posteriores (sin bloquear P2 ni duplicar suites)

| Dueño | Prueba de frontera para futura integración |
| --- | --- |
| #108 | Viajeros/comerciantes/embajadas comparten sólo temas autorizados y entregados; sin copia completa de aliado; mantener procedencia y fechas |
| #109 | Reconocimiento militar aporta intervalo/posición observada, no efectivo/posición verdadera; no actualizar por mover material oculto |
| #111 | Capacidad y archivos por custodio, alternancia no reinicia conocimiento; consumir reglas de adquisición/archivo |
| #112 | Atlas y selección/zoom, hitboxes, búsqueda, exportación y rutas consumen sólo ReadModel; reutilizar suite de mapa |
| #113 | IA sólo conocimiento autorizado, comparación de decisiones y guardado común, no otro SaveEnvelope |

Todos esos módulos y tests de frontera permanecen not-exercised; consultar estado y dueños al integrar. No bloquear 117 básico por #108–113 completos, pero tampoco afirmar que funcionan. Handoff candidato: #118 recibe MissionRef/EncounterEvent internos con causa y estado de espera; autorización material únicamente de #116 vigente antes de obra/registro. #123 recibe opciones de contacto sólo tras informe autorizado #105, aplica acuerdos por #116 y no interpreta contacto como título. #105 conserva captura, fechas, custodia y entrega; #117 guarda referencias, no payload duplicado. El documento 117a y trazas de 117b/c son referencias del adaptador, no contrato aprobado.

## Evidencia reproducible de preparación

Node v22.16.0 y Git 2.47.3. Comando `git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main` terminó 128 (Could not resolve host: github.com). Copia local aislada de seis archivos anteriores y dos nuevos; no checkout completo. Los ocho blobs locales de `git hash-object` coinciden con fetch GitHub del commit de pruebas c5d09601c3fc7cd7dcd472cb155fc1ad4ef28f20:

| Archivo | Blob |
| --- | --- |
| exploration-117a.json | 42bbc4b666689b35a82a2d6bc62088649f749633 |
| exploration-117a.test.mjs | 478f42371a2cd42d6e4beacd3037c2a116063524 |
| exploration-117b.cases.json | 86df397129d506fc66f73ce70f9b10b2d1b7e625 |
| exploration-117b.test.mjs | 0274953bb04490243ca1d0f7eedf80263fdee46d |
| exploration-117c.cases.json | 4b3820fb7e90f3ddc0d00838f2d93e1a96ebf08a |
| exploration-117c.test.mjs | 36aa94b00bf777c576ea991404b11d9580ae9d0f |
| exploration-117d.cases.json | fe6d0efc8f4b525c03c611d0c3f29d3b785a9385 |
| exploration-117d.test.mjs | ddfcb1d8b36fd3f7ab83abc444cceed496b9b4c0 |

Desde la raíz de la copia aislada se ejecutó:
```sh
# Antes de añadir 117d
node --test docs/lab/fixtures/exploration-117*.test.mjs
# Tras añadir 117d
node --test docs/lab/fixtures/exploration-117d.test.mjs
node --test docs/lab/fixtures/exploration-117*.test.mjs
```
Observado 97/97 anteriores, 17/17 nuevas, conjunto 114/114, salida 0, sin fallos, skips, TODO ni cancelaciones. Las nuevas son 2 metadatos/admisión, 6 muestras públicas, 1 primera diferencia esperada, 2 fecha/historial, 1 retorno bloqueado, 3 checkpoints, 1 repetición y 1 estado de integración. No se avanzó una sesión ni hay primer tick divergente real.

Controles negativos independientes sobre copia desechable (no se toca original):
```sh
tmp=$(mktemp -d)
cp docs/lab/fixtures/*.json docs/lab/fixtures/exploration-117d.test.mjs "$tmp/"
node --input-type=module - "$tmp/exploration-117d.cases.json" <<'JS'
import {readFileSync,writeFileSync} from 'node:fs';
const p=process.argv[2];const x=JSON.parse(readFileSync(p));const a=JSON.parse(readFileSync(new URL('./exploration-117a.json',`file://${p}`)));x.admissions.W2.status=a.materialAlternatives[1].hiddenResidents>0?'denied':'accepted';writeFileSync(p,JSON.stringify(x));
JS
node --test "$tmp/exploration-117d.test.mjs"
s1=$?
cp docs/lab/fixtures/exploration-117d.cases.json "$tmp/"
node --input-type=module - "$tmp/exploration-117d.cases.json" <<'JS'
import {readFileSync,writeFileSync} from 'node:fs';
const p=process.argv[2];const x=JSON.parse(readFileSync(p));x.profiles.waiting.geometryRefs=['internal-geom-2'];writeFileSync(p,JSON.stringify(x));
JS
node --test "$tmp/exploration-117d.test.mjs"
s2=$?
rm -rf "$tmp"
test "$s1" -eq 1 && test "$s2" -eq 1
```
Primero esperado detectar admisión dependiente de ocupación oculta: observado 16/17, 1 fallo esperado, salida1, admission witness is equal despite different material occupancy and geometry; diferencia denied vs accepted. Segundo esperado detectar fuga geométrica aun en perfiles iguales: observado 11/17, 6 fallos esperados, salida1, primero public boundary witness: t0/p8; también t1/p8, t3/p8, t4/p8, t5/p7 y t5/p8 (B sigue waiting). Originales conservan hashes. Son alteraciones de muestras, no mutaciones de funciones de dominio ni cobertura de render.

## Estado de entrega

Las cuatro casillas de #117 tienen preparación de contratos/fixtures en #159/#166/#174 y esta PR. Ninguna aprobada como producto. Regresiones aisladas 117a/b/c efectivamente repetidas; #116/#118/#119/#123, CW-LAB-01/02/03, motor, guardado/replay, #31 global, navegador/móvil e integraciones posteriores no ejecutados: puertas y contratos pendientes, DNS impide checkout, Node 24.24.0 fijado ausente. CI-preview sólo dispara PR hacia main/dot/62-mobile-map-prototype; esta PR apilada no coincide. Validate-engine manual no se solicita. No afirmar CI de producto ni cambiar workflows, permisos o publicación. Sin modificar main, fusionar, retarget, cerrar #117, marcar casillas ni iniciar otra épica.
