# Consolidación de las ramas abiertas sobre c5c8cbe

[Inventario y criterios individuales](https://github.com/Jonamarti/DirauGame/issues/31#issuecomment-8132330510). La integración reúne el historial de 52 ramas. Conserva el carácter experimental de los laboratorios y el estado de propuesta de los contratos. Las puertas G0–G7 y las casillas de producto siguen pendientes de evaluación.

## Resolución de conflictos

- #66, #67, #74–#82 y #84–#87 quedan representadas por el trabajo ya consolidado. En #74 se mantiene el control de imports junto a los controles rápidos de main. En #80 se conserva la versión ampliada del runner de LAB. Las cuatro últimas ramas ya eran antecesoras de main.
- Comercio (#151, #161, #177, #180, #187, #195) conserva el contenido de #199. Para diplomacia (#157, #182, #186, #190, #193) prevalecen los contratos, datos y comprobadores corregidos de #198. Cada incorporación histórica se comprobó sin cambios de árbol.
- #204 es una ejecución puntual de evidencia de #198. Su workflow queda fuera de main.

## Aportaciones y orden

1. #138 añade el embargo opcional y sus controles al prototipo de Puertos y ferrerías.
2. #114 documenta el conocimiento del mundo. Territorio sigue #126 → #135 → #136 → #137, inventarios #139 → #141 → #154 → #155 y exploración #159 → #166 → #174 → #175.
3. Los contratos militares siguen #185 → #189 → #192 → #200 → #201 → #203 → #205 → #206 → #208 → #210. Los vectores comprueban ejemplos aislados. Siguen pendientes los acuerdos sobre precisión temporal, autoridad, suministro e interoperabilidad.
4. Los laboratorios #181 y #211 se conservan aislados. #181 incluye el rechazo atómico de órdenes con selecciones incompletas o contadores inseguros en 021b081.

## Regresión reproducible

Con Node 24.24.0, desde la raíz en Bash, ejecutar lo siguiente además de la CI estándar de empaquetado y navegador. Para el verificador completo definir PLAYWRIGHT_MODULE y CHROMIUM_EXECUTABLE según prototype/g1-validation/README.md.

```bash
set -e
npm --prefix prototype/g0-headless/toolchain ci --ignore-scripts --no-audit --no-fund
npm --prefix prototype/g0-headless/toolchain run check:fast
node prototype/g1-validation/verify.mjs
node --test docs/lab/fixtures/*.test.mjs
node --test prototype/military-lab/check.mjs prototype/logistics-lab/check.mjs
for file in docs/design/check-military-*-vectors.mjs; do node "$file"; done
node --test --test-isolation=none prototype/cabinet/*.test.mjs ci/preview.test.mjs
```

Registrar resultados y SHA en #31. Las pruebas de navegador emuladas dejan pendiente la medición en Android físico.
