# #121 · Preparación comercial consolidada (no aprobada)

Referencias #121, #115, #1, #56, #30, #31 y AGENTS.md. Alcance declarado antes de editar: [8124409249](https://github.com/Jonamarti/DirauGame/issues/121#issuecomment-8124409249); actualización de base [8124429889](https://github.com/Jonamarti/DirauGame/issues/121#issuecomment-8124429889). Autorizada la **preparación de la PR**, no su fusión ni la aprobación de contratos. G0 activa. Base de trabajo `a97e3a88ac8eeaa89ae4b6f00d133af7af80d599`, que incorpora la preparación logística #197; el avance desde 721cfcf335328fa09d2a70c882accefa08475f96 añade 19 rutas de logística sin solape. No confundir documentación incorporada con aprobación de motor.

## Alcance e índice

Esta rama contiene los 18 archivos exactos de #195 (`45a388049c0d595b5d9bc631334eed8eeb718f9f`), por referencia de blob, y únicamente este índice nuevo. No modifica ningún archivo existente de main. No añade funcionalidades, ni cambia fixtures, ni migra catálogo o reloj. No importa ramas de terceros ni modifica CI. Se conservaron las 53 PR abiertas observadas inicialmente, las nuevas #197/#198 no solapan; al actualizar base, #197 ya integrada por otra operación, 52 PR abiertas. Las seis PR originales de comercio conservan sus commits, estado y revisiones: mantenerlas como trazabilidad, **no fusionarlas en paralelo con esta candidatura**.

| Entrega | PR de origen | SHA de evidencia | Documento | Pruebas |
| --- | --- | --- | --- | ---: |
| 121a | #151 | ed9cf870c7ced442c6812b7c53a91ab2fc2a37f3 | [Contrato](comercio-121a.md) | 40 |
| 121b | #161 | 339553c0ee5288922a901adeb6c075c26e066fb0 | [Pedido y despacho](comercio-121b-preflight.md) | 32 |
| 121c | #177 | 728c86c01b83a29738228970545b9227d797f7c5 | [Recepción y liquidación](comercio-121c-preflight.md) | 37 |
| 121d | #180 | da5d72bf8d3fd89ffe82cf1482c71af5036d2161 | [Recurrencia y trueque](comercio-121d-preflight.md) | 36 |
| 121e | #187 | a319b78fa55990909b4ff31ff756fa0d057a09f5 | [Evidencia y handoff](comercio-121e-preflight.md) | 40 |
| Auditoría C1–C9 | #195 | 45a388049c0d595b5d9bc631334eed8eeb718f9f | [Correcciones](comercio-121-audit-corrections.md) | 99 |
| Total | | | | 284 |

Las correcciones son suplementarias y se ejecutan con todas las suites originales. Cuando un comparador anterior no cubre C1–C9, usar las guardas adicionales de auditoría; no tratar el verde de una sola suite padre como aceptación. Los ejemplos de TC1–TC6 que siguen no sustituyen los perfiles sintéticos de las fixtures.

### Manifiesto de blobs reutilizados

| Ruta | Blob SHA |
| --- | --- |
| `docs/design/comercio-121-audit-corrections.md` | `fdd206f432e71cf3c3cea22b1b748ba5551cbdd8` |
| `docs/design/comercio-121a.md` | `1f48d7c9cce44502bea61632ed840d47a3b72ad8` |
| `docs/design/comercio-121b-preflight.md` | `32e3a4e09fd987c86f52d1ed6e2d56624581fe13` |
| `docs/design/comercio-121c-preflight.md` | `0c7cc7d299f297162bbdfff539c219eac27f0d05` |
| `docs/design/comercio-121d-preflight.md` | `0d9785a059a6525885f057fd3a1cc57dd043de8e` |
| `docs/design/comercio-121e-preflight.md` | `8de4779802de6a90fb586d4bbb1e62f0271b1aad` |
| `docs/lab/fixtures/trade-121-audit.cases.json` | `c4712f54af2e4bc99f409a0f1e6bca76b1eb4499` |
| `docs/lab/fixtures/trade-121-audit.test.mjs` | `c43c0082152a09d17fa6aa29c9e1aeba4bc48424` |
| `docs/lab/fixtures/trade-121a.json` | `dfef59e6be691fe78ebdc9cb0947507c01409676` |
| `docs/lab/fixtures/trade-121a.test.mjs` | `0f026fb182d090c5bf30b52252c602ddb23b7aa9` |
| `docs/lab/fixtures/trade-121b.cases.json` | `40a8306bdf3cafee4306b0056e44f906d730590a` |
| `docs/lab/fixtures/trade-121b.test.mjs` | `23f690c278322577ea9cf80ef2390b9eef8de98e` |
| `docs/lab/fixtures/trade-121c.cases.json` | `a612ccf92212a186894f9da7bd61d9dc2948045d` |
| `docs/lab/fixtures/trade-121c.test.mjs` | `c659c7ecf5163e36ce9ae6c770d121d390a4b60d` |
| `docs/lab/fixtures/trade-121d.cases.json` | `3f0d9d27a26f9b2ff0351ffa9f92546e82d5c14a` |
| `docs/lab/fixtures/trade-121d.test.mjs` | `9406fdb9462ca6aa910c1d8b76015cf985ab5a9b` |
| `docs/lab/fixtures/trade-121e.cases.json` | `a9df287e009eb7842b3bdcdc6878c9ef8d77601d` |
| `docs/lab/fixtures/trade-121e.test.mjs` | `e10e03cbee5b27bcb7fc5ce5f8a4534d41e51bc4` |

## Decisiones compartidas pendientes de aprobación

Fuente: [TC1–TC6 en #121](https://github.com/Jonamarti/DirauGame/issues/121#issuecomment-8124272613), [D1–D3 en #120](https://github.com/Jonamarti/DirauGame/issues/120#issuecomment-8123987793) y [consolidación logística #197](https://github.com/Jonamarti/DirauGame/pull/197). La incorporación documental de #197 no aprueba sus decisiones. Este índice registra preferencias de diseño para revisión, no nuevas reglas de producto. No se constató aprobación expresa de propietarios en la revisión anterior.

| Propuesta | Preferencia candidata / criterio de aceptación | Responsables pendientes |
| --- | --- | --- |
| TC1 Catálogo | #119 posee GoodId, unidad/versión, masa y vida útil. Preferir grain para el banco si el dueño confirma; si wheat representa bien distinto, alta explícita, no alias ni doble stock. Wood de #154 es definición reducida, no catálogo modal completo. #120 posee perfiles y capacidad efectiva (flujo, vehículos/pasos, terminales, masa/volumen/plazas independientes). Sin perfil/catalogación acreditados no comprometer operación. | #119/#120 |
| TC2 Caducidad | expires excluyente, baja de utilidad única por custodio; nunca rejuvenecer ni cobrar por mercancía no aceptada. Representación física A (baja en tránsito) o B (segregado no utilizable y baja única posterior) sigue pendiente. La pérdida de utilidad no libera capacidad física o histórica automáticamente. Contrato/reserva expirados no autorizan nuevos compromisos; obligaciones vivas no desaparecen. | #119/#120/#41 |
| TC3 Parcialidad | Pedido íntegro por defecto; parcial requiere consentimiento explícito. Preferencia A: cada recepción neta aceptada transfiere título y liquida incremento atómico, con retención de fondos de obligaciones vivas; B (aceptación conjunta final) sigue alternativa. Cierre del envío no cierra pedido. No reembolsar por ETA, bloqueo o mes nuevo. | #119/#120/#41 |
| TC4 Contabilidad y fiscalidad | Una moneda por obligación, menores enteros y exactos. #41 dueño de cuentas, #42 política fiscal; separar mercancía, tributo y porte devengado. Propuesta de ensayo ad valorem acumulada, no reemplaza tarifa fija de 121c ni #42a. Base, vigencia, redondeo, reversos, costes y riesgo quedan por confirmar. | #41/#42/#43 |
| TC5 Tiempo y autoridad | Un reloj común. Mantener perfil civil #115 de las fixtures; futuro continuo candidato #185 requiere decisión de precedencias y suborden, no renumeración. Revocación no revierte acto ya confirmado; recepción no confirmada revalida permiso material. Expiración natural excluyente, frontera mensual atribuida al nuevo periodo como propuesta. Mandato operador-comunidad, derechos de paso/terminal y vista conocida #105 sin alterar soberanía. | #34/#35/#43/#56/#162/#116/#105 |
| TC6 Hecho físico y atomicidad | Enlace pedido, envío, ejecución de tramo, línea, clase de hecho, lote, versión, destino, fecha y neto. Para varios hechos parciales legítimos en una misma línea/ejecución se necesita discriminador físico estable y deltas no solapados; un nuevo ID comercial no autoriza doble cobro. #120 custodia, #119 stock/título, #41 cuentas, #121 obligación/recibo. Confirmación indivisible y causal; persistencia, rollback y reintento reales pendientes. | #120/#119/#41/#35/#37 |

Ejemplos candidatos adicionales del comentario TC1–TC6, **no nuevas fixtures versionadas**:

- 30 kg solicitados, stock exportable 25, capacidad acreditada 20, caja 50 a 2: exacto rechaza sin hold; parcial expresamente autorizado 20 kg y hold 40, resto 10 pendiente sin deuda automática.
- Pedido 30×2, sin tasas: aceptar 10 paga 20 y retiene 40; aceptar otros 15 paga acumulado 50 y retiene 10; sólo al resolver pérdida definitiva de 5 y todo el pedido devuelve 10. Custodia segregada o mero arribo no constituyen aceptación.
- Pedido 50×2 plenamente resuelto, sin tasas: 45 útiles aceptados => pago90/devolución10; 0 => 0/100. Si quedan obligaciones no resueltas, no liberar fondos unilateralmente. Conservación de 100 unidades físicas: 50 origen+50 pérdida (A), o 50 origen+45 segregadas+5 pérdida hasta disposición (B); destino útil 0.
- Perfil fiscal de ensayo: Q cantidad contratada, p precio menor, r tasa bp entera 0..10000, F tope de porte. T(A)=floor(A*r/10000) con intermedios exactos; H=Q*p+T(Q*p)+F. Para a aceptadas acumuladas, G=a*p, porte devengado f<=F, R=H-G-T(G)-f. R permanece retenido mientras haya obligación viva y sólo se devuelve al resolverla; pagos incrementales por diferencia con acumulados anteriores. Para Q30,p2,r1000,F4: H70; aceptar30 => bien60, arancel6, porte4; aceptar25 =>50,5,4 y devolución11 al cierre. 0 aceptadas con porte devengado4 => devolución66; sin porte devengado =>70. Sobre la misma base/versión, 3+7 u al 10% genera impuesto incremental 0 y 1, no 0 y 0. No resolver política fiscal real, cambios retroactivos, redondeo general, devolución de tributos o costes fallidos por esta fórmula.
- Vigencia [from,until): una reserva con until=t no autoriza nueva salida en t. Dos perfiles de revocación y llegada simultáneas requieren decisión; no hacer retroactivos actos válidos ni acreditar suministro por previsión. Cierre mensual por hechos efectivos del intervalo civil, sin consumo/cobro retroactivo (propuesta TC5).
- Los bancos LAB TRIGO seed121 y futuro LAB-SET-02 seed12502 no son el mismo escenario ejecutado. #122, #124 y #108 reciben referencias y observaciones autorizadas, nunca duplican stock, caja, grafo ni información oculta.

## Evidencia de esta consolidación

Node v22.16.0, Git 2.47.3. Reejecución de la copia aislada /tmp/dirau121-audit con los doce blobs exactos de fixtures/tests de #195, cotejados con el manifiesto antes y después:

```sh
node --test docs/lab/fixtures/trade-121*.test.mjs
git hash-object docs/lab/fixtures/trade-121*
```

284/284, salida 0, sin fallos, skips, TODO ni cancelaciones. Las 14 mutaciones independientes descritas en [C1–C9](comercio-121-audit-corrections.md) se reejecutaron en copias desechables: salida 1 y fallo en la suite de auditoría en las 14. C1 282/284 (C1 terminal domain R3), C3 original 280/284 (C3 parent receipt matches authoritative fact); las otras 12, 283/284. El script local de mutaciones no forma parte del repositorio; reproducir modificaciones y comandos de ese documento. No se reanclaron fixtures.

Reejecutado el script temporal de TC1–TC6 `/tmp/dirau121-decisions.HwsWrb/decisions.test.mjs`, blob local 8691bfb352ae5d9a81e84c282ba66258049866ff, con `node --test`: 27/27, salida 0. Fórmulas y vectores en comentario TC1–TC6; no se publica el script ni se suma a las 284 pruebas versionadas. Es evidencia aritmética independiente.

Convivencia con #197: árbol de main contiene los 12 blobs de fixtures/tests logísticos y no comparte rutas con comercio. El intento de copiar /tmp/dirau120-review falló porque la copia local no existe en este entorno; el comando combinado sólo ejecutó las 284 pruebas de comercio. **No se han ejecutado 573 pruebas conjuntas**. Las 289 logísticas son evidencia registrada por su responsable, no reejecución propia ni prueba de integración. `git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main` volvió a fallar con salida 128 (DNS). Falta Node fijado 24.24.0, checkout completo, regresión global #31, motor, persistencia/replay, idempotencia/rollback y verificación móvil real. No hay tick divergente del motor: sólo divergencias de comparadores de datos.

CI-preview de PR a main puede iniciar unit/browser Linux estándar, sin publicación Pages; sólo verifica empaquetador/prototipo móvil, no trade. No se lanza validate-engine manual. No tratar su verde como evidencia de comercio o de G0/G1.

## Revisión antes de integrar

- Confirmar que el diff es sólo 18 blobs preservados + este índice, revisar main actual y no mezclar con fusiones paralelas de las seis PR de origen.
- Revisar TC1–TC6 y D1–D3 con sus propietarios; aislar como propuestas las decisiones no resueltas. No afirmar que #197 autoriza aplicar reglas al motor.
- Revisar evidencia de preparación y solicitar autorización expresa antes de fusionar. Si se autoriza integración exclusivamente documental, conservar trazabilidad y resolver PR de origen sólo con autorización, sin marcar #121a–e aprobadas ni aprobar puertas.
- Integración de motor, validación de #31 y LAB de producto sólo con contratos/puertas aprobados y entorno disponible.

No modificar main, fusionar, cerrar issues ni aprobar casillas o puertas desde esta preparación.
