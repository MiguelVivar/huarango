import threading

import ply.yacc as yacc

from compilador import arbol
from compilador.errores import SINTACTICO, Diagnostico, ErrorCompilador, calcular_columna
from compilador.lexer import nuevo_lexer, tokens  # noqa: F401  (PLY lee la lista de tokens de este módulo)

# 1. PRECEDENCIA DE OPERADORES (de menor a mayor prioridad)
precedence = (
    ('left', 'SUMA', 'RESTA'),
    ('left', 'MULTIPLICACION', 'DIVISION'),
    ('right', 'NEGATIVO'),
    ('right', 'POTENCIA'),
)

start = 'programa'

simbolos = {
    'INICIO': 'INICIO', 'FIN': 'FIN', 'MIENTRAS': 'MIENTRAS', 'SI': 'SI', 'SINO': 'SINO',
    'IMPRIMIR': 'imprimir', 'REGISTRAR': 'registrar', 'RAIZ': 'raiz',
    'IDENTIFICADOR': 'un nombre de variable', 'ENTERO': 'un número', 'DECIMAL': 'un número decimal',
    'CADENA': 'un texto entre comillas',
    'SUMA': '+', 'RESTA': '-', 'MULTIPLICACION': '*', 'DIVISION': '/', 'POTENCIA': '^',
    'ASIGNACION': '=', 'MAYOR': '>', 'MENOR': '<', 'MAYOR_IGUAL': '>=', 'MENOR_IGUAL': '<=',
    'IGUAL': '==', 'DIFERENTE': '!=', 'PARENTESIS_IZQ': '(', 'PARENTESIS_DER': ')',
    'LLAVE_IZQ': '{', 'LLAVE_DER': '}', 'PUNTO_COMA': ';', 'COMA': ',',
    '$end': 'el final del programa',
}


def posicion(p, indice):
    return p.lineno(indice), calcular_columna(p.lexer.lexdata, p.lexpos(indice))


# 2. PROGRAMA
def p_programa(p):
    '''programa : INICIO sentencias FIN'''
    p[0] = arbol.Programa(*posicion(p, 1), p[2])


def p_sentencias(p):
    '''sentencias : sentencias sentencia
                  | vacio'''
    p[0] = p[1] + [p[2]] if len(p) == 3 else []


def p_vacio(p):
    '''vacio :'''
    p[0] = []


def p_sentencia(p):
    '''sentencia : asignacion
                 | imprimir
                 | registrar
                 | si
                 | mientras'''
    p[0] = p[1]


# 3. SENTENCIAS
def p_asignacion(p):
    '''asignacion : IDENTIFICADOR ASIGNACION expresion PUNTO_COMA'''
    p[0] = arbol.Asignacion(*posicion(p, 1), p[1], p[3])


def p_imprimir(p):
    '''imprimir : IMPRIMIR PARENTESIS_IZQ expresion PARENTESIS_DER PUNTO_COMA'''
    p[0] = arbol.Imprimir(*posicion(p, 1), p[3])


def p_registrar(p):
    '''registrar : REGISTRAR PARENTESIS_IZQ argumentos PARENTESIS_DER PUNTO_COMA'''
    p[0] = arbol.Registrar(*posicion(p, 1), p[3])


def p_argumentos(p):
    '''argumentos : argumentos COMA expresion
                  | expresion
                  | vacio'''
    if len(p) == 4:
        p[0] = p[1] + [p[3]]
    elif isinstance(p[1], list):
        p[0] = p[1]
    else:
        p[0] = [p[1]]


def p_si(p):
    '''si : SI PARENTESIS_IZQ condicion PARENTESIS_DER bloque
          | SI PARENTESIS_IZQ condicion PARENTESIS_DER bloque SINO bloque'''
    bloque_sino = p[7] if len(p) == 8 else None
    p[0] = arbol.Si(*posicion(p, 1), p[3], p[5], bloque_sino)


def p_mientras(p):
    '''mientras : MIENTRAS PARENTESIS_IZQ condicion PARENTESIS_DER bloque'''
    p[0] = arbol.Mientras(*posicion(p, 1), p[3], p[5])


def p_bloque(p):
    '''bloque : LLAVE_IZQ sentencias LLAVE_DER'''
    p[0] = p[2]


# 4. CONDICIONES
def p_condicion(p):
    '''condicion : expresion IGUAL expresion
                 | expresion DIFERENTE expresion
                 | expresion MAYOR expresion
                 | expresion MENOR expresion
                 | expresion MAYOR_IGUAL expresion
                 | expresion MENOR_IGUAL expresion'''
    p[0] = arbol.Comparacion(*posicion(p, 2), p[2], p[1], p[3])


# 5. EXPRESIONES
def p_expresion_binaria(p):
    '''expresion : expresion SUMA expresion
                 | expresion RESTA expresion
                 | expresion MULTIPLICACION expresion
                 | expresion DIVISION expresion
                 | expresion POTENCIA expresion'''
    p[0] = arbol.OperacionBinaria(*posicion(p, 2), p[2], p[1], p[3])


def p_expresion_negativa(p):
    '''expresion : RESTA expresion %prec NEGATIVO'''
    p[0] = arbol.Negativo(*posicion(p, 1), p[2])


def p_expresion_raiz(p):
    '''expresion : RAIZ PARENTESIS_IZQ expresion PARENTESIS_DER'''
    p[0] = arbol.Raiz(*posicion(p, 1), p[3])


def p_expresion_agrupada(p):
    '''expresion : PARENTESIS_IZQ expresion PARENTESIS_DER'''
    p[0] = p[2]


def p_expresion_numero(p):
    '''expresion : ENTERO
                 | DECIMAL'''
    p[0] = arbol.Numero(*posicion(p, 1), p[1])


def p_expresion_cadena(p):
    '''expresion : CADENA'''
    p[0] = arbol.Texto(*posicion(p, 1), p[1])


def p_expresion_variable(p):
    '''expresion : IDENTIFICADOR'''
    p[0] = arbol.Variable(*posicion(p, 1), p[1])


# 6. MANEJO DE ERRORES
def pista(hasta, esperados):
    lexer = nuevo_lexer()
    lexer.input(texto_actual[:hasta])
    abiertos = []
    anterior = None
    for tok in iter(lexer.token, None):
        anterior = tok
        if tok.type in ('PARENTESIS_IZQ', 'LLAVE_IZQ'):
            abiertos.append(tok.type)
        elif tok.type in ('PARENTESIS_DER', 'LLAVE_DER') and abiertos:
            abiertos.pop()
    # Si falta un cierre, se señala justo después del último token escrito, donde el alumno debe corregir.
    despues = None
    if anterior is not None:
        fin = anterior.lexpos + len(texto_actual[anterior.lexpos:hasta].rstrip())
        despues = (texto_actual.count('\n', 0, fin) + 1, calcular_columna(texto_actual, fin))
    if abiertos and abiertos[-1] == 'PARENTESIS_IZQ' and ')' in esperados:
        return " Falta cerrar el paréntesis con ')'.", despues
    if ';' in esperados:
        return " Falta ';' al final de la instrucción.", despues
    if abiertos and abiertos[-1] == 'LLAVE_IZQ' and '}' in esperados:
        return " Falta cerrar el bloque con '}'.", None
    if not abiertos and 'FIN' in esperados:
        return " Falta FIN al final del programa.", None
    return (f" Se esperaba: {', '.join(esperados)}." if esperados else ""), None


def p_error(p):
    esperados = sorted(
        simbolos.get(tipo, tipo)
        for tipo in parser.action[parser.statestack[-1]]
        if tipo != 'error'
    )
    if p is None:
        texto = texto_actual.rstrip()
        sugerencia, despues = pista(len(texto_actual), esperados)
        linea, columna = despues or (texto.count('\n') + 1, len(texto) - texto.rfind('\n'))
        raise ErrorCompilador(Diagnostico(SINTACTICO, f"El programa terminó antes de tiempo.{sugerencia}", linea, columna))
    encontrado = f"'{simbolos[p.type]}'" if p.type in simbolos else p.type
    if p.type in ('ENTERO', 'DECIMAL', 'CADENA', 'IDENTIFICADOR'):
        encontrado = f"{simbolos[p.type]} ({p.value!r})" if p.type == 'CADENA' else f"{simbolos[p.type]} ({p.value})"
    sugerencia, despues = pista(p.lexpos, esperados)
    if despues:
        linea, columna, longitud = *despues, 1
    else:
        linea, columna = p.lineno, calcular_columna(p.lexer.lexdata, p.lexpos)
        longitud = max(1, len(str(p.value)) + (2 if p.type == 'CADENA' else 0))
    raise ErrorCompilador(Diagnostico(SINTACTICO, f"No se esperaba {encontrado}.{sugerencia}", linea, columna, longitud))


# 7. CONSTRUIR EL ANALIZADOR SINTÁCTICO
parser = yacc.yacc(debug=False, write_tables=False)
candado = threading.Lock()
texto_actual = ''


def analizar(texto, lexer):
    global texto_actual
    with candado:
        texto_actual = texto
        return parser.parse(texto, lexer=lexer, tracking=True)
