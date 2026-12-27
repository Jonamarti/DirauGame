# 119c · Preparación de producción especializada por capacidad

Refs #119, #115, #1, #56, #30 y #31. G0 activa y #116/#12/#45/#46/#47 pendientes de aprobación; #101 es evidencia experimental. #139 y #141 siguen en borrador sin revisión. Base main b56a1930d3928a318f724306ed3e27e60bfc4a6b; base inmediata #141 782c53c297215f8eb8880c548c1c25f69c78bef2. PR apilada para reutilizar sin modificar catálogo y pruebas anteriores. Revisadas 26 PR abiertas y sus rutas al asumir el encargo; sin solape con los tres archivos nuevos. No se toca #138 ni el laboratorio actual, reglas 1–7, UI o CI. Sólo preparación de 119c, sin implementar motor ni adelantar 119d.

## Reutilización y fronteras

- MARKET.md / market.mjs: reservas mineras finitas, extracción limitada, insumos industriales y conciliación por bien; el caso sin cobre produce cero chips. Reusar conceptos, no trasladar sus cierres mensuales ni entregas instantáneas al nuevo dominio.
- MEDIEVAL.md / medieval.mjs: work limita lotes por capacidad, financiación y existencias; salazón depende de pescado y sal, los oficios y la nómina son agregados. #101 separa déficit físico y renta. Los rendimientos y masas del prototipo no son históricos ni deben cambiarse para pasar esta fixture.
- #119 conserva un único catálogo/ledger físico y recursos/recetas cuando se apruebe su contrato; #116 autoriza ubicación y acceso a extracción, #46 conserva censo/ubicación de cohortes, #45 empleo/productividad, #47 necesidades y #41 cuentas. #120 sólo custodia carga en tránsito, #121 obligaciones, #118 proyecto de construcción y sus referencias. No duplicar puestos, población, permisos, existencias ni tesorería.
- Leídas propuestas de #140 (120a, a1b7c1e0ab920dc154bfd46a257a5bbc7b9503fd), #151 (121a, 4d24eadddac7ef31d5bd33ca7e62986325240c6c) y #152 (118a, e47c00c1b577641be0e9ad85212499b158c7dc1a). Compatibilidad de fronteras y referencias, no aprobación. En #119 se ha respondido a las consultas de agentes: inventario provisional ligado a ubicación territorial autorizada y operador (ID definitivo de #116), conservación de procedencia, versión, caducidad y titular al trasladar/retornar salvo cambio contractual explícito, preparación completa antes de commit atómico del orquestador. No se modifica ni importa la rama ajena.

## Contrato candidato y unidades

Reutilizar Good/Lot/Reservation/Movement y operaciones de 119a; 119b aporta las postcondiciones de reserva y handoff. No hay módulo ni API de producto nuevos. Tipos lógicos a revisar:

| Registro lógico | Campos y alcance |
| --- | --- |
| Recipe | id persistente, version, phase, inputs/outputs/losses (GoodId, catalogVersion, unit, quantityPerBatch), workRequirement, resourceRequirement o null, perimeter; capacidad/temporada por actividad, no inferidas de una etiqueta cultural |
| Activity | operador autorizado, ubicación y referencia a actividad/receta/version, capacidad por intervalo, calendario, inventario de entrada/salida; estado de infraestructura propiedad de su dominio |
| Resource | id, ubicación, unidad y versión, cantidad disponible físicamente, finito/renovable, techo si aplica; política de crecimiento explícita y versionada, nunca reponer por mero acto de comprar o extraer |
| WorkAllocation | referencias a cohortes disjuntas y actividad, intervalo y presupuesto de trabajo autorizado de #46/#45; no un segundo censo ni salario |
| ProductionReceipt | referencia de comando, receta y versión, fecha/tick/fase, lotes enteros ejecutados, límites y causas internos, líneas debitadas/acreditadas, pérdida/subproducto, referencias a trabajo y recurso; consultar sin mutar |

Los nombres no fijan firmas ni carpetas. Cantidad de bien por unidad mínima (kg o piezas de ensayo), lote indivisible, capacidades enteras no negativas en lotes por intervalo, trabajo de fixture en horas-persona enteras ya autorizadas para ese intervalo, recursos en su unidad física, espacio de salida expresado en unidades del bien que caben en un cupo dedicado. No sumar piezas, kg, litros ni horas. No redondear consumo de material a partir de un porcentaje visual. Datos cero de capacidad, trabajo, espacio o recurso son válidos y producen cero; una línea de receta de cantidad cero/negativa/fraccionaria no lo es. Rango candidato de #119a: enteros seguros hasta 2^53-1 para cantidades, comprobar productos, sumas y saldos con intermedios exactos; BigInt local no es formato persistente aprobado. IDs, calendario civil, fechas de caducidad y FEFO se consumen del contrato común. La fixture agrega sólo definiciones reducidas de unidad/masa/categoría para probar recetas; no completa loadG, nutrientes, conservación ni calibración de esos bienes. No copiar estas adiciones incompletas como catálogo del motor.

## Fórmula aislada y fases

Para una receta válida con entradas congeladas y recursos/trabajo/espacio ya asignados, definir el límite de lotes enteros como:

    n = min(C, S, floor(H/h), min_i floor((U_i-R_i)/a_i),
            floor(Q/r) si hay recurso, min_j floor(E_j/b_j))

C = capacidad nominal en lotes del intervalo; S = límite estacional en lotes; H = horas-persona autorizadas, h = horas por lote; U_i = stock utilizable del insumo en la ubicación y titular/mandato, ya excluye caducados y tránsito, R_i = reserva activa ajena a la operación, a_i = unidades por lote; Q/r = recurso disponible y unidades extraídas por lote; E_j/b_j = espacio de salida libre dedicado y unidades producidas por lote. Límites no aplicables se omiten, no se inventa una división por cero ni recurso infinito. Todos los coeficientes de líneas son positivos; 0 <= R_i <= U_i. Dividir exactamente y truncar abajo. Los helpers locales usan números pequeños de fixture; no constituyen una implementación de división exacta para todos los rangos de producto. n es un máximo factible de los datos suministrados, no orden autónoma de producir siempre a máxima capacidad. Autoridad, financiación, decisión de producción y otras guardas externas pueden reducir o impedir la operación. Explicar todos los cuellos de botella empatados por ID estable; no resolver competencia entre actividades en este cálculo.

Por n lotes, debitar n*a_i y n*r, consumir n*h del presupuesto autorizado, acreditar n*b_j, registrar pérdidas/subproductos explícitos. Preparar todas las líneas y comprobar rango, lotes válidos, recursos, trabajo, espacio, autorización y causas antes de confirmar atómicamente. No duplicar débito de insumo como consumo final; un subproducto almacenado es salida positiva, una merma no añade stock. Para un perímetro de masa completo, masa de entradas + masa extraída = masa de salidas + masa perdida. En un perímetro parcial declarar qué no se modela; no hacer pasar una equivalencia de cantidades heterogéneas por conservación de masa.

Fases candidatas #115/#34: llegadas en 2, extracción primaria en 3, asignaciones/reservas en 4, salidas en 5, transformación en 6. Revalidar autoridad y stock en ejecución, con los recursos efectivamente asignados por el scheduler; congelar entradas de cada fase para evitar retroalimentación instantánea. Una entrada recibida en fase 2 puede ser utilizable en transformación 6 si sigue presente. Producto hecho en 6 no puede salir retroactivamente en 5 del mismo intervalo; primera salida posible en 5 del siguiente. Extracción en 3 puede alimentar una salida en 5 si se reserva y cumplen guardas. No crear un segundo reloj ni fijar orden de procesos simultáneos no aprobado. La consulta material se publica sólo mediante #105, sin revelar estado oculto.

## Oráculos escritos y comprobados

Fixture `../lab/fixtures/inventory-119c.cases.json`, seed119 v1. Fija el blob del catálogo de 119a; cada variante es un snapshot independiente, no suma existencias a las otras fixtures ni ejecuta una secuencia de comandos. Las cinco recetas de ensayo son reducidas, no parámetros de balance ni recetas históricas.

| Caso | Esperado |
| --- | --- |
| Salazón | 10 kg pescado + 2 kg sal => 10 kg conservado + 2 kg residuo registrado como pérdida, un lote; con 1 kg sal, cero lotes |
| Lotes indivisibles | 25 kg pescado y 5 kg sal => 2 lotes, usar 20/4, producir 20, perder 4; no redondear a 3 |
| Reservas | 20 kg pescado, 11 reservados para otra operación: sólo 9 libres, cero lotes; 40 kg madera, 10 reservados: 3 barcos |
| Espacio, capacidad, temporada, trabajo | 15 kg de espacio de conservado limita a 1 lote; cero espacio/capacidad/temporada/trabajo => 0; 3 horas disponibles con coste 2 => 1 |
| Astillero de madera | 40 kg y capacidad 4 => 4 barcos sintéticos de 10 kg de madera modelada; 40 kg en tránsito y cero recibidos => 0 barcos; recibidos => 4 |
| Astillero con otro insumo | Madera 40, herrajes 0 => 0; herrajes 4 => 4 barcos del perfil reducido, con 1 kg adicional por pieza |
| Cantera | Capacidad 3 lotes de 10 kg, depósito 35 => 30 kg piedra y quedan 5 en depósito; con 5 o 0 kg de recurso, cero lotes; sin trabajo, no extrae |
| Especialización | La cantera de la fixture produce 30 kg con producción alimentaria local cero. No demuestra suficiencia alimentaria, empleo futuro ni viabilidad de 24 meses; #119d/#122 comprobarán el abastecimiento. Se suministra trabajo ya autorizado, no se supone que una población pueda sobrevivir sin comida |
| Recurso renovable | Testigo de crecimiento ya admitido: apertura10, crecimiento suministrado4, techo12 => se admiten2, antes de cosechar12, cosecha10, quedan2. No es ley ecológica ni reposición automática |
| Trabajo agregado | Una cohorte tiene dos afiliaciones y 10 horas autorizadas; asignaciones 6+4 caben, 6+5 exceden. No multiplicar presupuesto por afiliación |
| Negativas y overflow | 8 contraejemplos de referencia/unidad/cantidad/reserva/capacidad inválida; producto de dos cantidades seguras puede exceder rango |

Pruebas aritméticas y de datos, no API de producción, no scheduler, no verificación de empleo/finanzas, no transición de recursos ni lotes. La pérdida de salazón se contabiliza como salida del perímetro y no lote de almacén; el Good sintético de residuo sólo aporta unidad/masa a la aserción. El caso de barco no autoriza extrapolar 10 kg a embarcación histórica real.

## Decisiones pendientes (mismas entradas, alternativas)

1. Espacio compartido vs cupo dedicado: fixture presupone cupo dedicado antes de producir. Si almacén lleno y una receta consume 10 kg y produce 10 kg en ese mismo espacio, A = 0 lotes con espacio congelado antes de debitar, B = 1 lote si se permite liberación neta atómica. Acordar con #119/#120/#118 qué capacidad mide almacén/instalación y cómo validar la transacción; no fijar esa política con este banco.
2. Crecimiento y extracción: con recurso10, crecimiento4, techo12 y cosecha10, crecimiento limitado antes de cosechar deja2; cosechar primero y luego crecer deja4. Se suministra el primer snapshot como premisa aislada, no se implementa ni aprueba orden general, periodicidad, fórmula ecológica ni interacción con biodiversidad. Recurso finito no se regenera por la operación.
3. Trabajo: horas-persona enteras son sólo unidad candidata de la fixture. Si se autoriza trabajo fraccionado de 3 horas y coste2, cabe un lote; si un perfil exige una jornada indivisible de 8 horas, el mismo presupuesto no habilita una jornada. #45/#46/#34 y #118 deben acordar unidad/intervalo y asignación única, perfiles de productividad y retardo; no computar horas directamente a partir de afiliaciones ni confundir presupuesto con salarios.
4. Si el mismo recurso/espacio/trabajo/insumo alimenta dos actividades, ambas cotas aisladas pueden ser correctas pero no ejecutables simultáneamente. Resolver asignación, prioridad y desempate estable por ID con scheduler, #35 y dueños de contrato. No ejecutar dos veces el mismo presupuesto. Decidir normalización vs rechazo de líneas duplicadas, identidad de lote resultante, versión, fecha de origen/caducidad y custodia; no reinterpretar los datos guardados al cambiar receta. Se preservan decisiones pendientes de 119a/b.
5. Política de reserva caducada (liberar completa o sólo parte afectada), carga por modo, merma fraccional, titularidad y autoridad siguen pendientes. No se incorpora la regla de #138 ni se supone cierre de P0/P1.

## Evidencia reproducible de preparación

Node v22.16.0 y Git 2.47.3. `git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main` terminó 128 (Could not resolve host: github.com). Copia local aislada de cuatro archivos anteriores reconstruidos y dos nuevos, no checkout completo. Se verificaron los seis blobs locales con `git hash-object` y fetch de GitHub del commit de pruebas 12eb21ebcfa7bfb67db52924b53b291cd4f1f6c3:

| Archivo | Blob |
| --- | --- |
| inventory-119a.json | cfce5ba9415d562cf6d4defe8920931ea211972e |
| inventory-119a.test.mjs | f99dfb57f4be870f64f0df83f210a628a0fb08cb |
| inventory-119b.cases.json | 38dc5689f785980f5a0d5e784b7ea31f0e0d4d91 |
| inventory-119b.test.mjs | e209e79f251169804d45544b525f002ce6996460 |
| inventory-119c.cases.json | 2db2d747a001cae8586e47f4864da512a764430f |
| inventory-119c.test.mjs | ac2257d6f36770f09cedfc32c2c2d341486f5b09 |

Desde raíz de la copia aislada:

```sh
node --test docs/lab/fixtures/inventory-119c.test.mjs
node --test docs/lab/fixtures/inventory-119a.test.mjs docs/lab/fixtures/inventory-119b.test.mjs docs/lab/fixtures/inventory-119c.test.mjs
```

Observado 41/41 nuevas (1 metadatos, 5 perímetros de masa, 21 casos de capacidad, 4 testigos de tránsito/recurso/trabajo/fases, 8 negativos, 1 overflow y 1 estado pendiente); conjunto 89/89, salida 0, sin fallos, skips, TODO o cancelaciones. Las 48 anteriores se volvieron a ejecutar realmente sobre archivos con los mismos hashes. No hay primer tick divergente del motor: no se avanzó una sesión.

Control negativo real en copia desechable del test:

```sh
tmp=$(mktemp -d)
cp docs/lab/fixtures/inventory-119a.json docs/lab/fixtures/inventory-119c.cases.json docs/lab/fixtures/inventory-119c.test.mjs "$tmp/"
sed -i 's/Math.floor((usable-reserved)\/l.quantity)/Math.floor(usable\/l.quantity)/' "$tmp/inventory-119c.test.mjs"
node --test "$tmp/inventory-119c.test.mjs"
status=$?
rm -rf "$tmp"
test "$status" -eq 1
```

Esperado detectar uso de insumos reservados. Observado 39/41, 2 fallos esperados y salida 1, sin skip/TODO: primero `capacity witness: fish-reserved`, esperado 0 lotes vs observado 2; segundo `wood-partly-reserved`, esperado 3 vs observado 4. El test original conservó blob ac2257d6f36770f09cedfc32c2c2d341486f5b09. Se mutó un testigo aritmético, no un motor.

## Ejecución pendiente y handoff

Al aprobar contratos: adaptar a #35/#37/#38, validar produce real con líneas de versión/unidad y autoridad, comprobar selección FEFO y revalidación; comparar por fase saldos, trabajo, recurso, lotes, causalidad, recibos y RNG. Inyectar error de salida/espacio/overflow tras preparar insumos y exigir cero efectos parciales; repetir ID y payload, rechazar conflicto y probar guardado/replay sin reanclar oráculos. Probar competencia por presupuestos entre actividades y extracción finita/renovable según regla aprobada. Integrar recepción #120 y comprobar que la madera en tránsito no fabrica barcos; consumo físico/cobertura #119d/#122, no aprobar sostenimiento por una cantera aislada. Entregar referencias de recetas/versiones y límites a #118/#120/#121/#122, sin nuevo ledger, sin copiar stock ni datos ocultos.

Regresión global #31 y MARKET/MEDIEVAL no ejecutadas: DNS bloquea checkout y Node 24.24.0 fijado ausente. Repetir `node --test prototype/cabinet/market.test.mjs`, `node --test --test-isolation=none prototype/cabinet/medieval.test.mjs` y verificador #31 con toolchain autorizada. No se ejecutan motor, rollback real, replay, navegador ni móvil. CI-preview sólo filtra PR a main/dot/62-mobile-map-prototype; esta PR apilada no coincide. Validate-engine manual no se solicita; no se modifica CI ni publicación. #139/#141 y dependencias pendientes; no afirmar consenso, no fusionar, retarget a main, cerrar #119 ni marcar casillas. No iniciar 119d desde esta entrega.
