import re

import ply.lex as lex

from huarango.modelos.errores import LEXICO, Diagnostico, calcular_columna

# 1. PALABRAS RESERVADAS
reserved = {
    'INICIO': 'INICIO',
    'FIN': 'FIN',
    'MIENTRAS': 'MIENTRAS',
    'SI': 'SI',
    'SINO': 'SINO',
    'imprimir': 'IMPRIMIR',
    'registrar': 'REGISTRAR',
    'raiz': 'RAIZ',
}

reservadas_sin_mayusculas = {palabra.lower(): palabra for palabra in reserved}

# 2. TOKENS
tokens = (
    'IDENTIFICADOR', 'ENTERO', 'DECIMAL', 'CADENA',
    'SUMA', 'RESTA', 'MULTIPLICACION', 'DIVISION', 'DIVISION_ENTERA', 'MODULO', 'POTENCIA',
    'ASIGNACION',
    'MAYOR', 'MENOR', 'MAYOR_IGUAL', 'MENOR_IGUAL', 'IGUAL', 'DIFERENTE',
    'PARENTESIS_IZQ', 'PARENTESIS_DER', 'LLAVE_IZQ', 'LLAVE_DER', 'PUNTO_COMA', 'COMA',
) + tuple(reserved.values())

# 3. OPERADORES DE UN CARÁCTER
t_SUMA = r'\+'
t_RESTA = r'-'
t_MULTIPLICACION = r'\*'
t_DIVISION = r'/'
t_MODULO = r'%'
t_POTENCIA = r'\^'
t_ASIGNACION = r'='
t_MAYOR = r'>'
t_MENOR = r'<'
t_PARENTESIS_IZQ = r'\('
t_PARENTESIS_DER = r'\)'
t_LLAVE_IZQ = r'\{'
t_LLAVE_DER = r'\}'
t_PUNTO_COMA = r';'
t_COMA = r','


# 4. OPERADORES DE DOS CARACTERES
def t_MAYOR_IGUAL(t):
    r'>='
    return t


def t_MENOR_IGUAL(t):
    r'<='
    return t


def t_IGUAL(t):
    r'=='
    return t


def t_DIFERENTE(t):
    r'!='
    return t


OPERANDOS = {'IDENTIFICADOR', 'ENTERO', 'DECIMAL', 'CADENA', 'PARENTESIS_DER'}


def t_DIVISION_ENTERA(t):
    r'//'
    # Solo hay división si '//' sigue a un valor en la misma línea; en cualquier otro lugar es un comentario.
    texto = t.lexer.lexdata
    inicio_linea = texto.rfind('\n', 0, t.lexpos) + 1
    if t.lexer.ultimo in OPERANDOS and texto[inicio_linea:t.lexpos].strip():
        return t
    fin_linea = texto.find('\n', t.lexpos)
    t.lexer.lexpos = len(texto) if fin_linea == -1 else fin_linea
    return None


# 5. COMENTARIOS (se descartan; el de línea con '//' se reconoce en t_DIVISION_ENTERA)
def t_ignore_COMENTARIO_BLOQUE(t):
    r'/\*[\s\S]*?\*/'
    t.lexer.lineno += t.value.count('\n')


def t_ignore_COMENTARIO_SIN_CERRAR(t):
    r'/\*[\s\S]*'
    registrar_error(t, "Comentario sin cerrar: falta '*/' para terminar el comentario", 2)
    t.lexer.lineno += t.value.count('\n')


def t_ignore_COMENTARIO_LINEA(t):
    r'\#[^\n]*'


# 6. NÚMEROS MAL FORMADOS (van antes que los válidos para reconocer el lexema completo)
def t_ignore_NUMERO_MAL_FORMADO(t):
    r'[0-9]+(?:\.[0-9]+)?[a-zA-Z_][a-zA-Z_0-9]*'
    registrar_error(t, f"Número mal formado '{t.value}': los nombres no empiezan con un dígito "
                       "y los números no llevan letras", len(t.value))


def t_ignore_DECIMAL_INCOMPLETO(t):
    r'[0-9]+\.(?![0-9])|\.[0-9]+'
    if t.value.startswith('.'):
        sugerencia = f"0{t.value}"
        mensaje = f"Decimal incompleto '{t.value}': falta la parte entera, escribe {sugerencia}"
    else:
        sugerencia = f"{t.value}0"
        mensaje = f"Decimal incompleto '{t.value}': falta un dígito después del punto, escribe {sugerencia}"
    registrar_error(t, mensaje, len(t.value))


# 7. NÚMERO DECIMAL
def t_DECIMAL(t):
    r'[0-9]+\.[0-9]+'
    t.value = float(t.value)
    return t


# 8. NÚMERO ENTERO
def t_ENTERO(t):
    r'[0-9]+'
    t.value = int(t.value)
    return t


# 9. CADENAS (admiten las secuencias de escape \" \\ \n y \t)
ESCAPES = {'"': '"', '\\': '\\', 'n': '\n', 't': '\t'}
SECUENCIA_ESCAPE = re.compile(r'\\(.)')


def t_CADENA(t):
    r'"(?:[^"\\\n]|\\.)*"'
    contenido = t.value[1:-1]
    for escape in SECUENCIA_ESCAPE.finditer(contenido):
        if escape.group(1) not in ESCAPES:
            # +1 por la comilla de apertura; el token se conserva para no provocar errores en cascada.
            inicio = t.lexpos + 1 + escape.start()
            t.lexer.errores.append(Diagnostico(
                categoria=LEXICO,
                mensaje=f"Secuencia de escape '\\{escape.group(1)}' no válida: usa \\\" \\\\ \\n o \\t",
                linea=t.lexer.lineno,
                columna=calcular_columna(t.lexer.lexdata, inicio),
                longitud=2,
            ))
    t.value = SECUENCIA_ESCAPE.sub(lambda m: ESCAPES.get(m.group(1), m.group(0)), contenido)
    return t


# 10. IDENTIFICADORES Y PALABRAS RESERVADAS
def t_IDENTIFICADOR(t):
    r'[a-zA-Z_][a-zA-Z_0-9]*'
    if t.value in reserved:
        t.type = reserved[t.value]
        return t
    # Una palabra reservada con otras mayúsculas casi siempre es un error del alumno.
    correcta = reservadas_sin_mayusculas.get(t.value.lower())
    if correcta:
        registrar_error(t, f"'{t.value}' debe escribirse exactamente '{correcta}'", len(t.value))
        return None
    return t


# 11. IGNORAR ESPACIOS Y TABULACIONES
t_ignore = ' \t\r'


# 12. MANEJAR SALTOS DE LÍNEA
def t_newline(t):
    r'\n+'
    t.lexer.lineno += len(t.value)


# 13. MANEJO DE ERRORES
def t_error(t):
    caracter = t.value[0]
    if caracter == '"':
        fin_linea = t.value.find('\n')
        longitud = len(t.value) if fin_linea == -1 else fin_linea
        registrar_error(t, "Cadena sin cerrar: falta la comilla \" final en esta línea", longitud)
        t.lexer.skip(longitud)
        return
    if caracter in 'áéíóúÁÉÍÓÚñÑüÜ':
        mensaje = f"Carácter '{caracter}' no permitido: los nombres no llevan tildes ni ñ"
    elif caracter == '!':
        mensaje = "Carácter '!' inválido: para 'diferente de' se escribe '!='"
    else:
        mensaje = f"Carácter ilegal '{caracter}'"
    registrar_error(t, mensaje, 1)
    t.lexer.skip(1)


def registrar_error(t, mensaje, longitud):
    t.lexer.errores.append(Diagnostico(
        categoria=LEXICO,
        mensaje=mensaje,
        linea=t.lexer.lineno,
        columna=calcular_columna(t.lexer.lexdata, t.lexpos),
        longitud=longitud,
    ))


# 14. CONSTRUIR EL ANALIZADOR LÉXICO
lexer = lex.lex()


def nuevo_lexer():
    copia = lexer.clone()
    copia.lineno = 1
    copia.errores = []
    copia.ultimo = None
    leer = copia.token

    def token():
        tok = leer()
        if tok is not None:
            copia.ultimo = tok.type
        return tok

    copia.token = token
    return copia
