# Huarango — guía de entrega y demostración

Proyecto integrador del primer parcial de Compiladores. Preparación documental: **12 de octubre de 2026**; no es una fecha de entrega extraída del Word. `ProyectoIntegrador.docx` es la fuente académica de requisitos, casos y preguntas. La referencia previa a `19-10-26` se conserva en `PRODUCT.md`, pero el Word no fija una fecha; confirmar el plazo con el curso.

Esta guía describe qué entregar, cómo operar la demo y cómo defenderla. No concede una nota ni afirma que el equipo ya ensayó. Los conteos de tests, resultados Docker y estado CI deben tomarse de los registros reales de la versión entregada, no de la existencia de archivos o de auditorías anteriores.

## Créditos

Transcripción de [`PRODUCT.md`, Brand Commitments](../PRODUCT.md) y `frontend/src/components/pie.tsx::INTEGRANTES`, sin normalizar nombres ni atribuir trabajo individual desconocido:

- **Proyecto:** Huarango.
- **Curso:** Compiladores (1P35075), séptimo ciclo.
- **Institución:** UNSLG, Facultad de Ingeniería de Sistemas.
- **Docente:** Ing. Freddy Gustavo Ventura Fernández.
- **Integrantes:**
  - Miguel Alonso Vivar Farfán
  - Mario Jesús Muñoz Hernández
  - Angielina Nelith Soto Capcha
  - Cristian Gutierrez Navarro
  - Juan Diego Pacahas Apumayta

El equipo debe acordar las intervenciones de exposición. La lista de créditos no demuestra quién desarrolló cada módulo ni quién ya domina su defensa.

## Paquete de entrega

Carpeta de distribución acordada, **hermana del repositorio**:

```text
VII CICLO/
├── compilador-integrador/
└── huarango-entrega-2026-10-12/
```

En la distribución se deben localizar:

- `source/`: fuente completo del proyecto, con `backend/`, `frontend/`, `compose.yaml`, dependencias y lockfiles, `scripts/demo.py`, `README.md` y `docs/`.
- `evidencias/`: programas usados, resultados HTTP/JSON y capturas legibles de la ejecución real. Consultar el registro de verificación, incluido `verificacion.json` cuando se genere.
- **PPTX editable Huarango:** el compilador explicado con capturas de su código real (léxico, sintáctico, intérprete y errores), salidas reales del backend, capturas reales de la interfaz (editor, casos del Word, paneles, errores) con el código que la conecta al backend, y las diez respuestas oficiales y dos complementarias, cada una junto al código que la sustenta. Usar el nombre exacto indicado por el inventario/manifiesto del paquete, no uno supuesto.
- **PDF de respaldo**, si se exportó y revisó correctamente; no darlo por disponible sin comprobarlo.
- `ProyectoIntegrador.docx`: consigna original sin corregir silenciosamente su numeración, rúbrica o casos.
- Ejemplos `.hua`: aprobado, desaprobado de sección 8, adicional de sección 3, repetición y errores.
- Inventario y manifiesto SHA-256 del contenido entregado; ZIP de distribución si forma parte de la entrega final.

Esta lista es una **lista de aceptación del paquete**, no una certificación de que todos los artefactos ya existan. Antes de entregar, confrontar carpeta, manifiesto y archivos reales; abrir PPTX/PDF, inspeccionar capturas, verificar los hashes y probar la extracción del ZIP. Las rutas y nombres finales de evidencias se consultan en el inventario; no fabricar un resultado ausente.

Excluir `.git`, `.venv`, `node_modules`, `.next`, cachés, credenciales y configuraciones privadas. No excluir los lockfiles ni los archivos de dependencias necesarios para reproducir el proyecto. El paquete de fuente no implica que incluya imágenes Docker exportadas: comprobar por separado cualquier requisito de instalación sin internet en otra laptop.

### Regenerar la presentación

Las capturas salen del commit confirmado: `capturas_codigo.py` se niega a trabajar si el backend o los ejemplos tienen cambios sin confirmar, y cada tarjeta indica archivo, líneas y commit. El generador falla si una diapositiva cita una línea que no está en su captura, si el código quedaría por debajo de 11,5 pt o si la tabla de clases de la Sesión 6 no coincide con las firmas de `arbol.py`.

```bash
backend/.venv/Scripts/python scripts/capturas_codigo.py --salida <carpeta>/codigo   # Edge headless + Node
node scripts/capturar_interfaz.mjs . <carpeta>/navegador http://127.0.0.1:3200     # demo Docker arriba
python scripts/recortes_interfaz.py --evidencias <carpeta>/navegador --salida <carpeta>/interfaz
python scripts/generar_presentacion.py --capturas <carpeta>/codigo --interfaz <carpeta>/interfaz \
    --salida <carpeta>/Huarango-Presentacion.pptx
```

`capturar_interfaz.mjs` recorre la demo Docker en Edge headless (deviceScaleFactor 2): ejecuta cada programa de verdad, comprueba la respuesta del backend y lo que se ve antes de fotografiar, y fotografía cada área por el rectángulo de su elemento en el DOM. Incluye el árbol, la vista Texto, el flujo, la ventana del compilador, la pantalla completa, el autocompletado con teclado real, los errores y el editor a 390 px. `recortes_interfaz.py` se niega a usar las capturas si algún escenario falló o hubo errores de consola, recorta sin cambiar píxeles y registra el rectángulo y el sha256 del original. Los dos últimos comandos necesitan `python-pptx` y Pillow en un entorno aparte; no son dependencias del backend. El contenido de las diapositivas está en `scripts/presentacion_contenido.py`; la sección del AST sigue la Sesión 6 (clases, construcción, generación y visualización).

## Preparar la laptop de exposición

1. Extraer el paquete a una carpeta local; conservar fuente, evidencias y presentación juntos.
2. Abrir una terminal **en `source/`** de la distribución, o en la raíz de `compilador-integrador/` si se usa el repositorio. Los comandos siguientes se ejecutan allí, no en `docs/` ni en `backend/`.
3. Tener disponible Python y Docker Desktop con su motor iniciado. El helper de demo usa la biblioteca estándar de Python; no necesita instalar paquetes Python para orquestar Docker. Las imágenes sí necesitan sus propias dependencias de construcción.
4. Comprobar disponibilidad antes de presentar:

```bash
python --version
docker version
docker compose version
python scripts/demo.py --help
```

`docker version` debe poder comunicarse con el servidor, no solo mostrar el cliente. Si no existe `scripts/demo.py`, no usar esta secuencia como si estuviera implementada: recuperar el paquete completo. No instalar dependencias ni reconstruir por primera vez durante la exposición.

### Primer arranque

```bash
python scripts/demo.py iniciar --puerto 3210 --proyecto huarango-entrega
python scripts/demo.py verificar --puerto 3210 --proyecto huarango-entrega
```

El puerto predeterminado del helper es `3210` y su proyecto predeterminado `huarango-entrega`; se escriben explícitos para evitar confusiones. **El primer build requiere internet** para imágenes base y dependencias que no estén en caché. Prepararlo y verificarlo antes de ir al aula.

Abrir en el navegador la dirección local `http://127.0.0.1:3210`, ruta `/editor`; tener también `/docs` disponible. `compose.yaml` publica solo el frontend sobre loopback y deja el backend interno, con `BACKEND_URL: http://backend:8000`. El navegador envía la solicitud al proxy de Next.js, que la reenvía al motor Python. No es necesario publicar el puerto del backend para la demo.

El Compose base tiene puerto por defecto `3000`; no confundirlo con el default `3210` del helper de entrega. Si `3210` ya está ocupado, elegir un puerto libre y usar **el mismo** en `iniciar`, `verificar` y navegador. No detener la aplicación ajena que ocupa el puerto.

### Reinicio con imágenes ya construidas

```bash
python scripts/demo.py detener --proyecto huarango-entrega
python scripts/demo.py iniciar --puerto 3210 --proyecto huarango-entrega --sin-build
python scripts/demo.py verificar --puerto 3210 --proyecto huarango-entrega
```

`--sin-build` está previsto para reutilizar imágenes locales sin reconstruir ni descargar; solo funciona si esas imágenes siguen disponibles en **esa laptop**. Conservarlas y comprobar el reinicio previamente. No afirmar que la entrega entera es offline ni que funcionará en una computadora nueva por tener el ZIP del fuente. Revisar en el reporte final si se probó realmente el reinicio sin descargas; no convertir esta instrucción en un resultado ya verificado.

### Cierre seguro de la demo

```bash
python scripts/demo.py detener --proyecto huarango-entrega
```

Actuar exclusivamente sobre el proyecto de entrega. No usar `docker stop` con todos los contenedores, `docker system prune` ni un `down` de otro proyecto para liberar recursos. Si se escogió un proyecto diferente, mantener ese identificador en todos los comandos. No detener servicios ajenos.

### Diagnóstico práctico

| Síntoma | Acción |
|---|---|
| Docker no responde | Iniciar Docker Desktop y esperar a que el motor esté disponible; comprobar `docker version` |
| Puerto ocupado | Usar otro puerto sin parar la aplicación ajena; mantenerlo en arranque, verificación y navegador |
| Primer build falla por red | Preparar las imágenes con conexión antes del aula; conservar el error, no inventar éxito |
| `--sin-build` falla por imagen ausente | Preparar previamente las imágenes; no prometer instalación offline en equipo nuevo |
| La web abre pero ejecutar falla | Ejecutar el verificador y revisar el diagnóstico de conexión; un `502` del proxy no es error del lenguaje |
| Error léxico o sintáctico | Corregir el fuente según categoría/posición; Docker puede estar sano aunque el programa sea inválido |
| Traza ausente o incompleta | Solicitar traza y revisar `completa`/`motivo`; límite de 500 tokens y 4000 pasos de registro |

La API aplica CORS según `backend/huarango/configuracion.py` y el entorno `COMPILADOR_ORIGENES_PERMITIDOS`. La demo usa el proxy de mismo origen; no recomendar abrir CORS a `*` para solucionar un fallo que puede ser de conexión o del fuente.

## Programa principal de la demostración

Este código conserva los lexemas y la estructura de la consigna; el formato es compacto para proyectarlo. No es una reproducción de sus espacios y líneas vacías.

```text
INICIO
continuar = 1;
MIENTRAS (continuar == 1) {
    nota1 = 15;
    nota2 = 14;
    parcial = 16;
    final = 17;
    promedio = (nota1 + nota2 + parcial + final) / 4;
    SI (promedio >= 11) {
        imprimir("APROBADO");
    }
    SINO {
        imprimir("DESAPROBADO");
    }
    continuar = 0;
}
FIN
```

Resultados **esperados**, no sustitutos de una ejecución:

| Caso y procedencia | nota1 | nota2 | parcial | final | promedio | salida |
|---|---:|---:|---:|---:|---:|---|
| Aprobado, secciones 2 y 8 | 15 | 14 | 16 | 17 | 15.5 | APROBADO |
| Desaprobado formal, sección 8 | 8 | 10 | 9 | 7 | 8.5 | DESAPROBADO |
| Desaprobado adicional, sección 3 | 11 | 10 | 08 | 09 | 9.5 | DESAPROBADO |

Cambiar solamente las cuatro asignaciones dentro del cuerpo para cada caso. Conservar `continuar = 0;`: los tres terminan tras una vuelta. La fuente distingue los dos desaprobados; no intercambiar sus notas ni promedios. Los ceros iniciales `08` y `09` se conservan al transcribir el caso adicional; en Variables se muestran como enteros `8` y `9`.

El programa oficial imprime el estado, **no el promedio**. Mostrar `promedio` en Variables; no atribuir al programa literal un `imprimir(promedio)` que no contiene. Un `imprimir(promedio);` añadido se puede presentar como variante propia, claramente identificada.

### Repetición real adicional

```text
INICIO
i = 0;
MIENTRAS (i < 3) {
    imprimir(i);
    i = i + 1;
}
FIN
```

Se espera salida `0`, `1`, `2` en líneas separadas y valor final `i = 3`. Demuestra que se reevalúan condición y cuerpo. Es una prueba complementaria, no otro caso oficial del Word.

### Errores controlados y corrección

- **Léxico:** ejecutar `INICIO\nx = 5 @ 2;\nFIN` como programa de tres líneas. Se espera diagnóstico de `@`, categoría `lexico`, sin ejecución.
- **Sintáctico:** quitar `;` de `imprimir("APROBADO");` en el integrador y ejecutar. Se espera categoría `sintactico` y pista de terminación. Corregir y volver a ejecutar.
- **Llave faltante:** quitar una llave de cierre y ejecutar como prueba separada; leer la pista que corresponda a la ubicación. No prometer una posición tomada de otra versión del fuente.
- **Límite, opcional:** `INICIO\nMIENTRAS (1 == 1) { }\nFIN` debe terminar con diagnóstico de límite; luego ejecutar Hola mundo para comprobar que el servicio sigue disponible. No eliminar guards para hacer la demo.

Los textos con `\n` anteriores representan saltos de línea reales al pegarlos, no caracteres barra y n escritos fuera de una cadena. Los errores léxicos/sintácticos bloquean la interpretación. Un error semántico, de ejecución o de límite puede conservar salida y variables parciales; no afirmar que cualquier fallo borra siempre todo.

## Gramática breve para la entrega

Las reglas reales están en los docstrings `p_*` de [`backend/huarango/modelos/parser.py`](../backend/huarango/modelos/parser.py). Extracto exacto del núcleo:

```text
programa : INICIO sentencias FIN
sentencias : sentencias sentencia
           | vacio
vacio :
asignacion : IDENTIFICADOR ASIGNACION expresion PUNTO_COMA
imprimir : IMPRIMIR PARENTESIS_IZQ expresion PARENTESIS_DER PUNTO_COMA
bloque : LLAVE_IZQ sentencias LLAVE_DER
si : SI PARENTESIS_IZQ condicion PARENTESIS_DER bloque
   | SI PARENTESIS_IZQ condicion PARENTESIS_DER bloque SINO bloque
mientras : MIENTRAS PARENTESIS_IZQ condicion PARENTESIS_DER bloque
condicion : expresion IGUAL expresion
          | expresion DIFERENTE expresion
          | expresion MAYOR expresion
          | expresion MENOR expresion
          | expresion MAYOR_IGUAL expresion
          | expresion MENOR_IGUAL expresion
```

Las expresiones incluyen números, cadenas, variables, agrupación y operaciones. Suma/resta tienen menor prioridad que multiplicación/división; los paréntesis fuerzan agrupación. Las acciones crean un AST definido en `modelos/arbol.py`; `modelos/interprete.py` lo recorre y actualiza `resultado.variables`. Python implementa el intérprete, pero no reemplaza el lenguaje por decisiones fijas sobre las notas. Ver explicación completa y doce respuestas en [`defensa.md`](defensa.md).

## Matriz de evidencias — sección 10 del Word

| Evidencia exigida | Qué debe encontrarse y explicarse |
|---|---|
| Código completo Python | `source/backend/`, módulos, configuración y dependencias; frontend y Compose para reproducir la interfaz |
| Archivos del lexer y parser | `backend/huarango/modelos/lexer.py` y `parser.py`, con sus módulos auxiliares |
| Tokenización | Captura legible de Tokens y JSON real: tipo, valor y posición; diferenciar valor tipado y lexema |
| Análisis sintáctico correcto | AST y/o derivación; traza completa que termina en `aceptar`, no solo una fila intermedia |
| Tabla de símbolos | Variables con notas, promedio y continuar; Símbolos como información léxica complementaria |
| Caso aprobado | Fuente, respuesta real y captura con `15.5`, `APROBADO` y `continuar = 0` |
| Caso desaprobado | Priorizar sección 8: `8, 10, 9, 7` → `8.5`, `DESAPROBADO`; sección 3 queda adicional |
| Uso de MIENTRAS y SI/SINO | Integrador, cambios de rama y contador de varias vueltas con resultado real |
| Error léxico o sintáctico | Captura/JSON de al menos uno; es útil entregar ambos y su corrección |
| Gramática breve | Extracto anterior y referencia a producciones exactas, con precedencia y separación AST/ejecución |

Una captura aislada no sustituye el fuente ni prueba todos los comportamientos. Guardar el programa usado junto con la respuesta y la evidencia visual para poder reconstruir el caso. Diferenciar resultados registrados en Docker actual de auditorías históricas o ejecución directa local.

## Qué se puede declarar como verificado

Consultar `verificacion.json`, los registros de tests/build y las evidencias del paquete. Revisar versión de fuente, fecha, comandos, entorno, resultados y límites de alcance que realmente consten. **No asumir campos o resultados que no existan en el reporte.**

- Un test presente no significa un test ejecutado; no citar conteos actuales sin su salida real.
- Tener workflow CI no significa que CI pasó ni que validó la revisión entregada.
- Una web visible no demuestra aprobado/desaprobado, terminación ni reinicio sin descargas.
- Un reinicio sin build con imágenes en caché no demuestra instalación offline en otra laptop.
- La auditoría anterior de la bóveda tiene su propio alcance y no certifica automáticamente el paquete final.
- Código, guía y diapositivas no prueban ensayo oral de los integrantes ni autorizan asignarse una nota.

Defaults observados en código: `100000` pasos, `2.0` segundos, `500` líneas de salida, `500` registros, `20000` caracteres de fuente y umbral de `100` dígitos en los controles de tamaño de enteros. Los controles de paso/tiempo son cooperativos y el umbral de dígitos no se aplica universalmente a todo literal; no presentarlos como aislamiento ni auditoría total de seguridad.

## Checklist antes de presentar y entregar

Mantener sin marcar hasta que una persona o un registro real confirme cada punto:

- [ ] Inventario, fuente, Word original, ejemplos, docs, evidencias y PPTX están presentes y abren.
- [ ] PDF existe y se revisó, si se ofrece como respaldo.
- [ ] Hashes concuerdan y el ZIP se extrae correctamente, si se entrega ZIP.
- [ ] Docker y helper arrancan en la laptop de exposición, con el proyecto y puerto correctos.
- [ ] Verificador termina satisfactoriamente; se conserva su salida real.
- [ ] Aprobado y desaprobado exacto de sección 8 muestran promedio, rama y `continuar = 0`.
- [ ] Variables no se confunde con Símbolos; Tokens y traza aceptada son legibles en proyector.
- [ ] Contador repite varias vueltas; errores se muestran y se corrigen.
- [ ] Reinicio con `--sin-build` funciona con imágenes conservadas; el alcance offline se explica correctamente.
- [ ] PPTX y evidencias están disponibles sin depender de una demo en vivo; respaldo PDF solo si existe.
- [ ] Cada integrante ensayó sus respuestas; quedan acordadas las intervenciones y el tiempo.
- [ ] No se inventa nota, trabajo individual, ensayo, test, CI ni resultado faltante.
- [ ] Al finalizar, se detiene únicamente el proyecto de entrega.

### Alternativa honesta si falla el vivo

Comunicar el fallo y usar PPTX/PDF disponible más evidencias registradas, mostrando el código y explicando cómo produjo cada resultado. Decir explícitamente «esta es una captura de la verificación registrada», no «lo estamos ejecutando ahora». Si falta evidencia para un comportamiento, declararlo pendiente. No editar una captura ni poner resultados simulados para aparentar funcionamiento.

## Fuentes

- `ProyectoIntegrador.docx`: secciones 2–3 y 8 (casos), 10 (evidencias), 11 (decisiones desde el fuente) y 12 (diez preguntas).
- [`defensa.md`](defensa.md): diez respuestas oficiales, dos complementarias y anexos técnicos conservados.
- [`PRODUCT.md`](../PRODUCT.md) y `frontend/src/components/pie.tsx`: créditos; conservar la escritura original.
- `backend/huarango/modelos/`, `controladores/`, `vistas/`, `configuracion.py` y `compose.yaml`: implementación y defaults.
- `scripts/demo.py`: interfaz operativa del helper de entrega; comprobar su disponibilidad con `--help`.
- Auditoría histórica: `../compilador-parcial/wiki/proyecto/auditoria-huarango-proyecto-integrador.md`, relativa a la raíz del repositorio. No sustituye las evidencias de la entrega actual.
- Inventario, evidencias y `verificacion.json` generados para el paquete final: resultados reales y alcance, sin deducir una calificación.
