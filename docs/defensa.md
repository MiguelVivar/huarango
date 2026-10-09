# Ficha de defensa: análisis sintáctico, traza LALR y recuperación de errores

Preguntas probables del profesor y la respuesta corta, con el archivo donde mostrarla.

## 1. ¿Qué tipo de analizador sintáctico es?

LALR(1), ascendente, generado por PLY yacc a partir de las funciones `p_*` de `backend/compilador/parser.py`. El docstring de cada función es la regla de la gramática. La gramática tiene 0 conflictos sin resolver; los de las expresiones (`a + b * c`) los resuelve la tabla `precedence`. Un test (`test_gramatica_sin_conflictos`) falla si aparece un conflicto nuevo.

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

## 5. ¿Por qué el comentario de línea es `#` y no `//`?

Porque `//` es la **división entera** y `%` el **residuo**, igual que en Python, el lenguaje del curso. Si `//` fuera comentario, `a = 8 // 2;` dejaría `a = 8` sin ningún aviso.

Para el que viene de C o Java, el lexer distingue los dos usos por la posición: si `//` aparece donde empieza una instrucción (inicio de línea, o después de `;`, `{` o `}`), no puede ser una división. Da un error léxico que dice usar `#` y salta el resto de la línea para no causar errores en cascada. Si aparece donde falta un operando (`x = // 2;`), es un error sintáctico con la misma pista.

`/* ... */` sigue siendo el comentario de bloque: no choca con nada porque `/*` no es una operación válida.

## 6. ¿Qué es la tabla de símbolos?

Una tabla armada con los tokens `IDENTIFICADOR` del análisis léxico: cada nombre distinto, dónde aparece primero y en qué líneas se usa (`tabla_de_simbolos` en `compilar.py`). Los valores de las variables durante la ejecución están en otra pestaña, Variables, que llena el intérprete.

## 7. ¿Por qué hay un candado (`threading.Lock`) en el parser?

El parser de PLY es un único objeto que guarda sus pilas dentro de sí mismo. FastAPI atiende peticiones en varios hilos; sin el candado, dos alumnos que ejecutan a la vez mezclarían sus pilas.
