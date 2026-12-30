# Paridad de la campaña continua

Corte de la integración táctica experimental #115 y #160, sobre c19b1a4. Revisar la fila afectada al cambiar una regla. «Integrado» indica comportamiento jugable en la campaña. «Parcial» identifica un alcance menor. Los ensayos de otras épocas se indican por separado. Un guion indica que no se identificó un equivalente en el escenario revisado.

| Sistema | Mundo moderno y laboratorios de cabinet | Orígenes v4 | Continuo | Qué conservar y dependencia siguiente |
|---|---|---|---|---|
| Tiempo | Cierre mensual civil, semanas y motor horario | Cola horaria con prioridad y secuencia | Integrado, agenda v4 y cierre diario | Añadir liquidación mensual al abrir tesorería |
| Territorio | Provincias, zonas y corredores | Localidades y rutas del escenario | Integrado, geografía, niebla y control por celda | Pasos por arista apoyados en la red hídrica |
| Edificación | Infraestructura y servicios regionales | Construcción con reservas | Integrado, elección de parcela, capacidad y expansión | Huellas y densidad requieren parcelas persistentes |
| Censo | Cohortes por zona y actividad, altas y defunciones en mercado | Residentes, viajeros y personas reservadas | Parcial, presentes, menores, reservas locales, ausentes y heridos en expedición (#229) | Edad de los fundadores, vejez y mortalidad necesitan cohortes datadas |
| Trabajo | Sectores, empleados públicos y paro | Asignación, jornada y personas libres | Seis oficios con reservas de taller, porte, obra, estudio, expedición y guardia | Jornadas opcionales con fracciones, previsión, estaciones y límites por sede. P0.2 ampliará las reservas por parcela (#229) |
| Bienestar | Servicios, encuestas, ayudas y consumo | Alojamiento y déficit alimentario | Parcial, vivienda, previsión a 30 días, ayuda y moderación con demora | Salud y enfermedad requieren exposición y dietas por grupo |
| Producción | Insumos y transformación en mercado y ferrerías | Herramientas, terreno y cosechas | Parcial, tres bienes básicos, tablones, carbón vegetal y fundición de cobre y estaño, aleación y equipo de bronce transportable | Desgaste gradual, herramientas y forja de hierro y acero |
| Inventario | Existencias por operador y origen de movimientos | Saldos libres y retenidos | Integrado, almacenes, carga, historial y conciliación por ámbito | Separar deterioro, capacidad e inventario militar |
| Transporte | Intercambio regional y exterior | Porteadores y carga con llegada | Rutas con adultos, carga limitada, tránsito, entrega y regreso horario | Compartir adultos y capacidad de vehículos con logística militar |
| Mercado | Precios, compras y cadena de suministro | Economía local sin mercado general | Parcial, trueque y envíos programados | Demanda, oferta y precios necesitan excedentes locales y transporte |
| Hacienda | Presupuestos, impuestos y tesorería | — | Pendiente | Desbloquear con instituciones fiscales, moneda y cierre mensual |
| Aprendizaje | Capacidades de cada escenario | Diez saberes, experiencia, ensayo con materiales y difusión local | Parcial, 15 tecnologías, eras, prioridades automáticas y objetivos con requisitos, práctica local, adaptación, seis rangos por oficio y desbloqueos globales | Añadir transmisión por viajeros, pérdida y docentes |
| Contacto | Relaciones exteriores de escenario | Gestos, intérpretes, memoria y propuestas de 48 h | Parcial, últimos avistamientos fechados, viaje, negociación, confianza, alianzas y dos duraciones de tregua | Añadir lenguas e intereses propios |
| Gobierno | Consejo, políticas, crisis, elecciones y promesas | Consejo local y unión negociada | Pendiente | Autoridad local, leyes y legitimidad antes de representación nacional |
| Guerra | Personal militar agregado, bloqueo en ensayo medieval | Disputa y mediación civil | Parcial, milicia, técnicas de armamento, equipo consumible, órdenes por ronda, guardia local y refuerzos vecinos, saqueo, paz y tregua | Fabricación y desgaste del equipo, fatiga, heridas persistentes, columnas rivales, asedio y ocupación requieren inventario y guarnición censada |

## Evidencia para mantener la matriz

- Mundo moderno aporta [cohortes](../../cabinet/POPULATION.md), [mercado](../../cabinet/MARKET.md), [servicios](../../cabinet/SERVICES.md), [mandatos](../../cabinet/TERMS.md) y [puertos](../../cabinet/MEDIEVAL.md). Las variantes de reglas no funcionan todas a la vez.
- Orígenes v4 documenta [jornada](../v4/economy.md), [viaje](../v4/travel.md), [aprendizaje](../v4/learning.md) y [contacto](../v4/contact.md).
- En continuo, contrastar cada fila con las pruebas del módulo y con [la campaña de navegador](browser.mjs). El único reloj importado directamente desde v4 es el de la agenda. La similitud de un panel no certifica que las reglas sean iguales.
