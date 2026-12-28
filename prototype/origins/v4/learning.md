# Orígenes v4 · aprendizaje local

Prototipo civil aislado para #21 y #218. Los diez saberes, disciplinas, requisitos y costes de ensayo proceden del catálogo v3. Cada fila de requisitos pide una alternativa y deben satisfacerse todas las filas. Los IDs son los índices del catálogo. Las ideas están a la vista desde el inicio para que se pueda escoger una prioridad incluso antes de reunir los medios.

## Contrato y unidades

- `initLearning(t)` inicializa el estado de una localidad una sola vez. Las demás funciones reciben una localidad inicializada. El estado se conserva en JSON junto al inventario del poblado.
- `assign(t, node, people)` fija la única prioridad de estudio local con un ID de nodo y un número entero de personas libres. Rechaza IDs inválidos, cantidades inválidas y asignaciones positivas a saberes ya difundidos. Cero suspende la prioridad si corresponde al nodo indicado. Al reasignar se conservan horas y materiales ya empleados.
- `study(t)` resuelve una jornada y devuelve el número de trabajadores efectivamente ocupados. Una localidad inoperativa o con un bloqueo no usa trabajadores. Las reservas reducen las personas libres, aunque la prioridad se hubiera fijado antes.
- `lessons(t)` devuelve fichas por ID sin mutar el estado. `stage` muestra Idea, Experimentación, Dominio, Difusión o Difundido. `progress` es un porcentaje entero del trabajo conjunto de ensayo y difusión, redondeado hacia abajo. `eta` indica jornadas hasta completar la difusión. Es 0 si se completó y null ante un bloqueo. La estimación mantiene la asignación y los medios presentes y proyecta la XP. `block` muestra el motivo en español o una cadena vacía. `assigned` expresa personas asignadas, `xp` es la experiencia de la disciplina, `done` indica difusión completa y `available` indica que el saber difundido tiene sus medios físicos disponibles.

## Jornada

Cada persona aporta como máximo 8 horas físicas. Una jornada aporta por trabajador 8 horas efectivas más una por cada 4 puntos de XP previa en la disciplina. La XP local aumenta un punto por trabajador que participa, hasta 16. El ensayo requiere 24 horas efectivas en las raíces y 40 en los demás casos. La difusión local requiere 16 horas efectivas después del dominio y comienza, como pronto, en la jornada siguiente. El excedente de una fase se descarta. Solo se ocupan las personas necesarias, redondeadas hacia arriba, y la última puede aportar menos de 8 horas físicas. Al terminar la difusión, se libera la prioridad.

Los requisitos del grafo se cumplen con saberes difundidos en el propio poblado. El primer avance del ensayo descuenta de una sola vez los haces y raciones indicados por el catálogo. Las raciones deben ser libres y dejar una por residente. Trampas, Siembra y Rotación requieren además una herramienta libre para ensayar y para usar la práctica difundida. La herramienta se comprueba cada jornada de ensayo y queda en inventario. La difusión es oral. El saber Herramientas permite encargar su fabricación al difundirlo y solo está materialmente disponible para usarlo cuando hay una herramienta física libre. El estudio no produce ni transfiere bienes.

Los umbrales son sintéticos. Se modela difusión dentro de cada localidad. Los saberes de otra localidad y los efectos económicos de v3 quedan fuera de este módulo.

## Verificación

Ejecutar `node prototype/origins/v4/learning.test.mjs` desde la raíz. Los casos incluyen reservas y escasez, requisitos AND/OR, reasignación y suspensión, diferencia entre dominio y disponibilidad material, límites de trabajo, XP y replay al guardar durante un ensayo.
