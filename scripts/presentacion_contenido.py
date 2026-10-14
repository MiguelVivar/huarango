"""Contenido de la presentación: el compilador explicado con capturas reales de su código y de su interfaz.

Cada diapositiva de código nombra capturas de capturas_codigo.py (código y salidas del backend) o de
recortes_interfaz.py (la interfaz real). Las referencias "L14" son números de línea reales del archivo que aparece
en la tarjeta; el generador comprueba que existan en la captura.

La sección del AST sigue la Sesión 6 del curso: las clases del AST, su construcción en el parser, la generación
con parser.parse y la visualización con print_ast.
"""

EQUIPO = [
    "Miguel Alonso Vivar Farfán",
    "Mario Jesús Muñoz Hernández",
    "Angielina Nelith Soto Capcha",
    "Cristian Gutierrez Navarro",
    "Juan Diego Pachas Apumayta",
]

REPOSITORIO = "https://github.com/MiguelVivar/huarango"

ARCHIVOS = [
    ("modelos/lexer.py", "Analizador léxico con PLY lex: texto → tokens"),
    ("modelos/parser.py", "Gramática con PLY yacc: cada regla crea un nodo del AST"),
    ("modelos/arbol.py", "Las clases del AST, como en la Sesión 6"),
    ("modelos/interprete.py", "Recorre el AST: variables, salida y límites"),
    ("modelos/errores.py", "Un diagnóstico común: categoría, mensaje y posición"),
    ("modelos/simbolos.py", "Tabla de símbolos del análisis léxico"),
    ("controladores/compilacion.py", "Une las fases y se detiene en la primera que falla"),
    ("controladores/api.py", "Rutas HTTP: POST /api/ejecutar"),
    ("vistas/respuesta.py", "El AST en JSON y en texto (print_ast)"),
]

# Las clases de la Sesión 6 y su versión en Huarango. El generador comprueba cada firma contra arbol.py.
EQUIVALENCIAS = [
    ("Number(value)", "Numero(valor)", "un número literal"),
    ("Variable(name)", "Variable(nombre)", "un identificador"),
    ("BinOp(left, op, right)", "OperacionBinaria(izquierda, operador, derecha)", "dos operandos"),
    ("UnaryOp(op, operand)", "OperacionUnaria(operador, operando)", "el signo menos"),
    ("Assign(var, expr)", "Asignacion(variable, expresion)", "x = expresión"),
    (
        "IfStatement(condition, if_body, else_body=None)",
        "SentenciaSi(condicion, cuerpo_si, cuerpo_sino=None)",
        "SI / SINO",
    ),
]
PROPIAS = [
    "Programa(sentencias)",
    "SentenciaMientras(condicion, cuerpo)",
    "Comparacion(izquierda, operador, derecha)",
    "Imprimir(expresion)",
    "Registrar(argumentos)",
    "Cadena(valor)",
    "LlamadaFuncion(nombre, argumentos)",
]

LEXICO = "ANÁLISIS LÉXICO · lexer.py"
SINTACTICO = "ANÁLISIS SINTÁCTICO · parser.py"
AST = "AST · arbol.py"
CONSTRUCCION = "AST · LA CONSTRUCCIÓN · parser.py"
VISUALIZACION = "AST · LA VISUALIZACIÓN · respuesta.py"
INTERPRETE = "INTÉRPRETE · interprete.py"
CONTROL = "CONTROLADOR · compilacion.py"

DIAPOSITIVAS = [
    {"tipo": "portada"},
    {"tipo": "equipo"},
    {
        "tipo": "lista",
        "titulo": "LO QUE PIDE EL PROYECTO",
        "fase": "naranja",
        "etiqueta": "PROYECTOINTEGRADOR.DOCX · SESIÓN 6",
        "columnas": [
            [
                "Python con PLY Lex y PLY Yacc.",
                "Tokens: reservadas, nombres, números, cadenas y operadores.",
                "Programa entre INICIO y FIN.",
                "Asignaciones y aritmética con precedencia.",
                "Comparaciones == != > < >= <=.",
            ],
            [
                "SI / SINO y MIENTRAS ejecutados de verdad.",
                "imprimir para mostrar resultados.",
                "Errores léxicos y sintácticos con posición.",
                "Un AST de clases con __init__, como en la Sesión 6.",
            ],
        ],
        "nota": (
            "Estos son los componentes que exige el Word, más el árbol de sintaxis abstracta como lo vimos en la "
            "Sesión 6: una clase por tipo de nodo, construida por las reglas del parser. En las siguientes "
            "diapositivas mostramos dónde está cada uno en el código. Todo el código que aparece son capturas del "
            "repositorio, con el archivo, las líneas y el commit en la cabecera de cada tarjeta."
        ),
    },
    {
        "tipo": "mosaico",
        "titulo": "HUARANGO EN EL NAVEGADOR",
        "fase": "verde",
        "etiqueta": "LA INTERFAZ · frontend/",
        "capturas": ["ui-landing", "ui-aprende", "ui-docs"],
        "nota": (
            "Antes de entrar al compilador, el producto. Huarango tiene tres páginas: el inicio con una función en "
            "vivo, Aprende con lecciones paso a paso y la documentación del lenguaje. Todas son capturas reales de "
            "la demo en Docker. La interfaz no compila nada: envía el código al backend y muestra su respuesta."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "EL EDITOR: UN IDE PARA HUARANGO",
        "fase": "verde",
        "etiqueta": "LA INTERFAZ · /editor",
        "capturas": ["ui-editor"],
        "puntos": [
            ("", "Explorador de archivos .hua y pestañas."),
            ("", "Editor Monaco con colores y autocompletado."),
            ("", "Terminal: huarango fragmento.hua → APROBADO."),
            ("", "Tokens, Símbolos, Variables y Traza LALR."),
            ("", "A la derecha, el AST: Árbol, Texto, Flujo y Derivación."),
        ],
        "nota": (
            "Este es el editor con el programa del Word ya ejecutado. A la izquierda los archivos, al centro el "
            "código, abajo la terminal con la salida APROBADO y las pestañas con los resultados de cada fase, y a "
            "la derecha el AST dibujado. Todo lo que se ve sale de la respuesta del backend que explicaremos."
        ),
    },
    {
        "tipo": "arquitectura",
        "nota": (
            "El compilador tiene tres fases. lexer.py convierte el texto en tokens; parser.py comprueba la gramática "
            "y, como en la Sesión 6, cada regla crea un objeto de arbol.py: el resultado es el AST. interprete.py "
            "recorre ese árbol y produce la salida. compilacion.py las ejecuta en orden y se detiene en la primera "
            "fase que falle. No generamos código máquina: interpretamos el AST."
        ),
    },
    {
        "tipo": "archivos",
        "nota": (
            "Un archivo por responsabilidad. Los modelos son el compilador, con arbol.py como las clases del AST; "
            "los controladores lo ponen en marcha; las vistas dan forma a la respuesta, incluido el AST en texto. "
            "El número de líneas es el del commit presentado."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "EL PROGRAMA QUE DEBE ENTENDER",
        "fase": "naranja",
        "etiqueta": "ejemplos/01-aprobado.hua",
        "capturas": ["ejemplo-a", "ejemplo-b"],
        "disposicion": "horizontal",
        "pie": "Programa del Word, tal como está en el repositorio. Lo seguiremos por todas las fases.",
        "nota": (
            "Este es el programa de la consigna. continuar = 1 hace que el MIENTRAS entre una vez; las notas se "
            "asignan, se calcula el promedio con paréntesis, SI decide la salida y continuar = 0 cierra el ciclo. "
            "Lo usaremos como ejemplo en cada fase."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "EL CONTROLADOR: UNA FASE TRAS OTRA",
        "fase": "verde",
        "etiqueta": CONTROL,
        "capturas": ["compilacion-fases"],
        "puntos": [
            ("L32", "El lexer convierte el texto en tokens."),
            ("L35", "Con errores léxicos se responde y no se sigue."),
            ("L41", "Con los tokens, el parser construye el AST."),
            ("L44", "Si la sintaxis falla, el programa no se ejecuta."),
        ],
        "nota": (
            "ejecutar_codigo es la función central. Primero el análisis léxico: lexemas devuelve tokens y errores; "
            "si hay errores léxicos se termina ahí. Después analizar construye el AST; si hay errores sintácticos "
            "también se termina. Cada fase solo empieza si la anterior terminó bien."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "SOLO UN AST VÁLIDO SE EJECUTA",
        "fase": "verde",
        "etiqueta": CONTROL,
        "capturas": ["compilacion-ejecucion"],
        "puntos": [
            ("L51–52", "El AST se devuelve en JSON y en texto."),
            ("L54", "Se crea el intérprete con sus límites."),
            ("L56", "ejecutar recorre el AST."),
            ("L58", "Un error de ejecución se vuelve diagnóstico."),
            ("L63–65", "Se devuelven salida y variables finales."),
        ],
        "nota": (
            "Solo llega aquí un programa sin errores léxicos ni sintácticos. El AST se entrega de dos formas: como "
            "JSON para que el editor lo dibuje y como texto, al estilo de print_ast. El intérprete se crea con "
            "límites de pasos y tiempo. Si la ejecución lanza ErrorCompilador, por ejemplo una variable sin valor o "
            "una división entre cero, se convierte en diagnóstico. Al final se devuelven la salida y las variables."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "LA PUERTA DE ENTRADA: POST /api/ejecutar",
        "fase": "verde",
        "etiqueta": "CONTROLADOR HTTP · api.py",
        "capturas": ["api-ejecutar"],
        "puntos": [
            ("L27–28", "POST /api/ejecutar recibe una Solicitud."),
            ("L30", "Llama al mismo ejecutar_codigo."),
            ("L33–38", "Registra categoría y tiempo, nunca el código."),
            ("L39", "Devuelve la respuesta como JSON."),
        ],
        "nota": (
            "FastAPI solo recibe la petición y devuelve la respuesta: la compilación está en ejecutar_codigo. "
            "Por eso las pruebas pueden llamar al compilador directamente o por HTTP y obtienen lo mismo."
        ),
    },
    {
        "tipo": "divisor",
        "numero": "1",
        "titulo": "ANÁLISIS LÉXICO",
        "fase": "amarillo",
        "archivo": "lexer.py · PLY lex",
        "texto": "Entrada: el texto del programa.\nSalida: tokens con tipo, valor, línea y columna.",
    },
    {
        "tipo": "codigo",
        "titulo": "PALABRAS RESERVADAS",
        "fase": "amarillo",
        "etiqueta": LEXICO,
        "capturas": ["lexer-reservadas"],
        "puntos": [
            ("L8", "reserved une cada lexema con su tipo de token."),
            ("L9–13", "La estructura se escribe en mayúsculas."),
            ("L14", "imprimir va en minúsculas y produce IMPRIMIR."),
            ("L19", "Sirve para detectar 'si' en lugar de 'SI'."),
        ],
        "nota": (
            "reserved es un diccionario: la clave es el texto que escribe el alumno y el valor es el tipo de "
            "token. INICIO, FIN, MIENTRAS, SI y SINO van en mayúsculas, como en la consigna; imprimir va en "
            "minúsculas. La última línea crea una versión en minúsculas para avisar cuando alguien escribe 'si'."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "LA LISTA DE TOKENS",
        "fase": "amarillo",
        "etiqueta": LEXICO,
        "capturas": ["lexer-tokens"],
        "puntos": [
            ("L22", "PLY exige la tupla tokens con todos los tipos."),
            ("L23", "Valores: nombre, entero, decimal y cadena."),
            ("L24–27", "Aritmética, comparación y delimitadores."),
            ("L28", "Se añaden los tipos de las reservadas."),
        ],
        "nota": (
            "PLY necesita conocer todos los tipos de token. Esta tupla los declara: valores, operadores "
            "aritméticos, de comparación, la asignación y los delimitadores. Al final se suman los tipos de las "
            "palabras reservadas para no repetirlos."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "OPERADORES DE UNO Y DOS CARACTERES",
        "fase": "amarillo",
        "etiqueta": LEXICO,
        "capturas": ["lexer-operadores", "lexer-dos-caracteres"],
        "disposicion": "horizontal",
        "puntos": [
            ("L31–45", "Un carácter: una expresión regular en t_."),
            ("L49–51", ">= es una función: PLY prueba primero las funciones."),
            ("", "Por eso >= no se corta en > y =."),
        ],
        "nota": (
            "Los operadores de un carácter se declaran como cadenas con su expresión regular. Los de dos "
            "caracteres se declaran como funciones, porque PLY prueba primero las funciones en orden de "
            "definición. Así, al leer >= gana MAYOR_IGUAL antes que MAYOR."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "NÚMEROS: DEL LEXEMA AL VALOR",
        "fase": "amarillo",
        "etiqueta": LEXICO,
        "capturas": ["lexer-numeros"],
        "puntos": [
            ("L119–122", "DECIMAL va antes: 15.5 no se corta en 15."),
            ("L121", "El lexema se convierte en float."),
            ("L127–128", "ENTERO usa int(): el lexema 08 vale 8."),
        ],
        "nota": (
            "El orden importa: si ENTERO estuviera antes, 15.5 se leería como 15 y luego un error. Cada función "
            "convierte el lexema a su valor numérico. Por eso el caso 08 y 09 del Word funciona: el lexema se "
            "conserva en el fuente y el valor del token es 8 o 9."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "IDENTIFICADOR O PALABRA RESERVADA",
        "fase": "amarillo",
        "etiqueta": LEXICO,
        "capturas": ["lexer-identificador"],
        "puntos": [
            ("L157", "Letra o _, después letras, dígitos o _."),
            ("L158–160", "Si está en reserved, cambia el tipo."),
            ("L162–165", "'si' en minúsculas se informa como error."),
            ("L166", "Si no, es un IDENTIFICADOR."),
        ],
        "nota": (
            "Una sola regla reconoce todos los nombres. Después se consulta reserved: si el lexema es una palabra "
            "reservada, el tipo del token cambia. Si es una reservada mal escrita, por ejemplo 'mientras', se "
            "informa error. Todo lo demás, como nota1 o promedio, es un IDENTIFICADOR."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "LO QUE SE DESCARTA Y CÓMO SE CONSTRUYE",
        "fase": "amarillo",
        "etiqueta": LEXICO,
        "capturas": ["lexer-ignorar", "lexer-construir"],
        "disposicion": "vertical",
        "puntos": [
            ("L170", "Espacios y tabulaciones se ignoran."),
            ("L174–176", "Los saltos solo cuentan líneas."),
            ("L209", "lex.lex() arma el lexer con las reglas."),
            ("L213–215", "Cada ejecución usa una copia limpia."),
        ],
        "nota": (
            "t_ignore descarta los espacios sin crear tokens. t_newline no devuelve token, solo suma líneas para "
            "que los errores digan dónde están. lex.lex() lee todas las reglas t_ del módulo. nuevo_lexer hace una "
            "copia por ejecución, con la línea en 1 y la lista de errores vacía."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "SALIDA REAL: LOS TOKENS DEL PROGRAMA",
        "fase": "amarillo",
        "etiqueta": LEXICO,
        "capturas": ["salida-tokens"],
        "puntos": [
            ("", "Cada fila es un token: posición, tipo y valor."),
            ("", "continuar → IDENTIFICADOR, == → IGUAL."),
            ("", "El programa oficial: 69 tokens, 0 errores."),
        ],
        "nota": (
            "Esto lo devuelve el backend al tokenizar el programa oficial. Vemos la posición, el tipo de token y "
            "el valor. Son 69 tokens y ningún error léxico; esta lista es la entrada del parser."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "TABLA DE SÍMBOLOS",
        "fase": "amarillo",
        "etiqueta": "ANÁLISIS LÉXICO · simbolos.py",
        "capturas": ["simbolos"],
        "puntos": [
            ("L11", "Solo se registran los IDENTIFICADOR."),
            ("L13–15", "Guarda la primera aparición."),
            ("L16–18", "Cuenta apariciones y líneas."),
            ("", "Es información del texto, no valores."),
        ],
        "nota": (
            "La tabla de símbolos se arma con los tokens: por cada nombre distinto guarda dónde aparece por "
            "primera vez, cuántas veces y en qué líneas. No tiene valores, porque todavía no se ejecutó nada."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "SÍMBOLOS NO SON VARIABLES",
        "fase": "amarillo",
        "etiqueta": "SALIDA REAL",
        "capturas": ["salida-simbolos"],
        "puntos": [
            ("", "Arriba: dónde aparece cada nombre."),
            ("", "Abajo: el valor que dejó la ejecución."),
            ("", "promedio termina en 15.5 y continuar en 0."),
        ],
        "nota": (
            "Esta distinción suele preguntarse. La tabla de símbolos es léxica: posiciones y apariciones. Las "
            "variables son el entorno de ejecución del intérprete: nombre, tipo y valor final."
        ),
    },
    {
        "tipo": "divisor",
        "numero": "2",
        "titulo": "ANÁLISIS SINTÁCTICO",
        "fase": "celeste",
        "archivo": "parser.py · PLY yacc (LALR)",
        "texto": "Entrada: la lista de tokens.\nSalida: la raíz del AST, un objeto Programa.",
    },
    {
        "tipo": "codigo",
        "titulo": "PRECEDENCIA Y ASOCIATIVIDAD",
        "fase": "celeste",
        "etiqueta": SINTACTICO,
        "capturas": ["parser-precedencia"],
        "puntos": [
            ("L18–23", "De menor a mayor prioridad."),
            ("L19", "+ y − al final: 2 + 3 * 4 = 14."),
            ("L21–22", "Signo negativo y ^ a la derecha."),
            ("L25", "La gramática empieza en programa."),
        ],
        "nota": (
            "La tabla precedence resuelve la ambigüedad de las expresiones, igual que en el ejemplo de la Sesión 6. "
            "Las filas de abajo tienen más prioridad: la multiplicación se agrupa antes que la suma. left indica que "
            "10 - 4 - 3 se agrupa como (10 - 4) - 3. start dice que el símbolo inicial es programa."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "UN PROGRAMA ES INICIO … FIN",
        "fase": "celeste",
        "etiqueta": SINTACTICO,
        "capturas": ["parser-programa"],
        "puntos": [
            ("L52", "La regla está en el docstring de la función."),
            ("L53", "La acción crea el nodo raíz: arbol.Programa."),
            ("L54", "ubicar le pone la línea y columna del token."),
            ("L58–60", "sentencias acumula una lista."),
            ("L63–65", "vacio permite un bloque sin instrucciones."),
        ],
        "nota": (
            "En PLY cada regla se escribe en el docstring de una función p_. Cuando el parser reduce esa regla, "
            "ejecuta la función: p[1], p[2]... son los símbolos de la derecha y p[0] es el resultado. programa "
            "crea el objeto Programa, la raíz del AST; ubicar le copia la línea y la columna de INICIO. sentencias "
            "es recursiva por la izquierda y va armando la lista de nodos."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "SENTENCIAS, ASIGNACIÓN E IMPRIMIR",
        "fase": "celeste",
        "etiqueta": SINTACTICO,
        "capturas": ["parser-sentencias"],
        "puntos": [
            ("L69–73", "Cinco clases de sentencia."),
            ("L79", "nombre = expresión ;"),
            ("L80–82", "Crea Variable y Asignacion(variable, expresión)."),
            ("L88", "imprimir(expresión); crea Imprimir."),
        ],
        "nota": (
            "Una sentencia puede ser asignación, imprimir, registrar, SI o MIENTRAS. La asignación necesita un "
            "nombre, el signo igual, una expresión y punto y coma. Como en el Assign(var, expr) de la Sesión 6, el "
            "nombre se guarda como un nodo Variable y la expresión como otro nodo."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "SI / SINO, MIENTRAS Y BLOQUES",
        "fase": "celeste",
        "etiqueta": SINTACTICO,
        "capturas": ["parser-control", "parser-bloque"],
        "disposicion": "vertical",
        "puntos": [
            ("L111–112", "SI con o sin SINO."),
            ("L113", "Sin SINO, ese cuerpo queda en None."),
            ("L114", "SentenciaSi(condición, cuerpo_si, cuerpo_sino)."),
            ("L120", "SentenciaMientras(condición, cuerpo)."),
            ("L144–145", "Bloque: la lista de sentencias entre llaves."),
        ],
        "nota": (
            "Aquí el parser no ejecuta nada: solo guarda en el AST la condición y los bloques. SentenciaSi es el "
            "IfStatement de la Sesión 6, con el SINO opcional en None. Eso permite que el intérprete elija una rama "
            "en el SI y repita el bloque del MIENTRAS."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "CONDICIONES",
        "fase": "celeste",
        "etiqueta": SINTACTICO,
        "capturas": ["parser-condicion"],
        "puntos": [
            ("L150–155", "Seis comparadores entre dos expresiones."),
            ("L156", "Comparacion(izquierda, operador, derecha)."),
            ("L157", "Su posición es la del operador."),
            ("", "promedio >= 11 queda como un nodo."),
        ],
        "nota": (
            "Las condiciones de SI y MIENTRAS comparan dos expresiones. El nodo guarda los dos lados y el operador, "
            "en el mismo orden que la regla: p[1], p[2], p[3]. La comparación se resolverá recién en el intérprete."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "SALIDA REAL: LA TRAZA LALR",
        "fase": "celeste",
        "etiqueta": "SALIDA REAL",
        "capturas": ["salida-traza"],
        "puntos": [
            ("", "DESPLAZAR mete el token en la pila."),
            ("", "REDUCIR aplica una regla (R40: expresion → ENTERO)."),
            ("", "Cada reducción ejecuta su p_ y crea un nodo."),
            ("", "139 pasos y ACEPTAR al final."),
        ],
        "nota": (
            "La traza muestra el trabajo del parser LALR sobre el programa oficial. Desplaza tokens a la pila y "
            "reduce cuando reconoce el lado derecho de una regla; en cada reducción se ejecuta la función p_ que "
            "crea el nodo. Termina reduciendo programa → INICIO sentencias FIN y aceptando."
        ),
    },
    {
        "tipo": "divisor",
        "numero": "3",
        "titulo": "EL AST",
        "fase": "celeste",
        "archivo": "Árbol de sintaxis abstracta · arbol.py",
        "texto": (
            "Como en la Sesión 6: las clases del AST, su construcción en el parser,\nla generación y la visualización."
        ),
    },
    {
        "tipo": "equivalencias",
        "titulo": "LAS CLASES DE LA SESIÓN 6, EN HUARANGO",
        "fase": "celeste",
        "etiqueta": "AST · SESIÓN 6 → arbol.py",
        "nota": (
            "Tomamos las clases de la Sesión 6 y las escribimos en español, con los mismos atributos y en el mismo "
            "orden: Number(value) es Numero(valor), BinOp(left, op, right) es OperacionBinaria(izquierda, operador, "
            "derecha) y IfStatement es SentenciaSi con el SINO opcional. Huarango necesita además nodos para el "
            "programa, el MIENTRAS, las comparaciones, imprimir, registrar, los textos y raiz. Cada firma de esta "
            "tabla se comprobó contra arbol.py al generar la presentación."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "UNA CLASE POR NODO",
        "fase": "celeste",
        "etiqueta": AST,
        "capturas": ["arbol-nodo"],
        "puntos": [
            ("L4–7", "Nodo: la base, con línea y columna."),
            ("L11–13", "Programa guarda la lista de sentencias."),
            ("L17–20", "Asignacion(variable, expresion): el Assign de la Sesión 6."),
            ("", "Cada atributo es otro nodo: así se forma el árbol."),
        ],
        "nota": (
            "Cada clase tiene su __init__ y guarda a sus hijos como atributos, igual que en la Sesión 6. La única "
            "diferencia es la clase Nodo: todas heredan línea y columna, que el parser completa con ubicar(). Así "
            "un error de ejecución dice en qué línea está y el editor salta al hacer clic en un nodo."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "LAS HOJAS: NÚMEROS, TEXTOS Y VARIABLES",
        "fase": "celeste",
        "etiqueta": AST,
        "capturas": ["arbol-hojas"],
        "puntos": [
            ("L47–49", "Numero(valor): Number(5) de la Sesión 6."),
            ("L52–54", "Cadena(valor): un texto entre comillas."),
            ("L57–59", "Variable(nombre): Variable('x')."),
            ("", "No tienen hijos: son las hojas del árbol."),
        ],
        "nota": (
            "Las hojas guardan un valor y nada más. Numero(5) representa el número 5 y Variable('x') la variable x, "
            "exactamente como en la Sesión 6. Cadena es nueva porque Huarango imprime textos como \"APROBADO\"."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "OPERACIONES Y COMPARACIONES",
        "fase": "celeste",
        "etiqueta": AST,
        "capturas": ["arbol-binaria", "arbol-comparacion"],
        "disposicion": "horizontal",
        "pie": (
            "OperacionBinaria = BinOp · OperacionUnaria = UnaryOp · Comparacion: condiciones · "
            "LlamadaFuncion: raiz(x)."
        ),
        "nota": (
            "OperacionBinaria guarda el lado izquierdo, el operador y el lado derecho, en ese orden, como BinOp. "
            "OperacionUnaria es el UnaryOp del signo menos. Comparacion tiene la misma forma que una operación pero "
            "da verdadero o falso; la separamos porque solo puede ir en la condición de SI o MIENTRAS. "
            "LlamadaFuncion representa raiz(x)."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "SI Y MIENTRAS GUARDAN BLOQUES",
        "fase": "celeste",
        "etiqueta": AST,
        "capturas": ["arbol-control"],
        "puntos": [
            ("L33–37", "SentenciaSi(condicion, cuerpo_si, cuerpo_sino=None)."),
            ("L34", "El SINO es opcional, como else_body en la Sesión 6."),
            ("L40–43", "SentenciaMientras(condicion, cuerpo)."),
            ("", "Los cuerpos son listas de nodos."),
        ],
        "nota": (
            "SentenciaSi es el IfStatement de la Sesión 6: condición, cuerpo del SI y cuerpo del SINO, que vale "
            "None cuando no hay SINO. SentenciaMientras no estaba en la sesión; tiene la misma idea: una condición "
            "y una lista de sentencias que el intérprete repetirá."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "LA CONSTRUCCIÓN: CADA REGLA CREA UN NODO",
        "fase": "celeste",
        "etiqueta": CONSTRUCCION,
        "capturas": ["parser-expresiones"],
        "puntos": [
            ("L161–168", "Una regla para todas las operaciones."),
            ("L169", "p[0] = OperacionBinaria(p[1], p[2], p[3])."),
            ("", "p[1] izquierda · p[2] operador · p[3] derecha."),
            ("L174–175", "-x crea OperacionUnaria con %prec NEGATIVO."),
        ],
        "nota": (
            "Esta es la regla p_expression_binop de la Sesión 6 en Huarango. Al leer 3 + 4, p[1] es el nodo "
            "Numero(3), p[2] es el operador '+', p[3] es Numero(4) y p[0] es el nodo que queda para toda la regla. "
            "La tabla de precedencia decide cómo se agrupan; el signo menos usa %prec para no confundirse con la "
            "resta."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "NÚMEROS, PARÉNTESIS Y VARIABLES",
        "fase": "celeste",
        "etiqueta": CONSTRUCCION,
        "capturas": ["parser-hojas"],
        "puntos": [
            ("L185–187", "Paréntesis: p[0] = p[2]; no crean nodo."),
            ("L193", "ENTERO o DECIMAL → Numero(p[1])."),
            ("L199", "CADENA → Cadena(p[1])."),
            ("L205", "IDENTIFICADOR → Variable(p[1])."),
        ],
        "nota": (
            "Son las reglas de números y de paréntesis de la Sesión 6. El token trae el valor, por ejemplo 3, y "
            "la regla crea Numero(3). Con los paréntesis solo se devuelve la expresión interior: el paréntesis "
            "desaparece del AST y queda en la forma del árbol."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "A MANO Y CON EL PARSER: EL MISMO NODO",
        "fase": "celeste",
        "etiqueta": "SALIDA REAL · arbol.py",
        "capturas": ["salida-clases"],
        "puntos": [
            ("", "Arriba: el nodo creado a mano, como en clase."),
            ("", "vars() muestra sus atributos: dos nodos y '+'."),
            ("", "Abajo: el parser crea el mismo objeto al leer x = 3 + 4."),
        ],
        "nota": (
            "Primero construimos OperacionBinaria(Numero(3), '+', Numero(4)) a mano, igual que BinOp en la sesión. "
            "Después le damos al parser el programa x = 3 + 4 y obtenemos un objeto de la misma clase con los "
            "mismos hijos. Es la prueba de que las reglas construyen el AST con estas clases."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "LA GENERACIÓN: parser.parse DEVUELVE LA RAÍZ",
        "fase": "celeste",
        "etiqueta": "AST · LA GENERACIÓN · parser.py",
        "capturas": ["parser-analizar"],
        "puntos": [
            ("L505", "Un candado: PLY guarda estado en el parser."),
            ("L510", "parse aplica las reglas y devuelve Programa."),
            ("L511–512", "Con demasiados errores se detiene."),
            ("L516", "Con cualquier error, no hay programa."),
        ],
        "nota": (
            "Como ast = parser.parse(...) en la Sesión 6: el lexer da los tokens, el parser aplica las reglas y "
            "devuelve el nodo raíz, que es el AST completo. Usamos un candado porque el objeto de PLY guarda sus "
            "pilas. Si hubo algún error sintáctico devolvemos None: aunque el parser se recupere para informar más "
            "errores, ese árbol nunca llega al intérprete."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "LA VISUALIZACIÓN: print_ast",
        "fase": "celeste",
        "etiqueta": VISUALIZACION,
        "capturas": ["respuesta-arbol-texto"],
        "puntos": [
            ("L41", "La cabecera de la Sesión 6."),
            ("L47", "space = '  ' * indent: dos espacios por nivel."),
            ("L48–51", "isinstance decide qué se imprime."),
            ("L54–55", "Los hijos se recorren con indent + 1."),
        ],
        "nota": (
            "recorrer es el print_ast de la Sesión 6: mira la clase del nodo con isinstance, imprime su nombre con "
            "dos espacios por nivel y se llama a sí misma para los hijos con un nivel más. La única diferencia es "
            "que guarda las líneas en una lista para enviarlas al editor en vez de imprimirlas."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "OPERACIONES: PRIMERO EL NODO, LUEGO SUS HIJOS",
        "fase": "celeste",
        "etiqueta": VISUALIZACION,
        "capturas": ["respuesta-recorrer"],
        "puntos": [
            ("L73–74", "Numero(valor), como Number(3)."),
            ("L77–78", "Variable(nombre)."),
            ("L80", "OperacionBinaria(+), como BinOp('+')."),
            ("L81–82", "Luego la izquierda y la derecha, un nivel más."),
        ],
        "nota": (
            "Para una operación se imprime el nodo con su operador y después, recursivamente, el hijo izquierdo y "
            "el derecho con un nivel más de sangría. Es el mismo recorrido de print_ast con BinOp en la Sesión 6."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "EL EJEMPLO DE LA SESIÓN 6, EN HUARANGO",
        "fase": "celeste",
        "etiqueta": "SALIDA REAL · print_ast",
        "capturas": ["salida-ast-sesion6"],
        "puntos": [
            ("", "Programa: z = 4; x = 2 + (z − 1); y = 3 + 4 * 2;"),
            ("", "Los paréntesis se descartan: z − 1 es hijo del +."),
            ("", "En 3 + 4 * 2 el producto queda debajo de la suma."),
            ("", "Al ejecutar: x = 5 e y = 11."),
        ],
        "nota": (
            "Los dos ejemplos de la sesión: 2 + (z - 1) de la diapositiva 12 y 3 + 4 * 2 de la diapositiva 27. Este es "
            "el texto que genera el backend. Los paréntesis se descartan: z - 1 queda como hijo derecho del +. En "
            "3 + 4 * 2 el producto queda debajo de la suma, por eso se calcula primero: y vale 11 y x vale 5."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "EL MISMO ÁRBOL, DIBUJADO",
        "fase": "celeste",
        "etiqueta": "LA INTERFAZ · vista Árbol",
        "capturas": ["ui-sesion6-arbol"],
        "pie": "Una tarjeta por objeto de arbol.py; cada arista, el nombre del atributo. Sin nodos de paréntesis.",
        "nota": (
            "La interfaz dibuja los mismos objetos: tres Asignacion bajo Programa. En x, OperacionBinaria(+) tiene "
            "a Numero(2) a la izquierda y a OperacionBinaria(-) a la derecha; en y, el producto 4 * 2 cuelga de la "
            "suma. Es el dibujo de la diapositiva 12 de la Sesión 6, hecho por el compilador."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "DEL OBJETO AL JSON QUE DIBUJA EL EDITOR",
        "fase": "celeste",
        "etiqueta": "AST · respuesta.py",
        "capturas": ["respuesta-nodo"],
        "puntos": [
            ("L28", "Si es un nodo de arbol.py…"),
            ("L29", "tipo = el nombre de su clase."),
            ("L30–32", "Cada atributo de vars() se convierte también."),
            ("L34–35", "Las listas de sentencias, una por una."),
        ],
        "nota": (
            "Para que la interfaz dibuje el árbol, nodo() recorre los objetos y arma diccionarios: el nombre de la "
            "clase, su posición y cada atributo con el mismo nombre que en __init__. Por eso las aristas del dibujo "
            "dicen izquierda, derecha, condicion o cuerpo_si."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "EL AST DEL PROGRAMA OFICIAL, DIBUJADO",
        "fase": "celeste",
        "etiqueta": "LA INTERFAZ · vista Árbol",
        "capturas": ["ui-arbol"],
        "puntos": [
            ("", "Cada tarjeta es un objeto: clase y atributos."),
            ("", "Las aristas llevan el nombre del atributo."),
            ("", "Programa → SentenciaMientras → su cuerpo."),
            ("", "Clic en una tarjeta: el editor salta a su línea."),
        ],
        "nota": (
            "Este es el AST del programa del Word en la ventana del compilador. La raíz es Programa; la primera "
            "Asignacion es continuar = 1 y después viene SentenciaMientras con su Comparacion y su cuerpo. Cada "
            "tarjeta muestra la clase y los valores de sus atributos, y cada arista el nombre del atributo."
        ),
    },
    {
        "tipo": "pareja",
        "titulo": "PLEGAR Y DESPLEGAR EL ÁRBOL",
        "fase": "celeste",
        "etiqueta": "LA INTERFAZ · vista Árbol",
        "capturas": ["ui-arbol-plegado", "ui-arbol-completo"],
        "proporcion": 0.38,
        "rotulos": [
            "Plegar: solo las sentencias; +N = nodos ocultos",
            "Desplegar y Ajustar: el árbol completo del programa oficial",
        ],
        "nota": (
            "El árbol del programa oficial tiene más de cuarenta nodos. Con Plegar quedan solo las sentencias del "
            "programa: la Asignacion de continuar y el SentenciaMientras, con la cantidad de nodos que esconde cada "
            "rama. Cada rama se abre con un clic; Desplegar y Ajustar muestran la forma completa."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "LA VISTA TEXTO: EL print_ast DEL PROGRAMA OFICIAL",
        "fase": "celeste",
        "etiqueta": "LA INTERFAZ · vista Texto",
        "capturas": ["ui-texto-a", "ui-texto-b"],
        "disposicion": "horizontal",
        "puntos": [
            ("", "Es el campo arbol_texto de la respuesta."),
            ("", "Dos espacios por nivel, como print_ast."),
            ("", "cuerpo:, cuerpo_si: y cuerpo_sino: nombran las listas."),
            ("", "La suma de las cuatro notas queda dentro de la división."),
        ],
        "nota": (
            "La vista Texto muestra lo que devuelve el backend en arbol_texto, aquí partido en dos columnas. Se lee "
            "de arriba abajo: Programa, la Asignacion de continuar y el SentenciaMientras con su Comparacion y su "
            "cuerpo. En el promedio, las tres sumas quedan dentro de la división entre 4, por los paréntesis."
        ),
    },
    {
        "tipo": "divisor",
        "numero": "4",
        "titulo": "INTÉRPRETE",
        "fase": "naranja",
        "archivo": "interprete.py",
        "texto": "Entrada: el AST.\nSalida: lo que imprime el programa y el valor final de cada variable.",
    },
    {
        "tipo": "codigo",
        "titulo": "LÍMITES: NINGÚN PROGRAMA SE CUELGA",
        "fase": "naranja",
        "etiqueta": INTERPRETE,
        "capturas": ["interprete-limites", "interprete-paso"],
        "disposicion": "vertical",
        "puntos": [
            ("L11", "Máximo 100 000 pasos."),
            ("L12", "Máximo 2 segundos."),
            ("L56–59", "Superar los pasos es un error de límite."),
            ("L60–61", "También se controla el tiempo."),
        ],
        "nota": (
            "Un MIENTRAS que nunca termina no debe colgar el servidor. Cada sentencia y cada vuelta cuentan un "
            "paso; al superar el máximo o el tiempo, el intérprete lanza un error de límite controlado."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "EJECUTAR SENTENCIAS CON isinstance",
        "fase": "naranja",
        "etiqueta": INTERPRETE,
        "capturas": ["interprete-sentencias"],
        "puntos": [
            ("L64–67", "bloque recorre una lista de sentencias."),
            ("L66", "Cada sentencia cuenta un paso."),
            ("L69–79", "isinstance elige qué hacer con el nodo."),
            ("", "Un nodo Asignacion va a ejecutar_asignacion."),
        ],
        "nota": (
            "Recorrer el AST para ejecutarlo usa la misma técnica que eval_expr en la Sesión 6: preguntar la clase "
            "del nodo con isinstance. bloque recorre la lista de sentencias de Programa o de un cuerpo, y cada "
            "objeto se envía al método que sabe ejecutarlo."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "ASIGNAR E IMPRIMIR",
        "fase": "naranja",
        "etiqueta": INTERPRETE,
        "capturas": ["interprete-asignar"],
        "puntos": [
            ("L82", "Guarda el valor con el nombre de su Variable."),
            ("L85", "imprimir evalúa su expresión."),
            ("L86–87", "Con demasiadas líneas, error de límite."),
            ("L88", "El texto se agrega a la salida."),
        ],
        "nota": (
            "Una Asignacion evalúa su expresión y guarda el resultado con el nombre de su Variable, en el "
            "diccionario resultado.variables. Imprimir evalúa su expresión y agrega el texto a la salida, con un "
            "límite de líneas para que un bucle no llene la respuesta."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "SI / SINO Y MIENTRAS DE VERDAD",
        "fase": "naranja",
        "etiqueta": INTERPRETE,
        "capturas": ["interprete-control"],
        "puntos": [
            ("L107–108", "Verdadero: solo cuerpo_si."),
            ("L109–110", "Falso y con SINO: solo cuerpo_sino."),
            ("L113", "La condición se reevalúa cada vuelta."),
            ("L114", "Cada vuelta suma un paso."),
        ],
        "nota": (
            "Aquí se cumple el requisito de ejecutar el control de flujo, no solo reconocerlo. SI evalúa la "
            "condición y recorre una sola rama. MIENTRAS vuelve a evaluar la condición antes de cada vuelta; "
            "por eso continuar = 0 termina el ciclo."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "EVALUAR EXPRESIONES: eval_expr",
        "fase": "naranja",
        "etiqueta": INTERPRETE,
        "capturas": ["interprete-evaluar"],
        "puntos": [
            ("L119–120", "Numero o Cadena: su valor."),
            ("L121–124", "Variable: se lee; sin valor es error."),
            ("L132–133", "Comparacion: verdadero o falso."),
            ("L134", "Lo demás: una operación."),
        ],
        "nota": (
            "evaluar es el eval_expr de la Sesión 6: si el nodo es un Numero devuelve su valor; si es una operación "
            "evalúa sus hijos. Las variables se buscan en el entorno; usar una antes de asignarla es un error "
            "semántico con su posición."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "OPERACIONES ARITMÉTICAS",
        "fase": "naranja",
        "etiqueta": INTERPRETE,
        "capturas": ["interprete-operar"],
        "puntos": [
            ("L143–144", "Primero se evalúan ambos hijos."),
            ("L146–147", "No se opera con texto."),
            ("L148–153", "+ − * con control de tamaño."),
            ("L155–156", "Dividir entre cero es un error."),
        ],
        "nota": (
            "Como en eval_expr: l = evaluar(izquierda), r = evaluar(derecha) y el operador del nodo decide la "
            "operación. Se usa Python sobre valores ya evaluados del AST, no eval sobre el texto del alumno. Los "
            "errores de tipo y la división entre cero se informan con posición."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "COMPARAR: promedio >= 11",
        "fase": "naranja",
        "etiqueta": INTERPRETE,
        "capturas": ["interprete-comparar"],
        "puntos": [
            ("L189–190", "No se compara número con texto."),
            ("L191–192", "Los textos solo con == y !=."),
            ("L193–200", "El operador elige la comparación."),
            ("", "15.5 >= 11 → verdadero → APROBADO."),
        ],
        "nota": (
            "comparar evalúa ambos lados, revisa que los tipos sean compatibles y aplica el operador del nodo. "
            "Con el promedio 15.5 el resultado es verdadero y ejecutar_si recorre el bloque que imprime APROBADO."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "SALIDA REAL: LOS CASOS DEL WORD",
        "fase": "naranja",
        "etiqueta": "SALIDA REAL",
        "capturas": ["salida-casos"],
        "puntos": [
            ("", "15, 14, 16, 17 → 15.5 → APROBADO."),
            ("", "8, 10, 9, 7 → 8.5 → DESAPROBADO."),
            ("", "11, 10, 08, 09 → 9.5 → DESAPROBADO."),
            ("", "En los tres, continuar termina en 0."),
        ],
        "nota": (
            "Los tres casos del Word ejecutados por el backend. El resultado sale del programa en el lenguaje "
            "fuente: cambiamos las notas y el intérprete toma otra rama. 08 y 09 aparecen como 8 y 9 porque son "
            "valores, no lexemas."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "SALIDA REAL: VARIAS VUELTAS Y PRECEDENCIA",
        "fase": "naranja",
        "etiqueta": "SALIDA REAL",
        "capturas": ["salida-programas"],
        "puntos": [
            ("", "El contador repite tres veces."),
            ("", "2 + 3 * 4 = 14: primero el producto."),
            ("", "(2 + 3) * 4 = 20: manda el paréntesis."),
            ("", "7 / 2 = 3.5: la división da decimal."),
        ],
        "nota": (
            "El programa del Word hace una sola vuelta; este contador demuestra que el MIENTRAS repite de verdad. "
            "El segundo programa confirma la precedencia y la agrupación con paréntesis."
        ),
    },
    {
        "tipo": "divisor",
        "numero": "5",
        "titulo": "ERRORES",
        "fase": "fucsia",
        "archivo": "errores.py · lexer.py · parser.py",
        "texto": "Cada error dice categoría, mensaje, línea y columna.\nUn programa con errores no se ejecuta.",
    },
    {
        "tipo": "codigo",
        "titulo": "UN DIAGNÓSTICO PARA TODAS LAS FASES",
        "fase": "fucsia",
        "etiqueta": "ERRORES · errores.py",
        "capturas": ["errores"],
        "puntos": [
            ("L11–16", "Categoría, mensaje y posición."),
            ("L19–22", "ErrorCompilador lleva el diagnóstico."),
            ("L25–26", "La columna sale de la posición de PLY."),
        ],
        "nota": (
            "Léxico, sintáctico, semántico, ejecución y límite usan el mismo formato. Así el error siempre dice "
            "qué pasó y dónde. calcular_columna convierte la posición absoluta de PLY en columna de la línea."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "ERROR LÉXICO: SÍMBOLO DESCONOCIDO",
        "fase": "fucsia",
        "etiqueta": LEXICO,
        "capturas": ["lexer-error"],
        "puntos": [
            ("L180", "PLY llama t_error si nada reconoce el carácter."),
            ("L188–191", "Mensajes para tildes y '!'."),
            ("L193", "Cualquier otro: Carácter ilegal."),
            ("L195", "Salta el carácter y sigue revisando."),
        ],
        "nota": (
            "Cuando ninguna regla reconoce el carácter, PLY llama t_error. Registramos el diagnóstico con su "
            "posición y saltamos ese carácter para encontrar más errores en una sola pasada."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "ERROR SINTÁCTICO: UNA PISTA ÚTIL",
        "fase": "fucsia",
        "etiqueta": SINTACTICO,
        "capturas": ["parser-pista"],
        "puntos": [
            ("L306–307", "Falta INICIO."),
            ("L308–309", "Paréntesis sin cerrar."),
            ("L310–311", "Falta ';' al final."),
            ("L312–317", "Llave sin cerrar, falta FIN o sobra código."),
        ],
        "nota": (
            "p_error recibe qué tokens esperaba el parser en ese estado. pista revisa paréntesis y llaves abiertos "
            "y elige el mensaje más útil: falta ';', falta ')' o '}', falta FIN."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "RECUPERARSE PARA INFORMAR MÁS",
        "fase": "fucsia",
        "etiqueta": SINTACTICO,
        "capturas": ["parser-recuperacion"],
        "puntos": [
            ("L356–362", "Inserta el token que falta y relee."),
            ("L364", "Si no hay arreglo: modo pánico."),
            ("", "Sirve para avisar; nunca para ejecutar."),
        ],
        "nota": (
            "Si sabemos qué token falta, lo insertamos virtualmente y volvemos a leer el que falló; así el análisis "
            "sigue y puede encontrar otros errores. Si no, PLY usa las producciones de error, por ejemplo "
            "sentencia : error PUNTO_COMA, y descarta tokens hasta el próximo punto y coma. En ambos casos el AST "
            "no se ejecuta."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "SALIDA REAL: TRES ERRORES CONTROLADOS",
        "fase": "fucsia",
        "etiqueta": "SALIDA REAL",
        "capturas": ["salida-errores"],
        "puntos": [
            ("", "Léxico: '@' en la línea 2."),
            ("", "Sintáctico: falta ';' antes de MIENTRAS."),
            ("", "Límite: el bucle infinito se detiene."),
            ("", "Con error léxico o sintáctico no hay AST."),
        ],
        "nota": (
            "Los tres ejemplos de error ejecutados por el backend. Ninguno produce salida. El bucle infinito sí "
            "tiene AST porque su sintaxis es correcta; lo detiene el límite de pasos durante la ejecución."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "PRUEBAS DE LOS CASOS OFICIALES",
        "fase": "verde",
        "etiqueta": "VERIFICACIÓN · pytest",
        "capturas": ["test-oficiales"],
        "puntos": [
            ("L57", "El caso aprobado del Word."),
            ("L58–59", "Los dos desaprobados del Word."),
            ("L60–61", "El límite: 11 aprueba, 10.75 no."),
        ],
        "nota": (
            "Las pruebas ejecutan el programa de la consigna con cada juego de notas y comprueban salida, "
            "promedio y valores finales. No están escritas a mano en Python: se compila el programa fuente."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "SALIDA REAL: PYTEST",
        "fase": "verde",
        "etiqueta": "VERIFICACIÓN",
        "capturas": ["salida-pytest"],
        "puntos": [
            ("", "Cinco juegos de notas y tres archivos .hua."),
            ("", "PYTEST_RESUMEN"),
            ("", "Incluye las pruebas de las clases del AST."),
            ("", "El aviso es de la librería de pruebas HTTP."),
        ],
        "nota": (
            "Salida real de pytest sobre el backend en el commit presentado. La suite completa incluye "
            "test_arbol.py, que comprueba las clases del AST y el formato de print_ast."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "SALIDA REAL: LA RESPUESTA HTTP",
        "fase": "verde",
        "etiqueta": "VERIFICACIÓN · FastAPI",
        "capturas": ["salida-http"],
        "puntos": [
            ("", "Una sola respuesta JSON con todas las fases."),
            ("", "arbol y arbol_texto: el AST en dos formas."),
            ("", "salida y variables vienen del intérprete."),
        ],
        "nota": (
            "Petición real a la aplicación FastAPI del backend con el programa contador. La respuesta trae los "
            "tokens, el AST como JSON y como texto, la salida, las variables y los diagnósticos; los campos largos "
            "se resumen en la captura."
        ),
    },
    {
        "tipo": "divisor",
        "numero": "6",
        "titulo": "LA INTERFAZ",
        "fase": "verde",
        "archivo": "frontend/ · Next.js + Monaco",
        "texto": "Envía el código al backend y dibuja su respuesta.\nNo compila nada por su cuenta.",
    },
    {
        "tipo": "codigo",
        "titulo": "EL NAVEGADOR ENVÍA EL CÓDIGO",
        "fase": "verde",
        "etiqueta": "LA INTERFAZ · lib/api.ts",
        "capturas": ["front-api"],
        "puntos": [
            ("L81", "ejecutar recibe el texto del editor."),
            ("L82–87", "POST a /api/ejecutar con {codigo, traza}."),
            ("L88–90", "Si el servidor falla, avisa con su código HTTP."),
            ("L91", "Devuelve el JSON del compilador."),
        ],
        "nota": (
            "Al pulsar Ejecutar, la interfaz llama a ejecutar con el texto del editor. Hace un POST con el código "
            "y la opción de traza, y devuelve el JSON que respondió el compilador. No hay análisis en el navegador."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "NEXT.JS REENVÍA AL BACKEND",
        "fase": "verde",
        "etiqueta": "LA INTERFAZ · app/api/ejecutar/route.ts",
        "capturas": ["front-proxy"],
        "puntos": [
            ("L1", "Dirección del backend FastAPI."),
            ("L5–8", "Reenvía el mismo cuerpo a /api/ejecutar."),
            ("L11–14", "Devuelve la respuesta sin cambiarla."),
            ("L16", "Sin backend: 502, no un error del programa."),
        ],
        "nota": (
            "La ruta de Next.js es un puente: recibe la petición del navegador, la reenvía al backend y devuelve su "
            "respuesta tal cual. Si el backend no contesta, responde 502: es un problema de conexión, no un error "
            "sintáctico."
        ),
    },
    {
        "tipo": "filas",
        "titulo": "LOS CASOS DEL WORD, EN EL EDITOR",
        "fase": "verde",
        "etiqueta": "LA INTERFAZ · capturas reales",
        "filas": [
            ("Aprobado\n15.5", ["ui-aprobado-notas", "ui-aprobado-terminal"]),
            ("Desaprobado\n8.5", ["ui-desaprobado-notas", "ui-desaprobado-terminal"]),
            ("Adicional\n9.5", ["ui-adicional-notas", "ui-adicional-terminal"]),
        ],
        "pie": "Solo cambian las notas; promedio = (nota1 + nota2 + parcial + final) / 4 y SI/SINO decide la salida.",
        "nota": (
            "Los tres casos del Word ejecutados en el editor. A la izquierda las notas que se cambiaron en el "
            "programa; a la derecha la terminal con la salida. Son los mismos resultados que vimos en la salida "
            "del backend: 15.5 aprueba, 8.5 y 9.5 desaprueban."
        ),
    },
    {
        "tipo": "pareja",
        "titulo": "TOKENS Y VARIABLES EN EL PANEL",
        "fase": "verde",
        "etiqueta": "LA INTERFAZ · pestañas del panel",
        "capturas": ["ui-tokens", "ui-variables"],
        "rotulos": [
            "Tokens: la lista del lexer con línea:columna",
            "Variables: el entorno final del intérprete",
        ],
        "nota": (
            "Las pestañas solo dibujan campos de la respuesta. Tokens viene del análisis léxico; Variables, del "
            "diccionario del intérprete al terminar: promedio 15.5 decimal y continuar 0. Por eso coinciden con "
            "las salidas reales del backend."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "LA TRAZA LALR EN EL PANEL",
        "fase": "verde",
        "etiqueta": "LA INTERFAZ · pestaña Traza LALR",
        "capturas": ["ui-traza", "ui-traza-aceptar"],
        "disposicion": "vertical",
        "puntos": [
            ("", "Cada fila: pila, entrada y acción."),
            ("", "DESPLAZAR e ir a un estado; REDUCIR por una regla."),
            ("", "Al final: programa → INICIO sentencias FIN y aceptar."),
        ],
        "nota": (
            "La traza se pide con traza: true y muestra cada paso del autómata LALR sobre el programa: qué hay en "
            "la pila, qué token viene y qué acción toma. Termina reduciendo la regla del programa y aceptando."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "EL AST COMO DIAGRAMA DE FLUJO",
        "fase": "verde",
        "etiqueta": "LA INTERFAZ · vista Flujo",
        "capturas": ["ui-flujo"],
        "puntos": [
            ("", "Sale del mismo campo arbol."),
            ("", "SentenciaMientras → rombo que vuelve atrás."),
            ("", "SentenciaSi → rombo con dos salidas."),
            ("", "Las asignaciones, en cajas en orden."),
        ],
        "nota": (
            "La vista Flujo convierte el AST en un diagrama: cada SentenciaMientras es un rombo que vuelve a "
            "evaluarse en cada vuelta y cada SentenciaSi un rombo con dos ramas. No se analiza nada nuevo: es otra "
            "forma de dibujar los mismos objetos."
        ),
    },
    {
        "tipo": "mosaico",
        "titulo": "PANTALLA COMPLETA Y CELULAR",
        "fase": "verde",
        "etiqueta": "LA INTERFAZ · para exponer y para practicar",
        "capturas": ["ui-pantalla-completa", "ui-editor-390"],
        "nota": (
            "Para exponer, el panel del compilador pasa a pantalla completa con un botón, o se abre en otra ventana "
            "que se actualiza sola en cada ejecución. Y el editor funciona en un celular de 390 píxeles sin "
            "desbordarse."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "AUTOCOMPLETADO AL ESCRIBIR",
        "fase": "verde",
        "etiqueta": "LA INTERFAZ · editor Monaco",
        "capturas": ["ui-auto-variables", "ui-auto-plantillas", "ui-auto-dentro"],
        "disposicion": "vertical",
        "puntos": [
            ("", "Las variables que el programa ya asignó."),
            ("", "«si» ofrece SI en mayúscula: la única forma válida."),
            ("", "Plantillas de SI, SI SINO y MIENTRAS; Tab recorre sus casillas."),
            ("", "Dentro de cadenas y comentarios, nada."),
        ],
        "nota": (
            "Capturas con teclado real. Al escribir no aparece nota; al escribir si se ofrecen las plantillas en "
            "mayúscula, porque el lexer marca 'si' como error; y dentro del SI recién insertado, imp completa "
            "imprimir(valor); con la casilla lista para escribir."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "DE DÓNDE SALEN LAS SUGERENCIAS",
        "fase": "verde",
        "etiqueta": "LA INTERFAZ · lib/autocompletado.ts",
        "capturas": ["front-sugerir"],
        "lateral": "ui-auto-variables",
        "puntos": [
            ("L90", "Un nombre seguido de = que no es ==."),
            ("L91", "Las palabras reservadas no son variables."),
            ("L97", "En cadenas y comentarios no se sugiere."),
        ],
        "nota": (
            "Las sugerencias son funciones puras, probadas con node --test. variablesDe busca asignaciones en el "
            "texto, así funciona aunque el programa tenga errores mientras se escribe. Es una ayuda del editor: el "
            "análisis de verdad lo sigue haciendo PLY en el backend."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "LOS ERRORES, EN LA PESTAÑA PROBLEMAS",
        "fase": "fucsia",
        "etiqueta": "LA INTERFAZ · pestaña Problemas",
        "capturas": ["ui-error-lexico", "ui-error-sintactico", "ui-bucle-limite"],
        "disposicion": "vertical",
        "pie": "Léxico: '@' en Ln 2, Col 8 · Sintáctico: falta ';' en Ln 3 · Límite: el bucle infinito se detiene.",
        "nota": (
            "Los tres ejemplos de error en la interfaz. Cada diagnóstico muestra el mensaje, la categoría y la "
            "posición que calculó el backend. Ninguno produce salida."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "MONACO SUBRAYA LO QUE DICE PLY",
        "fase": "fucsia",
        "etiqueta": "LA INTERFAZ · editor-codigo.tsx",
        "capturas": ["front-marcas"],
        "lateral": "ui-marca-error",
        "puntos": [
            ("L301–310", "Cada diagnóstico se vuelve una marca."),
            ("L306–309", "Línea y columna vienen del backend."),
            ("L311", "setModelMarkers subraya en el editor."),
        ],
        "nota": (
            "El subrayado rojo no lo decide el editor. Este efecto toma los diagnósticos de la respuesta y los "
            "convierte en marcas de Monaco con la línea y columna del backend. A la derecha, la marca real al final "
            "de la línea 3, donde falta el punto y coma. Monaco no analiza: pinta el error que encontró PLY."
        ),
    },
    {"tipo": "metricas"},
    {"tipo": "cierre"},
]

# Las diez primeras son literales de la sección 12 del Word; las tres últimas son complementarias.
PREGUNTAS = [
    (
        "¿Qué función cumple el analizador léxico?",
        (
            "Lee el texto y lo agrupa en tokens con tipo, valor, línea y columna. Reconoce reservadas, nombres, "
            "números, cadenas y operadores; descarta espacios e informa caracteres inválidos. El programa oficial "
            "produce 69 tokens, que son la entrada del parser."
        ),
        "salida-tokens",
        "amarillo",
    ),
    (
        "¿Cuál es la diferencia entre lexema y token en su proyecto?",
        (
            "El lexema es el texto exacto: 08, promedio, >=. El token es su categoría: ENTERO, IDENTIFICADOR, "
            "MAYOR_IGUAL. En t_ENTERO el lexema 08 se convierte al valor 8 (L128): el tipo es ENTERO y el valor 8."
        ),
        "lexer-numeros",
        "amarillo",
    ),
    (
        "¿Cómo reconoce Lex las palabras reservadas?",
        (
            "No hay una regla por palabra. t_IDENTIFICADOR reconoce cualquier nombre y busca el lexema en reserved "
            "(L158). Si está, cambia el tipo: imprimir pasa a IMPRIMIR. Si solo cambia la capitalización, como "
            "'si', se informa un error (L162–165)."
        ),
        "lexer-identificador",
        "amarillo",
    ),
    (
        "¿Qué función cumplen las reglas de Yacc?",
        (
            "Cada función p_ declara una producción en su docstring (L52). PLY construye la tabla LALR, reduce los "
            "tokens según esas reglas y ejecuta la acción de cada regla, que crea un objeto de arbol.py: aquí, "
            "Programa (L53). Así se construye el AST, como en la Sesión 6."
        ),
        "parser-programa",
        "celeste",
    ),
    (
        "¿Cómo se representa una asignación en la gramática?",
        (
            "asignacion : IDENTIFICADOR ASIGNACION expresion PUNTO_COMA (L79). La acción crea Variable con el "
            "nombre y Asignacion(variable, expresion) (L80–82), el Assign(var, expr) de la Sesión 6. Al ejecutar, "
            "el intérprete evalúa la expresión y guarda el valor con ese nombre."
        ),
        "parser-asignacion",
        "celeste",
    ),
    (
        "¿Cómo se evalúa la condición promedio >= 11?",
        (
            "El parser crea Comparacion(promedio, '>=', 11). El intérprete evalúa ambos lados, revisa los tipos y "
            "aplica >= (L198). Con 15.5 da verdadero y se recorre solo cuerpo_si; con 8.5, solo cuerpo_sino."
        ),
        "interprete-comparar",
        "naranja",
    ),
    (
        "¿Dónde se almacenan los valores de nota1, nota2, parcial y final?",
        (
            "En el diccionario resultado.variables del intérprete (L82): cada asignación guarda nombre → valor y la "
            "respuesta lo devuelve con su tipo. La tabla de símbolos es otra: dice dónde aparece cada nombre, no "
            "su valor."
        ),
        "interprete-asignar",
        "naranja",
    ),
    (
        "¿Cómo evita el programa que el MIENTRAS se ejecute indefinidamente?",
        (
            "En la consigna, continuar = 0 vuelve falsa la condición. Para cualquier otro programa, contar_paso "
            "suma un paso por sentencia y por vuelta; al superar 100 000 pasos o 2 segundos (L57, L60) se detiene "
            "con un error de límite y el servicio sigue disponible."
        ),
        "interprete-paso",
        "naranja",
    ),
    (
        "¿Qué ocurre si se escribe un símbolo no reconocido?",
        (
            "Ninguna regla lo reconoce y PLY llama t_error (L180). Se registra un error léxico con el carácter, la "
            "línea y la columna, y skip(1) continúa para encontrar más errores (L195). Con errores léxicos el "
            "programa no se ejecuta."
        ),
        "lexer-error",
        "fucsia",
    ),
    (
        "¿Qué ocurre si se omite un punto y coma o una llave?",
        (
            "El parser LALR no puede continuar y llama p_error. pista revisa qué esperaba y qué quedó abierto: "
            "falta ';' (L310) o falta cerrar '}' (L312). El error se informa con posición; aunque el parser se "
            "recupere para buscar más errores, el AST no se ejecuta."
        ),
        "parser-pista",
        "fucsia",
    ),
    (
        "¿Por qué construir un AST en vez de ejecutar durante el parser?",
        (
            "Así se valida todo el programa antes de ejecutar: con cualquier error, programa queda en None (L516). "
            "El AST conserva los bloques de SI y MIENTRAS, para elegir una sola rama o repetir el cuerpo, algo "
            "imposible ejecutando en cada reducción."
        ),
        "parser-analizar",
        "celeste",
    ),
    (
        "¿Cómo resuelve Yacc la precedencia y la asociatividad?",
        (
            "La regla de expresiones es ambigua a propósito y la tabla precedence (L18–23) decide: * se agrupa "
            "antes que +, left agrupa 10 - 4 - 3 como (10 - 4) - 3 y ^ asocia a la derecha. Por eso 2 + 3 * 4 da 14."
        ),
        "parser-precedencia",
        "celeste",
    ),
    (
        "¿Cómo se relacionan sus clases del AST con las de la Sesión 6?",
        (
            "Son las mismas clases en español, con los mismos atributos y en el mismo orden: OperacionBinaria"
            "(izquierda, operador, derecha) (L62–66) es BinOp(left, op, right) y OperacionUnaria es UnaryOp "
            "(L69–72). El parser las crea igual: p[0] = OperacionBinaria(p[1], p[2], p[3])."
        ),
        "arbol-binaria",
        "celeste",
    ),
]
