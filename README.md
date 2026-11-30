# Huarango — el lenguaje para aprender a programar en español

[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-c96a49.svg)](LICENSE) [![Versión](https://img.shields.io/badge/versi%C3%B3n-2.1.0-2f7d6d.svg)](https://github.com/MiguelVivar/huarango/releases) ![Python 3.13](https://img.shields.io/badge/Python-3.13-3776ab.svg?logo=python&logoColor=white) ![PLY 3.11](https://img.shields.io/badge/PLY-3.11-555.svg) ![FastAPI](https://img.shields.io/badge/FastAPI-0.142-009688.svg?logo=fastapi&logoColor=white) ![Next.js](https://img.shields.io/badge/Next.js-React-000.svg?logo=nextdotjs&logoColor=white) ![Docker](https://img.shields.io/badge/Docker-compose-2496ed.svg?logo=docker&logoColor=white)

Proyecto Integrador de Compiladores (UNSLG, Ing. Ventura). Huarango es un pseudolenguaje en español con un compilador hecho en PLY y una web para escribirlo, ejecutarlo y entender cómo lo procesa el compilador. El 1er parcial cubrió el análisis léxico y sintáctico; el 2.º parcial (`ProyectoIntegrador2doParcial.docx`) añade análisis semántico, código de tres direcciones con cuádruplas, optimización y Python Bytecode.

| Ruta | Página |
|---|---|
| `/` | Cartelera: presentación y función en vivo del programa del integrador |
| `/editor` | IDE estilo VS Code: explorador, pestañas, paleta de comandos (Ctrl+P), panel con terminal interactiva (hsh: `huarango`, `ls`, `cd`, `cat`, `fastfetch`…) y problemas, vistas del compilador |
| `/ejemplos` | Panel para elegir un ejemplo, ver su código y su resultado |
| `/aprende` | Recorrido de cuatro actos: Hola mundo, variables, SI/SINO, MIENTRAS |
| `/docs` | Referencia del lenguaje y cómo funciona el compilador por dentro |

El sistema visual («cartel chicha») está en `DESIGN.md`; el contexto del producto, en `PRODUCT.md`. Los tokens DTCG están exportados en `tokens.json` y el sidecar visual de Impeccable en `.impeccable/design.json` (regenerable con `python scripts/export-design-sidecar.py` después de actualizar los tokens).

```
Next.js + Monaco  →  POST /api/ejecutar  →  FastAPI  →  PLY lex  →  PLY yacc (AST)  →  semántico (tabla de símbolos)
  →  TAC / cuádruplas  →  optimizador  →  Python Bytecode (solo desde las cuádruplas optimizadas)  →  ejecución y comparación
```

## Estructura del backend (MVC)

```
backend/
├── main.py                       arma FastAPI y registra las rutas
└── huarango/
    ├── configuracion.py          límites y orígenes (variables COMPILADOR_*)
    ├── modelos/                  el compilador; no sabe nada de HTTP
    │   ├── lexer.py              análisis léxico (PLY lex)
    │   ├── parser.py             análisis sintáctico LALR(1) (PLY yacc), traza y recuperación de errores
    │   ├── arbol.py              clases de los nodos del AST (Sesión 6)
    │   ├── semantico.py          Etapa 1: análisis semántico, tabla de símbolos y AST anotado (Sesión 8)
    │   ├── intermedio.py         Etapa 2: GeneradorTAC, código de tres direcciones y cuádruplas (Sesión 9)
    │   ├── optimizador.py        Etapa 3: OptimizadorTAC, una pasada por técnica (Sesiones 11 y 12)
    │   ├── bytecode.py           Etapa 5: GeneradorPythonBytecode, compile() y dis (Sesión 10)
    │   ├── maquina.py            ejecuta cuádruplas y cuenta instrucciones (Etapa 4)
    │   ├── operaciones.py        aritmética compartida por intérprete, optimizador y máquina
    │   ├── interprete.py         ejecución del programa original sobre el AST
    │   ├── simbolos.py           tabla de símbolos léxica (ocurrencias)
    │   ├── errores.py            diagnósticos con línea y columna
    │   └── gramatica.py          describe la gramática leída de PLY
    ├── vistas/                   la forma JSON que entra y que sale
    │   ├── esquemas.py           solicitud de /api/ejecutar
    │   ├── respuesta.py          tokens, AST, tabla semántica, cuádruplas, etapas, bytecode y comparación
    │   └── consola.py            la misma respuesta impresa como los scripts de clase
    └── controladores/
        ├── compilacion.py        léxico → sintáctico → semántico → TAC → optimización → bytecode → ejecución
        ├── consola.py            python -m huarango.controladores.consola archivo.hua
        └── api.py                rutas /api/salud, /api/gramatica, /api/ejecutar
```

Las dependencias van en un solo sentido: controladores → vistas → modelos. `tests/test_arquitectura.py` falla si un modelo importa una vista, un controlador o FastAPI.

## Etapas del 2.º parcial

| Etapa | Clase | Qué produce |
|---|---|---|
| 1. Análisis semántico | `AnalizadorSemantico` | tabla de símbolos (tipo, línea de declaración, asignaciones, usos, estado), AST anotado con tipos, errores y advertencias |
| 2. Representación intermedia | `GeneradorTAC` | código de tres direcciones y cuádruplas `(operador, arg1, arg2, resultado)` con temporales `tN` y etiquetas `LN` |
| 3. Optimización | `OptimizadorTAC` | una pasada por técnica (A plegado, B propagación, C simplificación algebraica, D código muerto, E código inalcanzable), repetidas hasta que nada cambia; las cuádruplas tras cada pasada |
| 4. Comparación | `OptimizadorTAC.comparacion()` y `MaquinaCuadruplas` | cuádruplas originales vs. optimizadas, eliminadas, simplificadas, % de reducción e instrucciones ejecutadas; ambas versiones se ejecutan y se compara la salida |
| 5. Python Bytecode | `GeneradorPythonBytecode` | código Python, objeto de código (`compile`), desensamblado (`dis`) y su ejecución |

Decisiones de diseño:

- Huarango no tiene declaraciones: la primera asignación declara la variable y fija su tipo. `entero` y `decimal` son compatibles entre sí; si una variable recibe ambos, su tipo es `numero`. Cambiar entre número y `cadena` es un error.
- Una variable usada antes de cualquier asignación es un error; si solo se asigna en una rama o más adelante en el bucle, es una advertencia (puede o no tener valor).
- La simplificación algebraica respeta el tipo y los límites: `x + 0`, `x - 0` y `x * 0` se restringen a enteros; `x * 1` exige conservar el tipo y demostrar que el valor está dentro del límite; `x / 1` solo con decimales. No se elimina una lectura que podría no tener valor ni una comprobación de tamaño necesaria. La resta de cero negativo conserva su operación.
- El código muerto solo elimina instrucciones cuya evaluación es segura: asignaciones de constantes, copias con lectura ya validada y cálculos constantes que se pueden plegar sin error. Una multiplicación desconocida puede exceder el límite aunque nadie use su resultado: se conserva. `PRINT` y `PARAM`/`CALL` nunca se eliminan por DCE.
- Los nombres válidos de Huarango `True` y `False` reciben alias internos sin colisiones (`variable_True`, etc.), para distinguirlos de constantes lógicas del TAC; la tabla semántica conserva sus nombres originales.
- El Python generado conserva las reglas del lenguaje: `limitar(...)` valida los resultados de `+`, `-` y `*`, y `potencia(...)` comprueba el dominio y el tamaño antes de evaluar `^`. Esas funciones pertenecen al entorno de ejecución, no reciben el AST.
- La propagación trabaja por bloque básico: olvida lo conocido en cada etiqueta y en cada salto.
- Python no tiene `GOTO`: el bytecode despacha los bloques básicos con `while etiqueta != 'FIN'`. `bytecode.py` no importa el AST, el parser ni el optimizador; su única entrada es la lista de cuádruplas optimizadas.

Las cinco pruebas obligatorias de la guía están en `ejemplos/09` a `ejemplos/13` y en el IDE (Ejemplos → Prueba 1…5).

Ejemplos didácticos adicionales (también en el IDE y en `/ejemplos`):

| Archivo | Muestra |
|---|---|
| `14-todos-los-errores.hua` | Un error por fase: léxico → sintáctico → semántico → ejecución → límite. Al corregir el marcado aparece el siguiente. |
| `15-advertencias.hua` | Advertencias semánticas (variable posiblemente sin valor, variable sin uso) que no impiden ejecutar. |
| `16-temporales-cuadruplas.hua` | Fórmula general de segundo grado: 24 cuádruplas con temporales que el plegado reduce a 3. |
| `17-codigo-muerto-cadena.hua` | Código muerto en cadena y un SINO, un MIENTRAS y un SI inalcanzables: 26 → 2 cuádruplas. |
| `18-python-bytecode.hua` | Factorial de 5 para leer el despachador por etiquetas y el desensamblado de `dis`. |
| `19-integrador-completo.hua` | Integrador del 2.º parcial con todo el lenguaje: los cinco integrantes del grupo, `registrar`, SI anidados, las ocho operaciones y todas las optimizaciones. |
| `20-proyecto-mvc-notas.hua` | Proyecto completo en Modelo-Vista-Controlador con los cinco integrantes: el modelo guarda datos y reglas, el controlador calcula promedios, estados y estadísticas, y la vista solo imprime y registra. |

Para verlas en consola, como los scripts de clase:

```bash
cd backend
uv run python -m huarango.controladores.consola ../ejemplos/11-plegado-propagacion.hua
```

`tests/test_equivalencia.py` genera 250 programas al azar y exige que el intérprete, las cuádruplas originales, las optimizadas y el bytecode impriman exactamente lo mismo.

## Arranque con Docker (demo)

Requiere Docker Desktop encendido.

```bash
docker compose up --build
```

Abrir http://localhost:3000. Si el puerto está ocupado (VS Code a veces lo reenvía), usar otro: `PUERTO=3200 docker compose up --build`. Para detenerlo y borrar contenedores y logs: `docker compose down`.

## Entrega académica

El segundo parcial se genera con el código de [entrega/segundo-parcial](entrega/segundo-parcial/README.md): informe, reporte comparativo, presentación, evidencias, ZIP con manifiesto SHA-256 y las pruebas de interfaz en Edge headless. El paquete entregado corresponde a la etiqueta `v2.0.0`.

El cierre del primer parcial sigue `ProyectoIntegrador.docx`. La guía de presentación, evidencias y recuperación está en [docs/entrega.md](docs/entrega.md); las diez preguntas oficiales y tres complementarias están respondidas en [docs/defensa.md](docs/defensa.md).

Para preparar una demo aislada sin afectar otros proyectos Docker:

```bash
python scripts/demo.py iniciar
python scripts/demo.py verificar
```

Abrir http://localhost:3210/editor. El helper verifica los ejemplos oficiales, la precedencia, los errores y la disponibilidad después de un ciclo infinito. La primera preparación construye las imágenes y necesita acceso a sus dependencias. Con imágenes ya preparadas:

```bash
python scripts/demo.py iniciar --sin-build
python scripts/demo.py detener
```

`--sin-build` impide construir o descargar imágenes. `--puerto` y `--proyecto` permiten elegir otro puerto/proyecto. Los comandos son iguales en Windows, macOS y Linux con Python disponible. Las pruebas del helper: `python -m unittest discover -s scripts -p test_demo.py`.

Los programas de entrega están en `ejemplos/`: aprobado (`15.5`), desaprobado de sección 8 (`8.5`), desaprobado adicional de sección 3 (`9.5`, conservando `08` y `09`), contador, precedencia, errores y bucle infinito. En el IDE puede importarse la carpeta o abrirse un archivo `.hua`.

El paquete final incorpora PPTX editable, PDF, resultados de verificación, capturas reales y manifiesto SHA-256. No confundir el panel Símbolos (ocurrencias léxicas) con Variables (valores y tipos de ejecución). La nota y el ensayo oral del equipo no quedan certificados por las pruebas.

## Desarrollo local

Backend (Python 3.13, uv):

```bash
cd backend
uv sync
uv run uvicorn main:app --reload --port 8000
uv run pytest
uv run ruff check .
uv run python exportar_gramatica.py   # tras cambiar lexer.py o parser.py
```

`exportar_gramatica.py` escribe `frontend/src/lib/gramatica.json`, del que la documentación toma la gramática, la tabla de precedencia y los patrones del lexer. Un test falla si el archivo no coincide con los analizadores. GitHub Actions (`.github/workflows/ci.yml`) corre ruff, pytest, eslint, tsc, `pnpm test` y `pnpm build` en cada push y pull request.

Frontend (Node 24, pnpm):

```bash
cd frontend
pnpm install
pnpm dev
```

`pnpm dev` y `pnpm build` copian Monaco a `public/monaco` para no depender de un CDN durante la exposición.

## El lenguaje

```
INICIO
continuar = 1;
MIENTRAS (continuar == 1) {
    promedio = (15 + 14 + 16 + 17) / 4;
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

| Elemento | Forma |
|---|---|
| Palabras clave | `INICIO` `FIN` `MIENTRAS` `SI` `SINO` (mayúsculas exactas) |
| Funciones | `imprimir(valor)`, `registrar(cadena, entero, decimal)`, `raiz(expresion)` (minúsculas) |
| Valores | enteros `15`, decimales `15.5`, cadenas `"hola"` con escapes `\"` `\\` `\n` `\t` |
| Comentarios | `// hasta el final de la línea`, `# también` y `/* de bloque, varias líneas */` |
| Aritmética | `+` `-` `*` `/` `//` (división entera) `%` (residuo) `^`; signo `-x` |
| Comparaciones | `==` `!=` `>` `<` `>=` `<=` |
| Precedencia | `^` (derecha) > signo `-` > `* / // %` > `+ -` (izquierda) |

`//` cumple dos papeles y el lexer los separa por contexto: justo después de un valor (número, texto, variable o `)`) en la misma línea es la división entera; en cualquier otro lugar abre un comentario de línea. En `x = 7 // 2; // mitad`, la primera es división y la segunda comentario. `//` y `%` siguen la semántica de Python: redondean hacia abajo (`-7 // 2` → `-4`, `-7 % 2` → `1`).

La gramática completa y los tipos de error están en la página **Referencia del lenguaje** del playground y en `backend/huarango/modelos/parser.py`.

### Etapas y errores

| Etapa | Módulo | Error típico |
|---|---|---|
| Léxica | `huarango/modelos/lexer.py` | carácter ilegal, número mal formado (`12abc`), decimal incompleto (`12.`, `.5`), escape inválido, cadena o comentario sin cerrar, `si` en vez de `SI` |
| Sintáctica | `huarango/modelos/parser.py` | falta `;`, `)`, `}`, `INICIO` o `FIN`; sobra `}` o `)`; instrucciones después de `FIN` |
| Semántica | `huarango/modelos/semantico.py` | variable no declarada o usada antes de asignarle valor, tipos incompatibles, texto en operaciones aritméticas, `registrar` mal usado |
| Ejecución | `huarango/modelos/interprete.py` | división entre cero, raíz de negativo |
| Límite | `huarango/modelos/interprete.py` | `MIENTRAS` que no termina (100 000 pasos o 2 s) |

Cada error devuelve categoría, mensaje, línea y columna; el editor subraya la posición. El lexer reporta todos los errores léxicos en una pasada y el parser hasta 10 errores sintácticos, con dos estrategias de recuperación:

- **A nivel de frase:** si la causa es clara (falta `;`, `)`, `}`, `INICIO` o `FIN`), inserta el token que falta y vuelve a leer el que falló.
- **Modo pánico:** con las producciones `sentencia : error PUNTO_COMA` y `SI/MIENTRAS ( error )`, PLY descarta tokens hasta sincronizar.

### Análisis sintáctico visible

La gramática LALR(1) no tiene conflictos sin resolver (un test lo exige). En el editor completo, además de Tokens y Árbol, hay pestañas para:

| Pestaña | Qué muestra |
|---|---|
| Símbolos | Tabla de símbolos del lexer: cada identificador, su primera aparición y las líneas donde se usa |
| Semántico | Errores y advertencias semánticas, tabla de símbolos con tipos y AST anotado |
| Código intermedio | Código de tres direcciones y tabla de cuádruplas, con temporales y etiquetas |
| Optimización | Cada técnica con sus cambios (antes → después y la regla) y las cuádruplas resultantes |
| Comparación | Tabla de la Etapa 4 y la salida de las cuatro ejecuciones |
| Bytecode | Código Python generado, `dis.dis`, tabla de instrucciones y resultado de ejecutar el objeto de código |
| Traza LALR | Cada paso del parser: pila de estados y símbolos, entrada y acción (desplazar, reducir con su regla `R#`, aceptar, error) |
| Derivación | Árbol de derivación (sintáctico concreto) armado con las reducciones; sus hojas son los tokens de la entrada |

La traza se arma leyendo la bitácora de depuración de PLY (`parser.parse(debug=...)`) y solo se calcula si se pide, para programas de hasta 500 tokens.

Las vistas del compilador (Árbol, Texto, Flujo y Derivación) se pueden ver en **pantalla completa** (botón ⛶ del panel; Esc para salir) o en **otra ventana** (`/compilador`). La ventana no ejecuta nada: el editor le envía cada resultado por `BroadcastChannel`, así que se actualiza sola al volver a ejecutar, y un clic en un nodo lleva a la línea en el editor.

## El editor

El Editor funciona como un IDE pequeño dentro del navegador:

- **Explorador** (Ctrl + B lo muestra u oculta): árbol de carpetas y archivos `.hua`. Puedes crear, renombrar (F2), eliminar (Supr, con confirmación), mover arrastrando y usar el menú del clic derecho, o el botón `⋯` en pantallas táctiles. Se recorre con las flechas.
- **Pestañas**: cada archivo abierto conserva su propio historial de deshacer, su cursor y su desplazamiento. **Ejecutar** compila el archivo activo, y la terminal muestra su ruta.
- **Autocompletado** (aparece al escribir; Ctrl + Espacio lo abre a mano): las variables que el programa ya asignó, `imprimir`, `registrar` y `raiz`, y plantillas de `programa`, `SI`, `SI SINO`, `SINO` y `MIENTRAS` cuyas casillas se recorren con Tab. Escribir `si` en minúscula ofrece `SI` en mayúscula, que es la única forma válida. No sugiere nada dentro de cadenas ni comentarios. La lógica está en `frontend/src/lib/autocompletado.ts`.
- **Importar**: archivos `.hua` sueltos o una carpeta completa, con el botón o arrastrando. Las subcarpetas se conservan, lo que no es `.hua` se ignora y un nombre repetido se guarda como `nombre-2.hua`, así que nunca se sobrescribe nada.
- **Descargar**: un archivo `.hua` o todo el proyecto como `.zip`, con la misma estructura de carpetas.
- Límites: 300 elementos, 8 niveles de carpetas y 20 000 caracteres por archivo, el mismo máximo que acepta el backend.

La lógica del árbol está en `frontend/src/lib/espacio.ts`, como funciones puras, y el `.zip` en `frontend/src/lib/zip.ts`. Sus pruebas se ejecutan con `pnpm test` (`node --test`).

## API

`POST /api/ejecutar` con `{"codigo": "...", "traza": false}` responde:

```json
{
  "exito": true,
  "etapa": "ejecucion",
  "salida": ["APROBADO"],
  "registros": [],
  "variables": {"promedio": {"tipo": "decimal", "valor": 15.5}},
  "arbol": {"tipo": "Programa", "linea": 1, "columna": 1, "sentencias": [...]},
  "arbol_texto": "ÁRBOL DE SINTAXIS ABSTRACTA:\nPrograma\n  Asignacion\n    Variable(continuar)\n ...",
  "tokens": [{"tipo": "INICIO", "valor": "INICIO", "linea": 1, "columna": 1}],
  "simbolos": [{"nombre": "promedio", "linea": 8, "columna": 5, "apariciones": 2, "lineas": [8, 9]}],
  "traza": null,
  "derivacion": null,
  "semantico": {"simbolos": [...], "errores": [], "advertencias": [], "arbol_anotado": "..."},
  "intermedio": {"tac": ["01. continuar = 1", ...], "cuadruplas": [["=", "1", "", "continuar"], ...], "temporales": ["t1", ...], "etiquetas": ["L1", ...]},
  "optimizacion": {"etapas": [{"tecnica": "A. Plegado de constantes", "ronda": 1, "cuadruplas": [...], "cambios": [...]}], "cuadruplas": [...], "resumen": {"originales": 23, "optimizadas": 8, "porcentaje_reduccion": 65.22}},
  "bytecode": {"codigo_python": "...", "desensamblado": "...", "instrucciones": [...]},
  "comparacion": {"original": {...}, "optimizado": {...}, "bytecode": {...}, "iguales": true},
  "diagnosticos": [],
  "duracion_ms": 1.4
}
```

En error, `exito` es `false` y `diagnosticos` trae `{categoria, mensaje, linea, columna, longitud}` (pueden ser varios). Con `"traza": true`, `traza` trae `{pasos, completa, motivo}` y `derivacion` el árbol de derivación. `GET /api/gramatica` devuelve producciones, precedencia, patrones del lexer, estados y conflictos.

## Privacidad

- Los archivos del Editor, los borradores y el progreso se guardan solo en el `localStorage` del navegador. Para conservarlos fuera de él, descarga el proyecto como `.zip`. **Borrar progreso y borradores de Aprende** limpia los cuatro actos tras confirmación.
- El backend no guarda programas. Los logs solo registran categoría de error, posición y duración, nunca el código ni la salida.
- En Docker, los logs del backend quedan limitados a 1 MB y se eliminan con `docker compose down`.

## Versiones

| Etiqueta | Contenido |
|---|---|
| [`v1.0.0`](https://github.com/MiguelVivar/huarango/releases/tag/v1.0.0) | 1er parcial: análisis léxico y sintáctico (PLY, LALR), AST, intérprete e IDE web. |
| [`v2.0.0`](https://github.com/MiguelVivar/huarango/releases/tag/v2.0.0) | 2.º parcial: análisis semántico, TAC con cuádruplas, optimización y Python Bytecode. Es el código del paquete entregado. |
| [`v2.1.0`](https://github.com/MiguelVivar/huarango/releases/tag/v2.1.0) | Flechas en las pestañas del panel, ejemplos 14–20 (todos los errores, bytecode, código muerto, integrador completo, proyecto MVC) con los integrantes del grupo, y esta licencia. |

## Autores

Curso Compiladores (1P35075), VII ciclo, sección B — Facultad de Ingeniería de Sistemas, Universidad Nacional San Luis Gonzaga (Ica). Docente: Mag. Freddy Gustavo Ventura Fernández.

Integrantes:

- Gutierrez Navarro, Cristian
- Muñoz Hernández, Mario Jesús
- Pachas Apumayta, Juan Diego
- Soto Capcha, Angielina Nelith
- Vivar Farfán, Miguel Alonso

## Licencia

[MIT](LICENSE) © 2026 los autores.
