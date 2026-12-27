# 121b · Pedido, reserva y despacho — preparación aislada

Refs #121 (121b solamente), #115, #1, #56, #30, #31, AGENTS.md. Base inmediata #151 (121a) ed9cf870c7ced442c6812b7c53a91ab2fc2a37f3; main observada 7170f20aaddcbf19a73826f7914d1233945a8ef9. G0 activa y dependencias sin aprobar. Declaración previa en #121, comentario 8121534832. PR apilada para reutilizar la fixture v2 de 121a sin modificar su rama. No código de producto ni cambios en prototipos, CI o archivos ajenos. Los datos no son una implementación, ni una aprobación de casilla.

## Contratos y coordinación

- #116/#105/#117: CommunityId/OperatorId y mandato explícito; referencias conocidas por actor, fecha civil, propósito comercial y paso revalidados en ejecución. No exigir reconocimiento diplomático para contratar; reconocimiento tampoco sustituye autoridad. No consultar verdad material para decidir qué mostrar. #123a conserva su propia autoridad territorial y contractual.
- #119, PR #139/#141/#154/#155: GoodId, catalogVersion, unidad mínima, lotes y reservas; stock físico, titular, libre y exportable protegido. Reservar no cambia stock, retirar al salir sí; el título no se transfiere al reservar o despachar. Handoff de #155 recogido en #121. No se importa ninguna rama pendiente.
- #120, PR #140: Route/Leg, CapacityBooking, Shipment y cupo compartido, carga equivalente, tránsito. #120 custodia, no vende. El banco supone perfil sintético 1000 g equivalentes por kg de trigo y un intervalo compartido; no fija conversión global ni calendario de ocupación.
- #41/#42 poseen cuentas/fiscalidad; #121 sólo obligación y referencias de hold/escrow. Sin tasas ni coste de transporte en este banco. #35/#34/#37 controlarán comandos, reloj y persistencia. El orquestador prepara y confirma cambios multidominio o ninguno; no hay otro ledger.
- MARKET/MEDIEVAL y #101 aportan evidencia experimental de contrapartes finitas y conservación; no se reutiliza entrega inmediata del prototipo ni se tocan las reglas 1–7.

Main ha avanzado por #153/#156 (maplab y empaquetado), sin solape. Revisadas PR abiertas (29 en la primera comprobación de esta continuación, incluidas las nuevas #157/#158; ninguna modifica los tres archivos declarados). Se conserva la base fijada de #151 sin rebasar ramas ajenas. CI-preview sólo se activa para PR hacia main o dot/62-mobile-map-prototype; esta PR apilada no coincide. validate-engine requiere dispatch manual: no se lanza. No publicación.

## Oráculos antes de implementación

Archivo trade-121b.cases.json v1, seed 121, usa directamente trade-121a.json v2 para pedido, apertura y resultados de referencia. Los arrays describen snapshots esperados del banco; columnas: stock/reserva comercial/cupo comercial en g equivalentes/tránsito/destino/caja comprador/escrow/caja vendedor/pedidos comprometidos. Las reservas locales y ajenas y la ocupación previa son inputs externos conservados, no saldos adicionales. La ocupación comercial sigue contabilizada en el intervalo de salida del test, sin resolver expiración ni liberación futura.

Perfil entero exacto sin redondeo de precio: pedido 30 kg por 2 u menores/kg = 60 u, vendedor 100 kg y 10 u, comprador 100 u. Sin tasa/porte. El contrato se admite por fecha de conocimiento en [2026-01-08,2026-01-29). La columna admit sólo testea requisitos conocidos de identidad/contacto/mandato/acceso/ruta/vigencia; no significa pedido confirmado ni respuesta pública sobre stock oculto. Unknown no equivale a denied; no se compromete en este perfil hasta tener evidencia suficiente. La política de exploración y caducidad de observaciones queda a #105/#117.

| Punto | Stock vendedor | Reserva | Cupo | Tránsito | Destino | Caja comprador | Escrow | Caja vendedor |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Inicial | 100 | 0 | 0 | 0 | 0 | 100 | 0 | 10 |
| Reserva/compromiso | 100 | 30 | 30000 g eq | 0 | 0 | 40 | 60 | 10 |
| Salida | 70 | 0 | 30000 g eq | 30 | 0 | 40 | 60 | 10 |

Mercancía global 100 kg (incluido tránsito); dinero global 110 u (incluido escrow); reserva es subconjunto, no mercancía nueva. En fase de compromiso se preparan conjuntamente stock/reserva, cupo y hold; si una guarda falla, no cambia el snapshot previo. En fase 5 de #115 se revalidan condiciones y se confirma retirada/traspaso de custodia a #120 una sola vez. No pago ni recepción en fase de salida. Fases 1/4 deben acordarse con orquestador; no fijar scheduler de producto. Las revalidaciones después de hold comprometido son testigos del instante del fallo: retener compromisos referenciados al pedido para resolución posterior, sin generar nueva salida ni pago; no confundir con huérfanos ni decidir política de cancelación/retorno de 121c. Antes de recibir informe autorizado, las dos vistas idénticas (ruta realmente abierta/cerrada) tienen igual admisión conocida; no se prueba proyección real ni latencia.

Exportable = max(0, stock - reserva local - otras reservas - max(0, necesidad local - reserva local) - suelo). Stock 100, necesidad 30, local ya reservado 20, otras 10, suelo 20 => 40 exportables; suelo 35 => 25, insuficiente para 30. No doble resta. Cupo libre = capacidad del pool - ocupación previa; con 50.000 g, 20.000 ocupados permite 30.000, 20.001 no. Exactitud de dinero y unidad se hereda de 121a: no convertir precio/cantidad con flotantes, validar overflow de productos/sumas antes de commit. Este banco no introduce unidades nuevas, ni fija redondeo de perfiles modales.

Compra exacta vs parcial: 30 solicitados, exportable 25, cupo 20 kg eq, caja 50 u => máximo 20 kg. A (exacta): 0, sin hold; B (parcial expresamente autorizada): 20 y hold 40, pendiente 10. Ambas opciones son oráculos, no política aprobada. No asumir permiso parcial tácito. Repetir ID/payload igual devuelve recibo previo; mismo ID/payload distinto da conflicto sin cambios. Los testigos de repetición son postcondiciones, no ejecución de idempotencia. Rechazo real no debe consumir RNG; verificar con #35/#37 cuando se apruebe integración.

## Evidencia local reproducible

Node v22.16.0, Git 2.47.3. Comando desde raíz de copia aislada:

```sh
node --test docs/lab/fixtures/trade-121a.test.mjs docs/lab/fixtures/trade-121b.test.mjs
git hash-object docs/lab/fixtures/trade-121b.cases.json docs/lab/fixtures/trade-121b.test.mjs
```

Esperado/observado 72/72, salida 0, sin fallos, skips, TODO ni cancelaciones: 40 anteriores repetidas y 32 nuevas (24 casos de reserva/salida, un esquema, uno de referencia padre, uno de vista conocida, dos de revalidación, dos de repetición y uno de parcialidad). 8 positivos, 16 negativos de la matriz, incluyendo límites exactos de stock/caja/cupo, operador privado/intermediario, vigencia, ausencia de contacto o autoridad, ruta y permiso conocidos, lote, necesidad local. Sin primer fallo en original. Hashes locales de los blobs de 121b: 40a8306bdf3cafee4306b0056e44f906d730590a y 23f690c278322577ea9cf80ef2390b9eef8de98e. Los dos blobs padre se cotejaron con #151: dfef59e6be691fe78ebdc9cb0947507c01409676 y 0f026fb182d090c5bf30b52252c602ddb23b7aa9.

Dos mutaciones independientes en copias desechables (copiar fixture padre, fixture 121b y test a directorio temporal; ejecutar node --test trade-121b.test.mjs):
1. Sustituir en material el predicado x.capacityG - x.occupiedG >= por x.capacityG >=. Observado 31/32, salida 1, primer y único fallo shared-capacity-short (prepare true vs false).
2. Restaurar test original; en la fila stock-short cambiar held[5] de 100 a 40 y held[6] de 0 a 60. Conserva total monetario pero deja escrow huérfano. Observado 31/32, salida 1, primer y único fallo stock-short, no orphan reservations or funds. Ambos controles detectan la discrepancia prevista.

git ls-remote https://github.com/Jonamarti/DirauGame.git refs/heads/main devuelve 128 (DNS: Could not resolve host). No checkout íntegro ni Node 24.24.0 disponible; no ejecutadas regresiones MARKET/MEDIEVAL, #31 completa, Android, motor, rollback real, replay, seguridad de publicación de informes, ni integración #116/#119/#120/#41. No se acredita el SHA actual de main. Pruebas sobre oráculos de datos/aritmética únicamente; no hay primer tick divergente real. Pendientes: revisión de contratos por propietarios, política de pedidos parciales, permisos observados/materiales, caducidad de reservas, modalidad de ocupación, liquidación y cancelaciones (121c), idempotencia y evidencia de producto. No iniciar 121c–e desde esta entrega ni aprobar casillas.
