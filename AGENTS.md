# AGENTS.md · DIRAU

Estas reglas se aplican al repositorio completo. La [visión y el grafo de trabajo](https://github.com/Jonamarti/DirauGame/issues/1) y los [contratos y puertas de calidad](https://github.com/Jonamarti/DirauGame/issues/56) son la referencia. Si hay una contradicción, detén el cambio y documéntala en su issue antes de implementar.

## Alcance del POC

Una nación ficticia, cinco provincias SVG fijas y una partida local. Economía pública, sociedad, gobierno, políticas, elecciones y promesas. El jugador representa al Estado; una alternancia de gobierno no reinicia la nación, la población ni sus obligaciones. E09–E26 son visión futura: no implementarlos ni sembrar módulos vacíos. TypeScript, Vite y PWA son la propuesta del [ADR #29](https://github.com/Jonamarti/DirauGame/issues/29), no un stack ya aprobado o instalado.

## Antes de cambiar archivos

1. Lee la issue, sus dependencias y #56. Comprueba la rama base, PR abiertas y actividad reciente. Declara qué issue y archivos vas a asumir. Si hay solape, no edites hasta coordinar quién modifica el contrato.
2. Trabaja en una rama breve por issue. Abre PR vinculada y reporta base, cambios, limitaciones, pruebas reales y riesgos. No escribas la rama principal, fusiones, publiques, ni cierres issues sin validación y autorización.
3. No uses Codex, ChatGPT Work, servicios de pago ni el ordenador de la persona propietaria. En DIRAU están autorizados los runners Linux estándar de GitHub Actions en el repositorio público, siempre sin gastos, secretos en PR ni relanzamientos repetidos. Antes de publicar una rama, revisa qué workflows podría disparar. No extiendas esa autorización a otros repos, runners de pago o cambios de permisos.

## Arquitectura

- Núcleo determinista, ejecutable sin UI, sin I/O ni reloj de pared. No usar aleatoriedad global: inyectar semilla y conservar el estado RNG. No ciclos de imports ni un bus global de mutaciones.
- Separar comandos validados, eventos de dominio ordenados y consultas con snapshots de sólo lectura. La UI presenta resultados y emite comandos, no duplica reglas. El laboratorio consume el núcleo, no lo reimplementa.
- Identidades persistentes y versionado explícito. Rechazo sin mutar estado ni consumir RNG; repetición idempotente. Guardados con versión, cola y estado necesarios para replay. Un archivo corrupto no pisa la partida vigente.
- Define unidades y fronteras antes de cambiar reglas. Contabilidad en unidades menores enteras o decimal exacto, con conciliación. En calendario, semanas simuladas y cierre mensual civil único: nunca equiparar cuatro semanas a un mes.
- Toda consecuencia material debe poder explicarse por entradas, contribuciones y fase. No atribuir resultados a una esencia cultural, nacional o ideológica.

## Pruebas y puertas

Para cada mecánica: especificación → contratos → fórmula/unidades/invariantes → prueba que reproduce → implementación → validación aislada → integración → regresión → documentación → revisión. Incluye casos positivos, negativos y límites, resultado esperado de LAB, primer tick divergente cuando aplique y comandos que ejecutaste. Si la suite no existe, falló al arrancar o no tocó la condición, documéntalo: no equivale a pasar. No reancles baselines ni rebajes umbrales para integrar.

G0 arquitectura; G1 motor y laboratorio; G2 economía pública; G3 población y sociedad; G4 gobierno y políticas; G5 elecciones y promesas; G6 integración del POC; G7 experiencia mobile-first. Pueden adelantarse documentación, fixtures y prototipos ficticios desacoplados; no consolidar reglas que dependan de una puerta no validada.

Mantén en [#31](https://github.com/Jonamarti/DirauGame/issues/31) los comandos reproducibles, sus versiones y los límites de la evidencia. La primera CI verifica el prototipo y el empaquetador; no certifica el motor ni sustituye las pruebas en móvil real. Una vista previa autorizada puede llevar pruebas rojas si se empaqueta bien: muestra estado y SHA, y conserva los checks rojos. No publiques desde una PR ni conviertas una vista previa en versión estable. La publicación exige verificar Pages y su coste por separado; no habilites opciones de pago.
