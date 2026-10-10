# Ficha de defensa: análisis sintáctico, traza LALR y recuperación de errores

Preguntas probables del profesor y la respuesta corta, con el archivo donde mostrarla.

## 1. ¿Qué tipo de analizador sintáctico es?

LALR(1), ascendente, generado por PLY yacc a partir de las funciones `p_*` de `backend/huarango/modelos/parser.py`. El docstring de cada función es la regla de la gramática. La gramática tiene 0 conflictos sin resolver; los de las expresiones (`a + b * c`) los resuelve la tabla `precedence`. Un test (`test_gramatica_sin_conflictos`) falla si aparece un conflicto nuevo.

## 2. ¿Qué muestra la pestaña Traza LALR?

Cada paso del autómata de pila sobre el programa:

| Columna | Qué es |
|---|---|
| Pila | Notación de libro: estado, símbolo, estado, símbolo… (`0 INICIO 2 sentencias 3`). Los estados salen de `parser.statestack`; los símbolos son terminales y no terminales ya reconocidos |
| Entrada | Los próximos tokens que faltan leer |
| Acción | **Desplazar** (mete el token y pasa a otro estado), **reducir** (aplica una regla: saca su lado derecho y apila el no terminal) o **aceptar** |

Cómo se obtiene: `parser.parse(debug=traza)` hace que PLY narre cada paso (estado, pila, acción). La clase `Traza` lee esos eventos y los guarda como filas. No reimplementa el parser: lo observa.

Para no cargar de más, la traza solo se calcula si el editor la pide (`traza: true`) y hasta 500 tokens.

## 3. ¿Derivación y AST no son lo mismo?

No.

- **Árbol de derivación**: tiene todos los símbolos de la gramática, incluidos `(`, `;`, `sentencias` y `vacio`. Se arma con la traza: cada desplazamiento agrega una hoja y cada reducción agrupa los últimos nodos bajo el no terminal de la regla.
- **AST** (pestaña Árbol): solo lo que importa para ejecutar (asignación, operación, comparación). Lo construyen las acciones `p[0] = arbol.X(...)` y es lo que recorre el intérprete.

## 4. ¿Cómo encuentra varios errores en una pasada?

Con dos niveles, del más fino al más tosco:

1. **Recuperación a nivel de frase.** En `p_error` se mira qué tokens esperaba el estado actual (`parser.action[estado]`). Si falta `;`, `)`, `}`, `INICIO` o `FIN`, se registra el error, se inserta un token *virtual* con ese símbolo y se vuelve a leer el que falló. El análisis sigue como si el alumno lo hubiera escrito.
2. **Modo pánico.** Si insertar no basta, PLY desapila estados hasta uno que acepte el token especial `error` y descarta tokens hasta el siguiente `;` o `)`. Lo hacen las producciones de error: `sentencia : error PUNTO_COMA`, `SI ( error ) bloque` y `MIENTRAS ( error ) bloque`.

Límites: 10 errores y 20 inserciones por pasada. **Un programa con cualquier error nunca se ejecuta**: el AST se descarta aunque la reparación lo haya dejado completo.

## 5. ¿Cómo sabe si `//` es comentario o división entera?

`//` es la **división entera** (y `%` el residuo, como en Python), pero también abre un comentario de línea. Si fuera solo comentario, `a = 8 // 2;` dejaría `a = 8` sin ningún aviso.

El lexer lo decide con el **token anterior**, que recuerda en `lexer.ultimo`:

- Si el anterior es un valor (`IDENTIFICADOR`, `ENTERO`, `DECIMAL`, `CADENA` o `)`) y está en la misma línea, es `DIVISION_ENTERA`.
- En cualquier otro caso (inicio de línea, después de `;`, `{`, `}`, `=`, un operador o una palabra clave), es un comentario: el lexer salta hasta el final de la línea y no produce token.

Es la misma idea con la que JavaScript distingue `/` (dividir) de `/regex/`. Funciona porque, en esta gramática, una división **solo** puede venir después de un valor.

| Código | Lectura |
|---|---|
| `x = 7 // 2; // mitad` | División entera, y luego comentario |
| `// título` | Comentario |
| `imprimir(x) // nota` (sin `;`) | División: el error sintáctico explica que falta `;` o que se use `#` |

`#` y `/* ... */` también son comentarios.

## 6. ¿Qué es la tabla de símbolos?

Una tabla armada con los tokens `IDENTIFICADOR` del análisis léxico: cada nombre distinto, dónde aparece primero y en qué líneas se usa (`tabla_de_simbolos` en `huarango/modelos/simbolos.py`). Los valores de las variables durante la ejecución están en otra pestaña, Variables, que llena el intérprete.

## 7. ¿Por qué hay un candado (`threading.Lock`) en el parser?

El parser de PLY es un único objeto que guarda sus pilas dentro de sí mismo. FastAPI atiende peticiones en varios hilos; sin el candado, dos alumnos que ejecutan a la vez mezclarían sus pilas.

## 8. ¿Cómo está organizado el backend?

En MVC, con el compilador como modelo:

| Capa | Carpeta | Qué hace |
|---|---|---|
| Modelo | `huarango/modelos/` | El compilador: `lexer.py` (PLY lex), `parser.py` (PLY yacc), `arbol.py` (AST), `interprete.py` (semántica y ejecución), `simbolos.py` y `errores.py`. No sabe nada de HTTP |
| Vista | `huarango/vistas/` | La forma del JSON: lo que llega (`esquemas.py`) y lo que se devuelve (`respuesta.py`: tokens, AST, variables y diagnósticos como diccionarios) |
| Controlador | `huarango/controladores/` | `compilacion.py` lleva el programa por las fases (léxico → sintáctico → ejecución) y se detiene en la primera que falla; `api.py` expone las rutas `/api` |

La regla: un modelo nunca importa una vista ni un controlador. Así el mismo `lexer.py` y `parser.py` sirven para la web, para los tests o para un comando de terminal. `tests/test_arquitectura.py` lo comprueba.
