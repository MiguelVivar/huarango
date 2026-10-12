# Cierre de entrega académica — Huarango

Fecha: 2026-10-12. Fuente: ProyectoIntegrador.docx y auditoría en compilador-parcial/wiki/proyecto/auditoria-huarango-proyecto-integrador.md.

## Alcance aprobado

Miguel pide completar lo pendiente y generar al final una presentación PPTX editable con capturas reales. Confirmó presentación para exposición con anexos técnicos y autorizó python-pptx en un entorno aislado. Se mantiene el diseño Huarango de DESIGN.md (tinta/papel, tintas por fase, alto contraste, código legible), formato 16:9 y notas para exponer. El Word tiene diez preguntas en su sección 12: se contestarán literalmente esas diez y dos preguntas complementarias rotuladas, sin inventar preguntas del profesor.

No se cambia la gramática ni el stack. Se cierran pruebas permanentes, ejemplos formales, guía de entrega, arranque reproducible, evidencias y empaquetado. No se atribuyen notas ni participación no confirmada. La solvencia oral se prepara mediante guion/respuestas, no se declara ensayada por los estudiantes.

## Tareas y aceptación

1. Casos oficiales: pruebas permanentes para 15/14/16/17 → 15.5/APROBADO, 8/10/9/7 → 8.5/DESAPROBADO y 11/10/08/09 → 9.5/DESAPROBADO; entorno final y rama única. Ejemplo desaprobado accesible en UI. Backend y frontend verdes.
2. Defensa y guía: las diez preguntas oficiales más dos complementarias; explicación de gramática/AST, entorno versus símbolos y límites; guion de demo y alternativa ante fallo. Instrucciones sin pasos implícitos.
3. Demo: helper Python estándar de arranque/verificación, Docker real en proyecto aislado huarango-entrega, puerto 3210 para no interrumpir servicios existentes. Verificar ejecución, límites, disponibilidad posterior y reinicio sin reconstruir ni descargar imágenes.
4. Evidencias: HTTP y navegador contra el artefacto Docker actual. Capturas bien formateadas aprobado/desaprobado, variables, tokens, traza, AST/flujo y errores. Pruebas de guard por mutación solo en copias aisladas; cada mutación debe fallar.
5. PPTX: portada y equipo según fuente, desafío, arquitectura, léxico, sintaxis, símbolos/variables, precedencia, control, ejemplos, errores, límites, resultados y 12 respuestas. Capturas reales integradas y código editable. Notas y fuentes locales. Renderizar con PowerPoint disponible; verificar texto, cantidad, imágenes y cada diapositiva.
6. Paquete: carpeta de entrega y ZIP con fuente, instrucciones, DOCX original, ejemplos .hua, evidencias, PPTX y PDF si exporta correctamente. Excluir credenciales, .git, node_modules, .venv y builds. Manifiesto SHA-256 y prueba de apertura/descompresión.
7. Cierre: actualizar bóveda con resultados reales y estados de aceptación; self-review, commit de rutas explícitas, push, PR, CI exact-head y squash. Verificar main remoto antes de declarar merge.

## Dependencias y riesgos

Las evidencias dependen del código final y Docker; el PPTX se genera al final a partir de esas evidencias, no a partir de mocks. PowerPoint instalado sirve para renderizar sin instalar suite Office. El fetch Git inicial sufrió timeout: las acciones remotas se verificarán y no se inventará CI ni merge. Docker Desktop está disponible en esta sesión. No se detienen proyectos Docker ajenos.
