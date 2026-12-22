# DIRAU · Gobernar una nación que sobrevive a sus gobiernos

Propuesta de diseño para #1 y #56. La primera prueba en #62 es una maqueta independiente. Las ideas de largo plazo conservan sus dependencias y no añaden condiciones a G0.

## Qué permanece tras perder el poder

El jugador dirige el Estado a través del gabinete en funciones. Al perder una elección se conservan infraestructuras, población, deuda, contratos y conflictos. Cambian los ministros, la coalición y las acciones autorizadas. Una promesa incumplida sigue en el historial del partido que la hizo. Los personajes pueden influir en una negociación sin que su muerte termine la partida.

En la primera partida usamos las elecciones del POC. Más adelante (#19), separar jefatura del Estado (monarquía o república), acceso al poder y límites del ejecutivo. Una monarquía puede tener elecciones competitivas. En un régimen militar la lealtad del mando puede sostener al gabinete mientras caen legitimidad y cooperación civil. Registrar por separado voto, abstención, apoyo al gobierno, respaldo empresarial, control militar y simpatía insurgente. No convertir automáticamente el malestar en rebelión.

## La provincia marca el límite del zoom

La nación permite comparar provincias. Al seleccionar una se distinguen los usos del suelo con edificios grandes y reconocibles. Las zonas son porciones estadísticas de la provincia, sin alcaldes, presupuestos ni simulación de pueblos. Un puerto y su interior agrícola pueden compartir provincia. El terreno determina qué rutas son posibles. Las condiciones materiales y las decisiones explican el apoyo.

En #46–#49 cada residente cuenta una vez al agregar población aunque pertenezca a varios grupos. Ponderar una encuesta provincial por población encuestada y las urnas por votos emitidos. Ejemplo de la maqueta en Ría, con cobertura universal ficticia de la encuesta de preferencias excluyentes. Un 40 % reside en el puerto y un 60 % en el cinturón industrial. El respaldo al gabinete es 0,40 × 65 + 0,60 × 40 = 50 %. La fracción restante tras gobierno e insurgencia queda sin alinear. Son cifras inventadas que permiten ensayar la vista.

## Experimento aislado de transporte

En #62, comparar una semana de importación de hierro a Ría. Toneladas enteras, sin inventario inicial, tránsito ni pérdidas. Un pedido máximo de 100 t se despacha sólo si hay capacidad de extremo a extremo. Entrega = mínimo de pedido, capacidad marítima, descarga, centro logístico y flota. Cada camión disponible mueve 10 t en un único viaje semanal. El resto del pedido se queda en origen. Mostrar todos los límites empatados por debajo del pedido. Cada ajuste recalcula la misma semana. Salir del prototipo descarta el ensayo.

| Flota | Centro (t) | Puerto (t) | Barcos (t) | Entrega (t) | Sin servir (t) |
| --- | --- | --- | --- | --- | --- |
| 0 | 60 | 80 | 100 | 0 | 100 |
| 1 | 60 | 80 | 100 | 10 | 90 |
| 10 | 60 | 80 | 100 | 60 | 40 |
| 10 | 100 | 80 | 100 | 80 | 20 |
| 10 | 100 | 100 | 100 | 100 | 0 |

Al llegar a #11 y #12, añadir una ruta terrestre y capacidad compartida. Si dos pedidos de 70 t comparten 100 t, entregar como máximo 100 t sumadas. Decidir prioridad contractual antes de repartir. Reconciliar stock final = inicial + entradas − salidas − consumo − pérdidas. Registrar tránsito por separado, impedir contar dos veces el mismo cargamento al descargarlo y trasladarlo. Cada ampliación tiene plazo, coste y mantenimiento. Una concesión privada cambia quién financia, cobra y asigna capacidad. Nunca crea una flota instantánea.

## Pruebas que conectan los sistemas

1. **POC**. Mantener la comparación de educación de #1 con la misma semilla. Seguir caja, cobertura, bienestar y apoyo por provincia hasta la siguiente elección. Repetir con otra distribución de necesidades manteniendo la inversión total.
2. **Coaliciones**. Comparar un subsidio inmediato y una promesa verificable. Seguir beneficiarios, financiación, oposición desplazada y credibilidad al vencer. Las élites relevantes dependen de la propiedad y las instituciones de la época.
3. **Conflicto interno**. Separar simpatía, organización y control territorial. Probar concesiones, servicios, amnistía y medidas de seguridad con costes, retardos y respuesta de víctimas y facciones. Una insurgencia de baja intensidad puede desmovilizarse o derivar en guerra civil. Ninguna acción garantiza ese resultado.
4. **Migración**. Separar derechos, lengua, empleo, acceso a servicios, vínculos e identidad declarada. Admitir pertenencias múltiples. Comparar inclusión y exclusión con idénticos recursos. Medir segregación, participación y confianza a lo largo de generaciones. Cambiar sólo el nombre del grupo debe conservar el resultado.
5. **Escala**. Comparar dos Estados igual de poblados con distinta dispersión y tiempos de viaje. Si las necesidades de gestión exceden al personal, crecen las demoras y el coste de supervisión. Comunicaciones, delegación y auditoría pueden mitigarlo con gasto y límites. No dar por hecho que la digitalización elimina la corrupción.

## Campañas y equilibrio

Empezar las pruebas con una sola época y tecnología fija. Después ensayar inicios en la Antigüedad y la Edad Media con capacidades propias de cada época, sin acontecimientos históricos obligatorios. Un mismo corredor puede operar con carros, ferrocarril y camiones en siglos distintos. Extender al futuro con tecnologías de comunicación y automatización. Antes de simular milenios, medir el coste de los ticks y permitir detener el avance al surgir decisiones.

Comparar estrategias por lotes de semillas y publicar distribución de bienestar, continuidad institucional, solvencia, concentración de poder y violencia. Variar por separado coste de gestión, severidad de crisis y tolerancia al incumplimiento. Si una estrategia domina en todos los contextos, revisar costes y retardos. La dificultad no altera la conservación de mercancías ni la contabilidad.
