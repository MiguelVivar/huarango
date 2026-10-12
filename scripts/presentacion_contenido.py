"""Contenido de la presentación: el compilador explicado con capturas reales de su código.

Cada diapositiva de código nombra capturas de capturas_codigo.py. Las referencias "L14" son números de
línea reales del archivo que aparece en la tarjeta; el generador comprueba que existan en la captura.
"""

EQUIPO = [
    "Miguel Alonso Vivar Farfán",
    "Mario Jesús Muñoz Hernández",
    "Angielina Nelith Soto Capcha",
    "Cristian Gutierrez Navarro",
    "Juan Diego Pacahas Apumayta",
]

ARCHIVOS = [
    ("modelos/lexer.py", "Analizador léxico con PLY lex: texto → tokens"),
    ("modelos/parser.py", "Gramática con PLY yacc: tokens → AST; errores sintácticos"),
    ("modelos/arbol.py", "Los nodos del árbol sintáctico abstracto (AST)"),
    ("modelos/interprete.py", "Recorre el AST: variables, salida y límites"),
    ("modelos/errores.py", "Un diagnóstico común: categoría, mensaje y posición"),
    ("modelos/simbolos.py", "Tabla de símbolos del análisis léxico"),
    ("controladores/compilacion.py", "Une las fases y se detiene en la primera que falla"),
    ("controladores/api.py", "Rutas HTTP: POST /api/ejecutar"),
    ("vistas/respuesta.py", "Convierte el resultado en JSON"),
]

LEXICO = "ANÁLISIS LÉXICO · lexer.py"
SINTACTICO = "ANÁLISIS SINTÁCTICO · parser.py"
INTERPRETE = "INTÉRPRETE · interprete.py"
ERRORES = "ERRORES"
CONTROL = "CONTROLADOR · compilacion.py"

DIAPOSITIVAS = [
    {"tipo": "portada"},
    {"tipo": "equipo"},
    {
        "tipo": "lista",
        "titulo": "LO QUE PIDE EL PROYECTO",
        "fase": "naranja",
        "etiqueta": "PROYECTOINTEGRADOR.DOCX",
        "columnas": [
            [
                "Python con PLY Lex y PLY Yacc.",
                "Tokens: reservadas, nombres, números, cadenas y operadores.",
                "Programa entre INICIO y FIN.",
                "Asignaciones y aritmética con precedencia.",
            ],
            [
                "Comparaciones == != > < >= <=.",
                "SI / SINO y MIENTRAS ejecutados de verdad.",
                "imprimir para mostrar resultados.",
                "Errores léxicos y sintácticos con posición.",
            ],
        ],
        "nota": (
            "Estos son los componentes que exige el Word. En las siguientes diapositivas mostramos dónde está "
            "cada uno en el código del backend. Todo el código que aparece son capturas del repositorio, con el "
            "archivo, las líneas y el commit en la cabecera de cada tarjeta."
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
            ("", "Explorador de archivos .hua."),
            ("", "Editor Monaco con colores del lenguaje."),
            ("", "Terminal: huarango fragmento.hua → APROBADO."),
            ("", "Pestañas Tokens, Símbolos, Variables y Traza LALR."),
            ("", "Panel derecho: árbol, flujo y derivación."),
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
            "y construye el AST; interprete.py recorre ese árbol y produce la salida. compilacion.py las ejecuta en "
            "orden y se detiene en la primera fase que falle. errores.py define el formato común de los errores. "
            "No generamos código máquina: interpretamos el AST."
        ),
    },
    {
        "tipo": "archivos",
        "nota": (
            "Un archivo por responsabilidad. Los modelos son el compilador; los controladores lo ponen en marcha; "
            "las vistas dan forma a la respuesta. El número de líneas es el del commit presentado."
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
            ("L53", "Se crea el intérprete con sus límites."),
            ("L55", "ejecutar recorre el AST."),
            ("L57", "Un error de ejecución se vuelve diagnóstico."),
            ("L62–64", "Se devuelven salida y variables finales."),
        ],
        "nota": (
            "Solo llega aquí un programa sin errores léxicos ni sintácticos. El intérprete se crea con límites de "
            "pasos y tiempo. Si la ejecución lanza ErrorCompilador, por ejemplo una variable sin valor o una "
            "división entre cero, se convierte en diagnóstico. Al final se devuelven la salida y las variables."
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
        "texto": "Entrada: la lista de tokens.\nSalida: el árbol sintáctico abstracto (AST).",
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
            "La tabla precedence resuelve la ambigüedad de las expresiones. Las filas de abajo tienen más "
            "prioridad: la multiplicación se agrupa antes que la suma. left indica que 10 - 4 - 3 se agrupa "
            "como (10 - 4) - 3. start dice que el símbolo inicial es programa."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "UN PROGRAMA ES INICIO … FIN",
        "fase": "celeste",
        "etiqueta": SINTACTICO,
        "capturas": ["parser-programa"],
        "puntos": [
            ("L47", "La regla está en el docstring de la función."),
            ("L48", "La acción construye el nodo Programa."),
            ("L52–54", "sentencias acumula una lista."),
            ("L58", "vacio permite un bloque sin instrucciones."),
        ],
        "nota": (
            "En PLY cada regla se escribe en el docstring de una función p_. Cuando el parser reduce esa regla, "
            "ejecuta la función: p[1], p[2]... son los símbolos de la derecha y p[0] es el resultado. programa "
            "devuelve el nodo raíz del AST. sentencias es recursiva por la izquierda y va armando la lista."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "SENTENCIAS, ASIGNACIÓN E IMPRIMIR",
        "fase": "celeste",
        "etiqueta": SINTACTICO,
        "capturas": ["parser-sentencias"],
        "puntos": [
            ("L63–67", "Cinco clases de sentencia."),
            ("L73", "nombre = expresión ;"),
            ("L74", "Crea Asignacion con nombre y expresión."),
            ("L78", "imprimir(expresión); crea Imprimir."),
        ],
        "nota": (
            "Una sentencia puede ser asignación, imprimir, registrar, SI o MIENTRAS. La asignación necesita un "
            "nombre, el signo igual, una expresión y punto y coma. Su acción crea el nodo Asignacion con la "
            "posición del nombre para ubicar errores."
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
            ("L100–101", "SI con o sin SINO."),
            ("L102", "Sin SINO, ese bloque queda vacío (None)."),
            ("L107–108", "MIENTRAS guarda condición y bloque."),
            ("L131", "Bloque: sentencias entre llaves."),
        ],
        "nota": (
            "Aquí el parser no ejecuta nada: solo guarda en el AST la condición y los bloques. Eso permite que el "
            "intérprete elija una rama en el SI y repita el bloque del MIENTRAS."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "CONDICIONES",
        "fase": "celeste",
        "etiqueta": SINTACTICO,
        "capturas": ["parser-condicion"],
        "puntos": [
            ("L137–142", "Seis comparadores entre dos expresiones."),
            ("L143", "Comparacion: operador, izquierda y derecha."),
            ("", "promedio >= 11 queda como un nodo."),
        ],
        "nota": (
            "Las condiciones de SI y MIENTRAS comparan dos expresiones. El nodo guarda el operador y ambos lados; "
            "la posición es la del operador. La comparación se resolverá recién en el intérprete."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "EXPRESIONES ARITMÉTICAS",
        "fase": "celeste",
        "etiqueta": SINTACTICO,
        "capturas": ["parser-expresiones"],
        "puntos": [
            ("L148–154", "Una regla para todas las operaciones."),
            ("L155", "Cada operación es OperacionBinaria."),
            ("L159", "%prec NEGATIVO: prioridad del signo."),
        ],
        "nota": (
            "Escribimos una regla binaria y dejamos que la tabla de precedencia decida cómo agrupar. Así la "
            "gramática queda corta y la prioridad está en un solo lugar. El signo menos usa %prec para no "
            "confundirse con la resta."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "PARÉNTESIS, NÚMEROS Y VARIABLES",
        "fase": "celeste",
        "etiqueta": SINTACTICO,
        "capturas": ["parser-hojas"],
        "puntos": [
            ("L169–170", "El paréntesis no crea nodo: agrupa."),
            ("L176", "ENTERO o DECIMAL → Numero."),
            ("L181", "CADENA → Texto."),
            ("L186", "IDENTIFICADOR → Variable."),
        ],
        "nota": (
            "Los paréntesis solo sirven para la estructura: la regla devuelve la expresión interior. Las hojas "
            "del árbol son números, textos y variables."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "EL AST: NODOS CON POSICIÓN",
        "fase": "celeste",
        "etiqueta": "AST · arbol.py",
        "capturas": ["arbol-sentencias", "arbol-control"],
        "disposicion": "horizontal",
        "puntos": [
            ("L5–7", "Todo nodo guarda línea y columna."),
            ("L11–18", "Programa y Asignacion."),
            ("L32–41", "Si y Mientras guardan bloques."),
            ("L45–48", "Operación: operador y dos hijos."),
        ],
        "nota": (
            "Los nodos son dataclasses de Python. Todos heredan línea y columna para que los errores de ejecución "
            "señalen la posición. Si guarda condición, bloque SI y bloque SINO; Mientras guarda condición y bloque."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "SALIDA REAL: EL AST",
        "fase": "celeste",
        "etiqueta": "SALIDA REAL",
        "capturas": ["salida-ast"],
        "puntos": [
            ("", "La suma queda debajo del producto."),
            ("", "El paréntesis ya está en la forma del árbol."),
            ("", "SI guarda la comparación y su bloque."),
        ],
        "nota": (
            "Este árbol lo devuelve el backend. En (2 + 3) * 4 la suma es hija del producto, por eso se calcula "
            "primero. No hay nodo de paréntesis. El SI guarda la comparación x >= 11 y su bloque; la salida es 20."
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
            ("", "139 pasos y ACEPTAR al final."),
        ],
        "nota": (
            "La traza muestra el trabajo del parser LALR sobre el programa oficial. Desplaza tokens a la pila y "
            "reduce cuando reconoce el lado derecho de una regla. Termina reduciendo programa → INICIO sentencias "
            "FIN y aceptando."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "SIN AST SI HAY ERRORES",
        "fase": "celeste",
        "etiqueta": SINTACTICO,
        "capturas": ["parser-analizar"],
        "puntos": [
            ("L485", "Un candado: PLY guarda estado en el parser."),
            ("L490", "parse recibe los tokens del lexer."),
            ("L491–492", "Con demasiados errores se detiene."),
            ("L496", "Con cualquier error, no hay programa."),
        ],
        "nota": (
            "analizar es la entrada al parser. Usa un candado porque el objeto de PLY guarda sus pilas. Si hubo "
            "algún error sintáctico devuelve programa None: aunque el parser se recupere para informar más errores, "
            "ese programa nunca llega al intérprete."
        ),
    },
    {
        "tipo": "divisor",
        "numero": "3",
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
        "titulo": "EJECUTAR SENTENCIAS",
        "fase": "naranja",
        "etiqueta": INTERPRETE,
        "capturas": ["interprete-sentencias"],
        "puntos": [
            ("L66", "Cada sentencia cuenta un paso."),
            ("L67", "Llama a ejecutar_ + nombre del nodo."),
            ("L70", "La asignación guarda el valor."),
            ("L73–76", "imprimir agrega el texto a la salida."),
        ],
        "nota": (
            "bloque recorre una lista de sentencias. Para cada nodo busca el método con su nombre: un nodo "
            "Asignacion va a ejecutar_asignacion. Las variables viven en el diccionario resultado.variables."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "SI / SINO Y MIENTRAS DE VERDAD",
        "fase": "naranja",
        "etiqueta": INTERPRETE,
        "capturas": ["interprete-control"],
        "puntos": [
            ("L95–96", "Verdadero: solo el bloque SI."),
            ("L97–98", "Falso y con SINO: solo ese bloque."),
            ("L101", "La condición se reevalúa cada vuelta."),
            ("L102", "Cada vuelta suma un paso."),
        ],
        "nota": (
            "Aquí se cumple el requisito de ejecutar el control de flujo, no solo reconocerlo. SI evalúa la "
            "condición y recorre una sola rama. MIENTRAS vuelve a evaluar la condición antes de cada vuelta; "
            "por eso continuar = 0 termina el ciclo."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "EVALUAR EXPRESIONES",
        "fase": "naranja",
        "etiqueta": INTERPRETE,
        "capturas": ["interprete-evaluar"],
        "puntos": [
            ("L107–108", "Número o texto: su valor."),
            ("L109–112", "Variable: se lee; sin valor es error."),
            ("L120–121", "Comparación: verdadero o falso."),
            ("L122", "Lo demás: una operación."),
        ],
        "nota": (
            "evaluar es recursiva: cada nodo de expresión se resuelve evaluando sus hijos. Las variables se buscan "
            "en el entorno; usar una antes de asignarla es un error semántico con su posición."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "OPERACIONES ARITMÉTICAS",
        "fase": "naranja",
        "etiqueta": INTERPRETE,
        "capturas": ["interprete-operar"],
        "puntos": [
            ("L131–132", "Primero se evalúan ambos lados."),
            ("L134–135", "No se opera con texto."),
            ("L136–141", "+ − * con control de tamaño."),
            ("L143–144", "Dividir entre cero es un error."),
        ],
        "nota": (
            "El intérprete hace la operación con Python, pero sobre valores ya evaluados del AST: no usa eval "
            "sobre el texto del alumno. Los errores de tipo y la división entre cero se informan con posición."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "COMPARAR: promedio >= 11",
        "fase": "naranja",
        "etiqueta": INTERPRETE,
        "capturas": ["interprete-comparar"],
        "puntos": [
            ("L177–178", "No se compara número con texto."),
            ("L179–180", "Los textos solo con == y !=."),
            ("L181–188", "El operador elige la comparación."),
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
        "numero": "4",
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
            ("L286–287", "Falta INICIO."),
            ("L288–289", "Paréntesis sin cerrar."),
            ("L290–291", "Falta ';' al final."),
            ("L292–297", "Llave sin cerrar, falta FIN o sobra código."),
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
            ("L336–342", "Inserta el token que falta y relee."),
            ("L344", "Si no hay arreglo: modo pánico."),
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
            ("", "El aviso es de la librería de pruebas HTTP."),
        ],
        "nota": "Salida real de pytest sobre el backend en el commit presentado.",
    },
    {
        "tipo": "codigo",
        "titulo": "SALIDA REAL: LA RESPUESTA HTTP",
        "fase": "verde",
        "etiqueta": "VERIFICACIÓN · FastAPI",
        "capturas": ["salida-http"],
        "puntos": [
            ("", "Una sola respuesta JSON con todas las fases."),
            ("", "exito, etapa y diagnosticos dicen cómo terminó."),
            ("", "salida y variables vienen del intérprete."),
        ],
        "nota": (
            "Petición real a la aplicación FastAPI del backend con el programa contador. La respuesta trae los "
            "tokens, el AST, la salida, las variables y los diagnósticos; los campos largos se resumen en la "
            "captura."
        ),
    },
    {
        "tipo": "divisor",
        "numero": "5",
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
            ("L79", "ejecutar recibe el texto del editor."),
            ("L80–85", "POST a /api/ejecutar con {codigo, traza}."),
            ("L86–88", "Si el servidor falla, avisa con su código HTTP."),
            ("L89", "Devuelve el JSON del compilador."),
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
        "tipo": "codigo",
        "titulo": "TOKENS Y VARIABLES EN EL PANEL",
        "fase": "verde",
        "etiqueta": "LA INTERFAZ · pestañas del panel",
        "capturas": ["ui-tokens", "ui-variables"],
        "disposicion": "vertical",
        "puntos": [
            ("", "Tokens: la lista del lexer con línea:columna."),
            ("", "Variables: el entorno final del intérprete."),
            ("", "promedio 15.5 decimal; continuar 0."),
            ("", "Son los campos tokens y variables del JSON."),
        ],
        "nota": (
            "Las pestañas solo dibujan campos de la respuesta. Tokens viene del análisis léxico; Variables, del "
            "diccionario del intérprete al terminar. Por eso coinciden con las salidas reales del backend."
        ),
    },
    {
        "tipo": "codigo",
        "titulo": "EL AST Y EL FLUJO, DIBUJADOS",
        "fase": "verde",
        "etiqueta": "LA INTERFAZ · panel Compilador",
        "capturas": ["ui-ast", "ui-flujo"],
        "puntos": [
            ("", "Árbol: x = (2 + 3) * 4, la suma bajo el producto."),
            ("", "Flujo: MIENTRAS con un SI/SINO dentro."),
            ("", "Ambos se dibujan desde el campo arbol."),
        ],
        "nota": (
            "El panel Árbol dibuja el mismo AST que construye parser.py: la suma queda debajo del producto, por "
            "eso se calcula primero. El panel Flujo convierte el AST en un diagrama: el rombo del MIENTRAS vuelve "
            "a evaluarse en cada vuelta."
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
        "titulo": "LOS ERRORES, EN LA PESTAÑA PROBLEMAS",
        "fase": "fucsia",
        "etiqueta": "LA INTERFAZ · pestaña Problemas",
        "capturas": ["ui-error-lexico", "ui-error-sintactico", "ui-bucle-limite"],
        "disposicion": "vertical",
        "pie": "Léxico: '@' en Ln 2, Col 8 · Sintáctico: falta ';' en Ln 2 · Límite: el bucle infinito se detiene.",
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
            ("L267–276", "Cada diagnóstico se vuelve una marca."),
            ("L272–273", "Línea y columna vienen del backend."),
            ("L277", "setModelMarkers subraya en el editor."),
        ],
        "nota": (
            "El subrayado rojo no lo decide el editor. Este efecto toma los diagnósticos de la respuesta y los "
            "convierte en marcas de Monaco con la línea y columna del backend. A la derecha, la marca real en la "
            "línea 2, donde falta el punto y coma. Monaco no analiza: pinta el error que encontró PLY."
        ),
    },
    {"tipo": "metricas"},
    {"tipo": "cierre"},
]

# Las diez primeras son literales de la sección 12 del Word; las dos últimas son complementarias.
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
            "Cada función p_ declara una producción en su docstring (L47). PLY construye la tabla LALR, reduce los "
            "tokens según esas reglas y ejecuta la acción de cada regla, que crea un nodo del AST (L48). La "
            "precedencia decide cómo agrupar las operaciones."
        ),
        "parser-programa",
        "celeste",
    ),
    (
        "¿Cómo se representa una asignación en la gramática?",
        (
            "asignacion : IDENTIFICADOR ASIGNACION expresion PUNTO_COMA (L73). La acción crea Asignacion con el "
            "nombre, la expresión y la posición (L74). Al ejecutar, el intérprete evalúa la expresión y guarda el "
            "valor con ese nombre."
        ),
        "parser-sentencias",
        "celeste",
    ),
    (
        "¿Cómo se evalúa la condición promedio >= 11?",
        (
            "El parser crea Comparacion('>=', promedio, 11). El intérprete evalúa ambos lados, revisa los tipos y "
            "aplica >= (L186). Con 15.5 da verdadero y se recorre solo el bloque SI; con 8.5, solo el SINO."
        ),
        "interprete-comparar",
        "naranja",
    ),
    (
        "¿Dónde se almacenan los valores de nota1, nota2, parcial y final?",
        (
            "En el diccionario resultado.variables del intérprete (L70): cada asignación guarda nombre → valor y la "
            "respuesta lo devuelve con su tipo. La tabla de símbolos es otra: dice dónde aparece cada nombre, no "
            "su valor."
        ),
        "interprete-sentencias",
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
            "falta ';' (L290) o falta cerrar '}' (L292). El error se informa con posición; aunque el parser se "
            "recupere para buscar más errores, el AST no se ejecuta."
        ),
        "parser-pista",
        "fucsia",
    ),
    (
        "¿Por qué construir un AST en vez de ejecutar durante el parser?",
        (
            "Así se valida todo el programa antes de ejecutar: con cualquier error, programa queda en None (L496). "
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
]
