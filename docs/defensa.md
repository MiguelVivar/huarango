# Huarango — defensa del proyecto integrador

Primer parcial de Compiladores. Respuestas, referencias de implementación y guion basados en [ProyectoIntegrador.docx](../../ProyectoIntegrador.docx), especialmente sus secciones 2, 8, 10, 11 y 12.

**La sección 12 contiene diez preguntas oficiales, no trece.** Las respuestas 1–10 mantienen los enunciados de la fuente; 11–13 son complementarias de preparación, no preguntas atribuidas al profesor. Esta ficha no certifica un ensayo humano ni una calificación. Los resultados de ejemplos se indican como esperados; los resultados comprobados de la entrega actual se consultan en sus evidencias y `verificacion.json`.

## Idea central para abrir la defensa

> Huarango interpreta un mini lenguaje en español. El alumno escribe el programa; PLY Lex lo convierte en tokens, PLY Yacc valida su estructura y construye un AST, y un intérprete Python recorre ese árbol. Las notas, las condiciones y las repeticiones proceden del fuente, no de resultados fijados en la interfaz.

Recorrido para mostrar: `frontend/src/lib/api.ts` → `frontend/src/app/api/ejecutar/route.ts` → `backend/huarango/controladores/api.py::ejecutar` → `backend/huarango/controladores/compilacion.py::ejecutar_codigo` → lexer → parser → intérprete.

## Diez preguntas oficiales — sección 12

### 1. ¿Qué función cumple el analizador léxico?

**Respuesta oral.** Lee caracteres y reconoce unidades significativas: palabras reservadas, identificadores, números, cadenas, operadores y delimitadores. Produce tokens con tipo, valor y posición; ignora espacios y comentarios e informa elementos léxicos inválidos.

**Referencia exacta.** [`backend/huarango/modelos/lexer.py`](../backend/huarango/modelos/lexer.py): `tokens`, reglas `t_*`, `lex.lex()` y `nuevo_lexer`. [`parser.py::lexemas`](../backend/huarango/modelos/parser.py) consume el lexer. [`vistas/respuesta.py::token`](../backend/huarango/vistas/respuesta.py) expone `tipo`, `valor`, `linea` y `columna`.

**Mostrar.** En Tokens, `nota1 = 15;` produce `IDENTIFICADOR`, `ASIGNACION`, `ENTERO`, `PUNTO_COMA`. Reconocer tokens no prueba que su combinación sea gramaticalmente válida: eso corresponde al parser.

### 2. ¿Cuál es la diferencia entre lexema y token en su proyecto?

**Respuesta oral.** El lexema es la escritura concreta del fuente; el token es la unidad que recibe el parser, con categoría, valor y posición. `promedio` es un lexema de categoría `IDENTIFICADOR`; `>=` corresponde a `MAYOR_IGUAL`; `15` corresponde a `ENTERO`.

**Referencia exacta.** `lexer.py::t_ENTERO`, `t_DECIMAL`, `t_CADENA`, `t_MAYOR_IGUAL`; `respuesta.py::token`. El valor mostrado no siempre conserva el lexema: `08` se convierte al entero `8`, los decimales a `float` y las cadenas pierden comillas y decodifican escapes. No llamar lexema original a todo lo que aparece en Valor. Los tokens PLY conservan `lexpos`; `parser.py::lexemas` agrega `fin` para ubicar el final del lexema; el JSON no tiene un campo separado de lexema.

### 3. ¿Cómo reconoce Lex las palabras reservadas?

**Respuesta oral.** La regla general de identificadores reconoce un nombre y consulta `reserved`. Si hay coincidencia exacta, cambia `t.type`; si no, conserva `IDENTIFICADOR`.

**Referencia exacta.** `lexer.py::t_IDENTIFICADOR` usa `r'[a-zA-Z_][a-zA-Z_0-9]*'` y `t.type = reserved[t.value]`. `reserved` contiene `INICIO`, `FIN`, `MIENTRAS`, `SI`, `SINO`, `imprimir`, `registrar` y `raiz`; las dos últimas son extensiones. `reservadas_sin_mayusculas` detecta capitalización incorrecta y produce un diagnóstico, no alias válidos.

**Mostrar.** `imprimir` es el lexema en minúscula y `IMPRIMIR` el tipo del token; `promedio` sigue siendo `IDENTIFICADOR`. No escribir `IMPRIMIR(...)` como fuente válido.

### 4. ¿Qué función cumplen las reglas de Yacc?

**Respuesta oral.** Definen combinaciones válidas de tokens. El parser ascendente reduce secuencias por esas producciones y sus acciones `p[0]` construyen nodos del AST. No calcula el promedio ni ejecuta ramas durante el análisis.

**Producciones exactas de `parser.py`.**

```text
programa : INICIO sentencias FIN
sentencias : sentencias sentencia
           | vacio
vacio :
bloque : LLAVE_IZQ sentencias LLAVE_DER
mientras : MIENTRAS PARENTESIS_IZQ condicion PARENTESIS_DER bloque
si : SI PARENTESIS_IZQ condicion PARENTESIS_DER bloque
   | SI PARENTESIS_IZQ condicion PARENTESIS_DER bloque SINO bloque
```

`p_programa`, `p_bloque`, `p_mientras` y `p_si` implementan esas reglas; `precedence` determina agrupación de expresiones; `yacc.yacc(...)` construye el parser y `analizar(...)` lo invoca. La consigna integra `MIENTRAS` y `SI/SINO`, pero el lenguaje permite programas más simples y `SI` sin `SINO`.

**Mostrar.** AST y última acción `aceptar` de una traza completa solicitada. La aceptación sintáctica no garantiza ausencia de errores semánticos al ejecutar.

### 5. ¿Cómo se representa una asignación en la gramática?

**Respuesta oral.** Un identificador, `=`, una expresión y `;` forman una asignación. El parser conserva nombre y expresión; el intérprete evalúa la expresión y guarda o actualiza el valor.

**Producción y acción exactas de `parser.py::p_asignacion`.**

```python
'''asignacion : IDENTIFICADOR ASIGNACION expresion PUNTO_COMA'''
variable = arbol.Variable(p[1])
ubicar(variable, p, 1)
p[0] = arbol.Asignacion(variable, p[3])
ubicar(p[0], p, 1)
```

[`arbol.py::Asignacion`](../backend/huarango/modelos/arbol.py) es una clase con `__init__(self, variable, expresion)`, como `Assign(Variable('x'), Number(5))` de la Sesión 6; `ubicar` le pone la línea y la columna del token. [`interprete.py::ejecutar_asignacion`](../backend/huarango/modelos/interprete.py) realiza `self.resultado.variables[nodo.variable.nombre] = self.evaluar(nodo.expresion)`.

**Mostrar.** `nota1 = 15;` guarda un valor; `nota1 = nota1 + 1;` lo lee y reemplaza. `=` asigna; `==` compara.

### 6. ¿Cómo se evalúa la condición promedio >= 11?

**Respuesta oral.** El parser crea una comparación entre la variable `promedio` y el número `11`, con operador `>=`. El intérprete lee el valor actual de la variable, evalúa los operandos y devuelve un booleano. `SI` recorre únicamente el bloque elegido.

**Referencias exactas.** `parser.py::p_condicion` contiene `condicion : expresion MAYOR_IGUAL expresion` como alternativa y construye `arbol.Comparacion(p[1], p[2], p[3])` (izquierda, operador, derecha, como `BinOp` de la Sesión 6). `p_expresion_variable` (`expresion : IDENTIFICADOR`) construye `Variable`; `p_expresion_numero` (`expresion : ENTERO | DECIMAL`) construye `Numero`. `interprete.py::evaluar` lee el entorno; `comparar` aplica `'>=': izquierda >= derecha`; `ejecutar_si` elige `cuerpo_si` o `cuerpo_sino`.

**Mostrar.** Cambiar las notas del fuente: con `15, 14, 16, 17` se espera `15.5` y `APROBADO`; con `8, 10, 9, 7`, `8.5` y `DESAPROBADO`. No cambiar Python ni sustituir la salida. Leer una variable todavía no asignada produce un error semántico.

### 7. ¿Dónde se almacenan los valores de nota1, nota2, parcial y final?

**Respuesta oral.** En el diccionario `Interprete.resultado.variables`. Cada asignación actualiza una entrada por nombre; `promedio` y `continuar` usan el mismo entorno. Cada petición crea un intérprete nuevo, sin valores heredados de la ejecución anterior.

**Referencias exactas.** `interprete.py::Resultado.variables`, `Interprete.__init__`, `ejecutar_asignacion` y `evaluar`; `compilacion.py::ejecutar_codigo` crea `Interprete(...)`; `respuesta.py::variables` serializa cada entrada como `{'tipo': ..., 'valor': ...}`.

**No confundir.** Variables muestra el entorno final, o parcial si falla durante la ejecución. Símbolos muestra nombres, primera posición, líneas y apariciones léxicas (`modelos/simbolos.py::tabla_de_simbolos`), no valores. Para acreditar la tabla de variables y valores exigida por el Word, mostrar **Variables**, además de explicar Símbolos.

### 8. ¿Cómo evita el programa que el MIENTRAS se ejecute indefinidamente?

**Respuesta oral.** En el programa oficial, el cuerpo asigna `continuar = 0;`; la siguiente evaluación de `continuar == 1` es falsa. La condición se vuelve a evaluar en cada vuelta.

**Protección adicional.** `interprete.py::ejecutar_mientras` llama a `contar_paso` incluso con bloque vacío. Este controla pasos y tiempo mediante `time.monotonic()`. Defaults: `100000` pasos y `2.0` segundos; al excederse emite categoría `limite`. La API toma los límites de `backend/huarango/configuracion.py`, configurables con `COMPILADOR_MAX_PASOS` y `COMPILADOR_MAX_SEGUNDOS`.

**Matiz.** Son controles cooperativos, no un proceso aislado ni una promesa de corte exacto al milisegundo. La terminación lógica de la consigna viene de la asignación; el guard protege ante otros programas.

**Mostrar.** `continuar = 0` en Variables y un contador con varias vueltas. Un ciclo siempre verdadero sirve como prueba adicional del guard; su diagnóstico es de límite, no de sintaxis.

### 9. ¿Qué ocurre si se escribe un símbolo no reconocido?

**Respuesta oral.** `t_error` registra diagnóstico léxico con mensaje, línea, columna y longitud; avanza para no atascarse en el carácter. El controlador devuelve los tokens reconocidos, pero si hay errores léxicos no invoca parser ni intérprete.

**Referencias exactas.** `lexer.py::t_error`, `registrar_error`; retorno temprano por `errores_lexicos` en `compilacion.py::ejecutar_codigo`; valores iniciales de `respuesta.py::respuesta_vacia`.

**Mostrar.** `INICIO\nx = 5 @ 2;\nFIN` debe señalar `@`: `exito = false`, etapa `lexico`, salida y variables de ejecución vacías, `arbol = null`. También existen errores para cadenas sin cerrar, números mal formados y capitalización incorrecta de reservadas.

### 10. ¿Qué ocurre si se omite un punto y coma o una llave?

**Respuesta oral.** El parser informa un error sintáctico y una pista, como falta de `;` al terminar una instrucción o de `}` al cerrar el bloque. Puede recuperar el análisis para informar varios problemas, pero no ejecuta el programa reparado.

**Referencias exactas.** `parser.py::p_error` consulta `parser.action[parser.statestack[-1]]`; `pista`, `token_virtual` y `FlujoTokens.devolver` permiten reparación diagnóstica; `p_sentencia_error`, `p_si_error` y `p_mientras_error` permiten modo pánico. `analizar` devuelve `programa = None` si hubo errores; `compilacion.py::ejecutar_codigo` detiene el pipeline.

**Mostrar.** Quitar `;` de `imprimir("APROBADO");`, ejecutar, leer el diagnóstico, corregir y ejecutar otra vez. Probar aparte una llave faltante. La recuperación no cambia el texto del editor; los errores léxicos o sintácticos impiden producir salida y valores de ejecución.

## Tres preguntas complementarias — preparación adicional

### 11. Complementaria: ¿Por qué construir un AST en vez de ejecutar durante el parser?

**Respuesta oral.** Separa validación y ejecución: primero comprueba el programa completo, conserva ambos bloques del `SI` sin ejecutarlos y permite volver a evaluar condición y cuerpo del `MIENTRAS`. Las reducciones siguen la gramática, no el flujo de ejecución del alumno.

**Referencias exactas.** `parser.py::p_si` crea `arbol.SentenciaSi`, `p_mientras` crea `arbol.SentenciaMientras`; `arbol.py` guarda condiciones y bloques. `interprete.py::ejecutar_si` recorre solo la rama elegida y `ejecutar_mientras` repite el recorrido; `compilacion.py::ejecutar_codigo` interpreta después del éxito léxico y sintáctico.

Una rama no elegida con `1 / 0` no se evalúa, aunque ambas ramas deben ser sintácticamente válidas. El AST conserva operaciones y posiciones, no todos los delimitadores. El intérprete implementa operaciones sobre nodos; no usa `eval` de Python sobre el texto recibido.

### 12. Complementaria: ¿Cómo resuelve Yacc la precedencia y la asociatividad?

**Respuesta oral.** La regla de expresiones es ambigua a propósito: `expresion : expresion SUMA expresion | expresion MULTIPLICACION expresion | …`. La tabla `precedence` decide cómo agrupar: las filas de abajo tienen más prioridad, `left` agrupa `10 - 4 - 3` como `(10 - 4) - 3` y `POTENCIA` asocia a la derecha. Por eso `2 + 3 * 4` da `14` y `(2 + 3) * 4` da `20`.

**Referencias exactas.** `parser.py` líneas 18–23 (`precedence`), 161–169 (`p_expresion_binaria`), 174 (`%prec NEGATIVO`) y 185–187 (el paréntesis devuelve `p[2]` sin crear nodo). `ejemplos/05-precedencia.hua` produce `["14", "20", "3.5"]`.

### 13. Complementaria: ¿Cómo se relacionan sus clases del AST con las de la Sesión 6?

**Respuesta oral.** Son las mismas clases de la Sesión 6 escritas en español, cada una con su `__init__` y los mismos atributos en el mismo orden: `Number(value)` es `Numero(valor)`, `BinOp(left, op, right)` es `OperacionBinaria(izquierda, operador, derecha)`, `UnaryOp` es `OperacionUnaria`, `Assign(var, expr)` es `Asignacion(variable, expresion)` e `IfStatement(condition, if_body, else_body=None)` es `SentenciaSi(condicion, cuerpo_si, cuerpo_sino=None)`. Huarango añade `Programa`, `SentenciaMientras`, `Comparacion`, `Imprimir`, `Registrar`, `Cadena` y `LlamadaFuncion`. Todas heredan de `Nodo` la línea y la columna.

**Referencias exactas.** `arbol.py` (clases); `parser.py::p_expresion_binaria` crea `arbol.OperacionBinaria(p[1], p[2], p[3])`, como `p_expression_binop` de la sesión; `respuesta.py::arbol_texto` y `recorrer` son el `print_ast` (dos espacios por nivel, cabecera `ÁRBOL DE SINTAXIS ABSTRACTA:`); `interprete.py::evaluar` usa `isinstance` como `eval_expr`.

**Mostrar.** `INICIO z = 4; x = 2 + (z - 1); y = 3 + 4 * 2; FIN` en la vista Árbol o Texto: el paréntesis no crea nodo y el producto queda debajo de la suma.

## Guion de exposición — secuencia recomendada

Los momentos son orientativos, no un ensayo ya realizado. El equipo debe acordar quién expone cada tramo; no se atribuye trabajo de desarrollo ni participación oral desconocida.

| Momento | Qué decir y mostrar |
|---|---|
| Apertura | Desafío del sistema de notas y recorrido fuente → tokens → AST → ejecución |
| Arquitectura | `compilacion.py::ejecutar_codigo`; PLY está en Python, no en Monaco |
| Aprobado | Programa oficial; ejecutar y mostrar `APROBADO`, `promedio = 15.5` y `continuar = 0` en Variables |
| Léxico y sintaxis | Tokens con tipo/valor/posición, asignación del AST y aceptación en traza completa |
| Desaprobado | Cambiar solo notas a `8, 10, 9, 7`; mostrar `DESAPROBADO`, `promedio = 8.5` |
| Repetición real | Contador de la guía de entrega; varias vueltas, no solo la única vuelta de la consigna |
| Error y corrección | Quitar `;`, leer diagnóstico y corregir; mostrar `@` como error léxico |
| Cierre | Entorno versus Símbolos, límites, paquete entregado y respuestas si se solicitan |

Conservar `11, 10, 08, 09` → `9.5` como caso adicional de sección 3, no como reemplazo del caso formal de sección 8. Tener disponibles [la guía de entrega](entrega.md), las evidencias y el PPTX.

**Si falla el vivo:** identificar arranque, conexión o ejecución; un `502` del proxy no es un error sintáctico. Abrir PPTX o PDF disponible y capturas/JSON del paquete, explicando que son resultados registrados, no ejecución actual. Mostrar el código y su procedencia. Declarar lo no verificable como pendiente; no fabricar salida ni simular una demo.

## Anexos técnicos — preguntas de seguimiento

### Monaco y PLY: quién compila

**Respuesta oral.** Monaco permite edición por teclado, resaltado, indentación, historial y visualización de diagnósticos en el navegador. PLY está en Python: Lex reconoce tokens reales y Yacc aplica producciones y construye el AST. El color del editor no certifica validez del programa.

**Referencias exactas.** `frontend/src/components/editor-codigo.tsx`: `registrarLenguaje`, creación de Monaco, atajo `Ctrl+Enter`, `setModelMarkers`. `frontend/src/lib/lenguaje.ts`: `monarch` y `configuracion` son reglas visuales/de edición, no el parser ejecutable. `frontend/src/lib/api.ts::ejecutar` envía `{codigo, traza}`; `frontend/src/app/api/ejecutar/route.ts` reenvía al backend. `lexer.py` importa `ply.lex`, `parser.py` importa `ply.yacc`, `interprete.py` ejecuta el AST.

Monaco se carga desde `/monaco/vs`; eso no garantiza un primer arranque offline, porque la construcción de imágenes necesita dependencias. Paneles y diagramas presentan resultados del motor, no lo sustituyen.

### Tipo de analizador y precedencia

LALR(1), ascendente, generado por PLY yacc a partir de las funciones `p_*` de `backend/huarango/modelos/parser.py`. El docstring de cada función es la regla de la gramática. La tabla `precedence` resuelve el agrupamiento de expresiones. `backend/tests/test_sintactico.py::test_gramatica_sin_conflictos` exige cero conflictos sin resolver y conflictos resueltos por precedencia; tener ese test no significa que haya pasado en esta revisión. Consultar el estado generado con `modelos/gramatica.py::describir` o `GET /api/gramatica` y el reporte de la versión entregada.

De menor a mayor prioridad: `('left', 'SUMA', 'RESTA')`, `('left', 'MULTIPLICACION', 'DIVISION', 'DIVISION_ENTERA', 'MODULO')`, `('right', 'NEGATIVO')`, `('right', 'POTENCIA')`. La regla `expresion : PARENTESIS_IZQ expresion PARENTESIS_DER` devuelve `p[2]`. Para demostrar precedencia se esperan `14` con `2 + 3 * 4` y `20` con `(2 + 3) * 4`; verificar antes de afirmar que se observaron en el artefacto actual.

### Lectura de la pestaña Traza LALR

Cada paso del autómata de pila sobre el programa:

| Columna | Qué es |
|---|---|
| Pila | Notación de libro: estado, símbolo, estado, símbolo… (`0 INICIO 2 sentencias 3`). Los estados salen de `parser.statestack`; los símbolos son terminales y no terminales ya reconocidos |
| Entrada | Lookahead y próximos tipos de token, no todo el fuente pendiente |
| Acción | **Desplazar** (mete el token y pasa a otro estado), **reducir** (aplica una regla: saca su lado derecho y apila el no terminal), **aceptar** o **error** |

Cómo se obtiene: `parser.parse(debug=traza)` hace que PLY narre cada paso (estado, pila, acción). La clase `Traza` lee esos eventos y los guarda como filas. No reimplementa el parser: lo observa.

Para no cargar de más, la traza solo se calcula si el editor la pide (`traza: true`) y hasta 500 tokens; el registro tiene un máximo de 4000 pasos (`MAX_TOKENS_TRAZA`, `MAX_PASOS_TRAZA`). Revisar `traza.completa` y `motivo`: una traza truncada no demuestra aceptación. Son límites distintos de los pasos de ejecución.

### Diferencia entre derivación y AST

No.

- **Árbol de derivación**: tiene todos los símbolos de la gramática, incluidos `(`, `;`, `sentencias` y `vacio`. Se arma con la traza: cada desplazamiento agrega una hoja y cada reducción agrupa los últimos nodos bajo el no terminal de la regla.
- **AST** (pestañas Árbol y AST texto): solo lo que importa para ejecutar (asignación, operación, comparación). Cada nodo es un objeto de una clase de `arbol.py` con su propio `__init__` (Sesión 6); lo construyen las acciones `p[0] = arbol.X(...)` y es lo que recorre el intérprete con `isinstance`. `respuesta.py::arbol_texto` lo imprime como `print_ast`: un nodo por línea y dos espacios por nivel.

### Recuperación de varios errores en una pasada

Con dos niveles, del más fino al más tosco:

1. **Recuperación a nivel de frase.** En `p_error` se mira qué tokens esperaba el estado actual (`parser.action[estado]`). Si falta `;`, `)`, `}`, `INICIO` o `FIN`, se registra el error, se inserta un token *virtual* con ese símbolo y se vuelve a leer el que falló. El análisis sigue como si el alumno lo hubiera escrito.
2. **Modo pánico.** Si insertar no basta, PLY desapila estados hasta uno que acepte el token especial `error` y descarta tokens hasta el siguiente `;` o `)`. Lo hacen las producciones de error: `sentencia : error PUNTO_COMA`, `SI ( error ) bloque` y `MIENTRAS ( error ) bloque`.

Límites sintácticos: 10 errores y 20 inserciones por pasada (`MAX_ERRORES`, `MAX_INSERCIONES`). No es garantía de encontrar todos los errores. **Un programa con errores léxicos o sintácticos no se ejecuta**: el AST se descarta aunque la reparación lo haya dejado completo. En cambio, un error semántico, de ejecución o de límite posterior puede dejar salida y variables parciales porque la interpretación ya empezó.

### Doble barra: comentario o división entera

`//` es la **división entera** (y `%` el residuo, como en Python), pero también abre un comentario de línea. Si fuera solo comentario, `a = 8 // 2;` dejaría `a = 8` sin ningún aviso.

El lexer lo decide con el **token anterior**, que recuerda en `lexer.ultimo`:

- Si el anterior es un valor (`IDENTIFICADOR`, `ENTERO`, `DECIMAL`, `CADENA` o `)`) y está en la misma línea, es `DIVISION_ENTERA`.
- En cualquier otro caso (inicio de línea, después de `;`, `{`, `}`, `=`, un operador o una palabra clave), es un comentario: el lexer salta hasta el final de la línea y no produce token.

Es una decisión contextual propia de `lexer.py::t_DIVISION_ENTERA`: en esta gramática una división solo puede venir después de un valor. No es un requisito del Word.

| Código | Lectura |
|---|---|
| `x = 7 // 2; // mitad` | División entera, y luego comentario |
| `// título` | Comentario |
| `imprimir(x) // nota` (sin `;`) | División: el error sintáctico explica que falta `;` o que se use `#` |

`#` y `/* ... */` también son comentarios.

### Tabla de símbolos y entorno de ejecución

Una tabla armada con los tokens `IDENTIFICADOR` del análisis léxico: cada nombre distinto, dónde aparece primero y en qué líneas se usa (`tabla_de_simbolos` en `huarango/modelos/simbolos.py`). Los valores de las variables durante la ejecución están en otra pestaña, Variables, que llena el intérprete.

### Candado (`threading.Lock`) del parser

El parser de PLY es un único objeto que guarda sus pilas dentro de sí mismo. FastAPI atiende peticiones en varios hilos; sin el candado, dos alumnos que ejecutan a la vez mezclarían sus pilas.

### Organización del backend

En MVC, con el compilador como modelo:

| Capa | Carpeta | Qué hace |
|---|---|---|
| Modelo | `huarango/modelos/` | El compilador: `lexer.py` (PLY lex), `parser.py` (PLY yacc), `arbol.py` (AST), `interprete.py` (semántica y ejecución), `simbolos.py` y `errores.py`. No sabe nada de HTTP |
| Vista | `huarango/vistas/` | La forma del JSON: lo que llega (`esquemas.py`) y lo que se devuelve (`respuesta.py`: tokens, AST, AST en texto, variables y diagnósticos como diccionarios) |
| Controlador | `huarango/controladores/` | `compilacion.py` lleva el programa por las fases (léxico → sintáctico → ejecución) y se detiene en la primera que falla; `api.py` expone las rutas `/api` |

La regla: un modelo nunca importa una vista ni un controlador. Así el mismo `lexer.py` y `parser.py` sirven para la web, para los tests o para un comando de terminal. `backend/tests/test_arquitectura.py` comprueba esa separación; su existencia no certifica una ejecución actual de la suite. La vista JSON del backend no es lo mismo que los componentes visuales de la web.

### Límites y alcance

`interprete.py::Limites` establece además 500 líneas de salida, 500 registros y un umbral de 100 dígitos para controles de tamaño de enteros; `configuracion.py::MAX_CARACTERES` fija 20000 caracteres de fuente. El control de dígitos se aplica en las operaciones que lo validan, no es una comprobación universal de todo literal. La solicitud HTTP admite un margen mayor para permitir un diagnóstico del motor ante programas moderadamente excedidos (`vistas/esquemas.py::Solicitud`). Estos guards no equivalen a una auditoría de seguridad total.

Priorizar lo obligatorio del Word. `registrar`, potencia, raíz, división entera, módulo, comentarios, trazas, diagramas y shell son complementos; no convertirlos en requisitos académicos ni eliminarlos silenciosamente.

## Fuentes y límites de esta ficha

- [Word original](../../ProyectoIntegrador.docx): diez preguntas oficiales, programa, casos, rúbrica y evidencias.
- [Auditoría del 12 de octubre de 2026](../../compilador-parcial/wiki/proyecto/auditoria-huarango-proyecto-integrador.md): resultados históricos con alcance declarado; no trasladar sus conteos automáticamente al artefacto final.
- Archivos y funciones referenciados en cada respuesta: fuente de verdad sobre la implementación.
- Evidencias y `verificacion.json` del paquete: consultar resultados reales de la versión entregada antes de anunciarlos. Esta revisión documental no certifica Docker, CI, ensayo oral ni nota.
