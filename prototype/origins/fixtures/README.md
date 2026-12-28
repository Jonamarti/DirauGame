# Referencias históricas de Orígenes

Copias literales, sólo para pruebas, de `prototype/origins/core.mjs`:

- v1: [67c4912e7d93f70214f331b2f041c948a2f8cba8](https://github.com/Jonamarti/DirauGame/blob/67c4912e7d93f70214f331b2f041c948a2f8cba8/prototype/origins/core.mjs), blob `07742953fb0515b049521756eb2838e63fb358a7`.
- v2: [6b37b0115909f83538f80f1f28e6dc36b10fe2fe](https://github.com/Jonamarti/DirauGame/blob/6b37b0115909f83538f80f1f28e6dc36b10fe2fe/prototype/origins/core.mjs), blob `ed62bfd84231306ea4812a0bb5afd727cb5d22d2`.

No se importan en el motor ni se empaquetan en la preview. No actualizar estas copias al cambiar el motor. Los tests ejecutan las referencias originales y comparan estados y opciones completos después de cada orden; únicamente se eliminan campos añadidos para presentar las versiones antiguas. v1 no tiene ahumado manual ni campo de tribu en el guardado. La referencia v2 se usa con archivos v2, no para reinterpretar v1.

v3.json conserva el archivo y la huella SHA-256 de JSON.stringify(view()) tras cada orden, obtenidos con Node del árbol original 4170d3eaf2453d8b010b27d8c46165c489b937fe. Se extrajeron con git show los módulos core.mjs (blob 0fe95fcd2a00f69c01c2bdc6cbf963d90cb3597b) y knowledge.mjs (f6187624107ad6e30387a5e062d23b395346189c) en un directorio temporal independiente del candidato. No regenerar desde el motor bajo prueba.

v4-first.json se obtuvo del árbol original 7f9249d87317f71a260f226112543bd07874fc55 mediante git archive y el módulo game.mjs de #222 en una carpeta temporal. Guarda la primera expedición a h9 con llegada pendiente en h12, antes de añadir la segunda comunidad.

v4-valley.json conserva las reglas 2 de da0cb8434fd780ce7a0c4293ac3dc6c050e88141 antes de la ampliación mundial. Generado con el módulo game.mjs original tras planificar, reservar y enviar cuatro residentes, 22 raciones y 10 haces a Pinar y avanzar nueve horas. La prueba comprueba recarga sin migración automática y ampliación voluntaria sin perder la llegada.
