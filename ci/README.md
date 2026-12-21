# CI y vistas de prueba de DIRAU

Este primer corte depende del prototipo #68; no contiene el simulador ni afirma que su suite exista. En GitHub Actions, las pruebas del empaquetador y la integración del mapa en Chromium son jobs independientes. Una prueba fallida mantiene su job rojo; no se usa `continue-on-error`. Los checks son en runners Linux estándar, sin runners grandes, autoservicio, credenciales en checkout, artefactos de PR ni caché.

## Publicación separada

- Una PR ejecuta pruebas; no despliega. La vista pública sólo se puede empaquetar desde `main` y requiere habilitar Pages con origen «GitHub Actions» y la variable de repositorio `DIRAU_PAGES_PREVIEW=enabled`. Dejarla sin definir mientras no se verifiquen la configuración y el coste de almacenamiento. No se toca el repositorio de otra aplicación.
- Con la vista habilitada, una revisión compilable de `main` se publica en `/preview/` aunque alguna prueba termine en failure. En rojo la página muestra el aviso, cada resultado y el commit. La vista verde también es experimental. No se crean tags ni releases; no se promueve una estable ni se modifica el estado de las pruebas.
- Si una prueba fue omitida o cancelada o falla el empaquetado, no se despliega. El empaquetado sólo copia los archivos públicos permitidos; no incluye logs crudos, variables ni datos personales. El único artefacto de Pages retiene un día y sólo existe para un despliegue habilitado.
- Las pruebas actuales cubren la política de empaquetado y el prototipo. En cuanto exista un runtime, añadir jobs rápidos unitarios, typecheck e integración de escenarios LAB como resultados independientes. Una fase sin tests no es un resultado verde del juego.

## Si se omite Pages

En el job de pruebas unitarias, el paso «Diagnosticar condición de Pages» muestra sólo tres booleanos. `variable visible=false` distingue un valor ausente o vacío; `opt-in activo=false` con variable visible indica que el valor no satisface la comparación con `enabled`. `rama y evento aptos=false` es normal en una PR. Para comprobar un cambio de configuración, usa una ejecución nueva de `main`. No imprimas el contexto `vars` completo ni uses un secreto para este interruptor.

## Evidencia local, sin instalación adicional en el repositorio

`node --test ci/preview.test.mjs`: 3/3, incluyendo red, omitido/cancelado y empaquetado real etiquetado.  
`node --test prototype/ui-map/check.mjs`: 4/4 con Chromium ya disponible, emulación de 320/390 px y teclado, utilizando `PLAYWRIGHT_MODULE` y `CHROMIUM_EXECUTABLE`. No es un dispositivo móvil real.

Referencias: [facturación de Actions](https://docs.github.com/en/actions/concepts/billing-and-usage), [Pages mediante Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) y [entorno de runner](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2404-Readme.md).
