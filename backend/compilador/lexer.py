import ply.lex as lex

from compilador.errores import LEXICO, Diagnostico, calcular_columna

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
    'SUMA', 'RESTA', 'MULTIPLICACION', 'DIVISION', 'POTENCIA',
    'ASIGNACION',
    'MAYOR', 'MENOR', 'MAYOR_IGUAL', 'MENOR_IGUAL', 'IGUAL', 'DIFERENTE',
    'PARENTESIS_IZQ', 'PARENTESIS_DER', 'LLAVE_IZQ', 'LLAVE_DER', 'PUNTO_COMA', 'COMA',
) + tuple(reserved.values())

# 3. OPERADORES DE UN CARÁCTER
t_SUMA = r'\+'
t_RESTA = r'-'
t_MULTIPLICACION = r'\*'
t_DIVISION = r'/'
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


# 5. NÚMERO DECIMAL
def t_DECIMAL(t):
    r'[0-9]+\.[0-9]+'
    t.value = float(t.value)
    return t


# 6. NÚMERO ENTERO
def t_ENTERO(t):
    r'[0-9]+'
    t.value = int(t.value)
    return t


# 7. CADENAS
def t_CADENA(t):
    r'"[^"\n]*"'
    t.value = t.value[1:-1]
    return t


# 8. IDENTIFICADORES Y PALABRAS RESERVADAS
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


# 9. IGNORAR ESPACIOS Y TABULACIONES
t_ignore = ' \t\r'


# 10. MANEJAR SALTOS DE LÍNEA
def t_newline(t):
    r'\n+'
    t.lexer.lineno += len(t.value)


# 11. MANEJO DE ERRORES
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


# 12. CONSTRUIR EL ANALIZADOR LÉXICO
lexer = lex.lex()


def nuevo_lexer():
    copia = lexer.clone()
    copia.lineno = 1
    copia.errores = []
    return copia
