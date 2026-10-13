import re
import threading
from dataclasses import dataclass, field

import ply.yacc as yacc
from ply.lex import LexToken

from huarango.modelos import arbol
from huarango.modelos.errores import SINTACTICO, Diagnostico, calcular_columna
from huarango.modelos.lexer import nuevo_lexer, tokens  # noqa: F401  (PLY lee la lista de tokens de este módulo)

MAX_ERRORES = 10
MAX_INSERCIONES = 20
MAX_TOKENS_TRAZA = 500
MAX_PASOS_TRAZA = 4000

# 1. PRECEDENCIA DE OPERADORES (de menor a mayor prioridad)
precedence = (
    ('left', 'SUMA', 'RESTA'),
    ('left', 'MULTIPLICACION', 'DIVISION', 'DIVISION_ENTERA', 'MODULO'),
    ('right', 'NEGATIVO'),
    ('right', 'POTENCIA'),
)

start = 'programa'

simbolos = {
    'INICIO': 'INICIO', 'FIN': 'FIN', 'MIENTRAS': 'MIENTRAS', 'SI': 'SI', 'SINO': 'SINO',
    'IMPRIMIR': 'imprimir', 'REGISTRAR': 'registrar', 'RAIZ': 'raiz',
    'IDENTIFICADOR': 'un nombre de variable', 'ENTERO': 'un número', 'DECIMAL': 'un número decimal',
    'CADENA': 'un texto entre comillas',
    'SUMA': '+', 'RESTA': '-', 'MULTIPLICACION': '*', 'DIVISION': '/', 'DIVISION_ENTERA': '//',
    'MODULO': '%', 'POTENCIA': '^',
    'ASIGNACION': '=', 'MAYOR': '>', 'MENOR': '<', 'MAYOR_IGUAL': '>=', 'MENOR_IGUAL': '<=',
    'IGUAL': '==', 'DIFERENTE': '!=', 'PARENTESIS_IZQ': '(', 'PARENTESIS_DER': ')',
    'LLAVE_IZQ': '{', 'LLAVE_DER': '}', 'PUNTO_COMA': ';', 'COMA': ',',
    '$end': 'el final del programa',
}


def posicion(p, indice):
    return p.lineno(indice), calcular_columna(p.lexer.lexdata, p.lexpos(indice))


def ubicar(nodo, p, indice):
    """Guarda en el nodo la línea y columna del token p[indice]."""
    nodo.linea, nodo.columna = posicion(p, indice)


# 2. PROGRAMA
def p_programa(p):
    '''programa : INICIO sentencias FIN'''
    p[0] = arbol.Programa(p[2])
    ubicar(p[0], p, 1)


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
    variable = arbol.Variable(p[1])
    ubicar(variable, p, 1)
    p[0] = arbol.Asignacion(variable, p[3])
    ubicar(p[0], p, 1)


def p_imprimir(p):
    '''imprimir : IMPRIMIR PARENTESIS_IZQ expresion PARENTESIS_DER PUNTO_COMA'''
    p[0] = arbol.Imprimir(p[3])
    ubicar(p[0], p, 1)


def p_registrar(p):
    '''registrar : REGISTRAR PARENTESIS_IZQ argumentos PARENTESIS_DER PUNTO_COMA'''
    p[0] = arbol.Registrar(p[3])
    ubicar(p[0], p, 1)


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
    cuerpo_sino = p[7] if len(p) == 8 else None
    p[0] = arbol.SentenciaSi(p[3], p[5], cuerpo_sino)
    ubicar(p[0], p, 1)


def p_mientras(p):
    '''mientras : MIENTRAS PARENTESIS_IZQ condicion PARENTESIS_DER bloque'''
    p[0] = arbol.SentenciaMientras(p[3], p[5])
    ubicar(p[0], p, 1)


# 3.1 PRODUCCIONES DE ERROR (recuperación en modo pánico)
# Cuando nada más funciona, PLY desapila estados hasta uno que acepte el token especial `error` y
# descarta tokens hasta encontrar el que sigue a `error` en estas reglas: ';' o ')'.
def p_sentencia_error(p):
    '''sentencia : error PUNTO_COMA'''
    p[0] = None


def p_si_error(p):
    '''si : SI PARENTESIS_IZQ error PARENTESIS_DER bloque
          | SI PARENTESIS_IZQ error PARENTESIS_DER bloque SINO bloque'''
    p[0] = None


def p_mientras_error(p):
    '''mientras : MIENTRAS PARENTESIS_IZQ error PARENTESIS_DER bloque'''
    p[0] = None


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
    p[0] = arbol.Comparacion(p[1], p[2], p[3])
    ubicar(p[0], p, 2)


# 5. EXPRESIONES
def p_expresion_binaria(p):
    '''expresion : expresion SUMA expresion
                 | expresion RESTA expresion
                 | expresion MULTIPLICACION expresion
                 | expresion DIVISION expresion
                 | expresion DIVISION_ENTERA expresion
                 | expresion MODULO expresion
                 | expresion POTENCIA expresion'''
    p[0] = arbol.OperacionBinaria(p[1], p[2], p[3])
    ubicar(p[0], p, 2)


def p_expresion_negativa(p):
    '''expresion : RESTA expresion %prec NEGATIVO'''
    p[0] = arbol.OperacionUnaria(p[1], p[2])
    ubicar(p[0], p, 1)


def p_expresion_raiz(p):
    '''expresion : RAIZ PARENTESIS_IZQ expresion PARENTESIS_DER'''
    p[0] = arbol.LlamadaFuncion(p[1], [p[3]])
    ubicar(p[0], p, 1)


def p_expresion_agrupada(p):
    '''expresion : PARENTESIS_IZQ expresion PARENTESIS_DER'''
    p[0] = p[2]


def p_expresion_numero(p):
    '''expresion : ENTERO
                 | DECIMAL'''
    p[0] = arbol.Numero(p[1])
    ubicar(p[0], p, 1)


def p_expresion_cadena(p):
    '''expresion : CADENA'''
    p[0] = arbol.Cadena(p[1])
    ubicar(p[0], p, 1)


def p_expresion_variable(p):
    '''expresion : IDENTIFICADOR'''
    p[0] = arbol.Variable(p[1])
    ubicar(p[0], p, 1)


# 6. FLUJO DE TOKENS
class FlujoTokens:
    """Entrega al parser los tokens ya reconocidos por el lexer.

    Permite devolver un token para leerlo otra vez: así la recuperación a nivel de frase puede insertar
    un token que falta (por ejemplo ';') delante del que provocó el error.
    """

    def __init__(self, texto, lista):
        self.lexdata = texto
        self.lista = lista
        self.indice = 0
        self.devueltos = []
        self.lineno = 1
        self.lexpos = 0

    def token(self):
        if self.devueltos:
            tok = self.devueltos.pop()
        elif self.indice < len(self.lista):
            tok = self.lista[self.indice]
            self.indice += 1
        else:
            return None
        self.lineno, self.lexpos = tok.lineno, tok.lexpos
        return tok

    def devolver(self, tok):
        self.devueltos.append(tok)

    def siguientes(self, cantidad):
        """Tipos de los próximos tokens sin consumirlos; '$end' marca el final de la entrada."""
        proximos = [t.type for t in (self.devueltos[::-1] + self.lista[self.indice:self.indice + cantidad])]
        return (proximos + ['$end'])[:cantidad]


def lexemas(texto):
    """Corre el lexer sobre todo el texto. Cada token guarda también dónde termina su lexema (`fin`)."""
    lexer = nuevo_lexer()
    lexer.input(texto)
    lista = []
    for tok in iter(lexer.token, None):
        tok.fin = lexer.lexpos
        lista.append(tok)
    return lista, lexer.errores


def token_virtual(tipo, linea, lexpos):
    tok = LexToken()
    tok.type, tok.value, tok.lineno, tok.lexpos = tipo, simbolos.get(tipo, tipo), linea, lexpos
    tok.virtual = True
    return tok


# 7. MANEJO DE ERRORES
@dataclass
class Contexto:
    texto: str
    flujo: FlujoTokens
    errores: list = field(default_factory=list)
    inserciones: int = 0


class Detener(Exception):
    """Se alcanzó el máximo de errores: no vale la pena seguir analizando."""


contexto: Contexto | None = None


def pista(hasta, tipos_esperados, encontrado=None):
    """Busca la causa más probable del error y el token que lo repararía.

    Devuelve (sugerencia, posición donde señalar o None, tipo de token a insertar o None).
    """
    abiertos = []
    anterior = None
    for tok in contexto.flujo.lista:
        if tok.lexpos >= hasta:
            break
        anterior = tok
        if tok.type in ('PARENTESIS_IZQ', 'LLAVE_IZQ'):
            abiertos.append(tok.type)
        elif tok.type in ('PARENTESIS_DER', 'LLAVE_DER') and abiertos:
            abiertos.pop()
    # Si falta un cierre, se señala justo después del último token escrito, donde el alumno debe corregir.
    despues = None
    if anterior is not None:
        texto = contexto.texto
        despues = (texto.count('\n', 0, anterior.fin) + 1, calcular_columna(texto, anterior.fin))
    if encontrado == 'LLAVE_DER' and 'LLAVE_IZQ' not in abiertos:
        return " Sobra esta '}': no hay ningún bloque abierto que cerrar.", None, None
    if encontrado == 'PARENTESIS_DER' and 'PARENTESIS_IZQ' not in abiertos:
        return " Sobra este ')': no hay ningún paréntesis abierto que cerrar.", None, None
    if encontrado == 'DIVISION_ENTERA' and 'DIVISION_ENTERA' not in tipos_esperados:
        return (" Después de un valor o de ')', '//' es la división entera. Si es un comentario, ponlo después de ';' "
                "o al inicio de la línea, o usa '#'."), None, None
    if anterior is None and 'INICIO' in tipos_esperados:
        return " Falta INICIO al comienzo del programa.", None, 'INICIO'
    if abiertos and abiertos[-1] == 'PARENTESIS_IZQ' and 'PARENTESIS_DER' in tipos_esperados:
        return " Falta cerrar el paréntesis con ')'.", despues, 'PARENTESIS_DER'
    if 'PUNTO_COMA' in tipos_esperados:
        return " Falta ';' al final de la instrucción.", despues, 'PUNTO_COMA'
    if abiertos and abiertos[-1] == 'LLAVE_IZQ' and 'LLAVE_DER' in tipos_esperados:
        return " Falta cerrar el bloque con '}'.", None, 'LLAVE_DER'
    if not abiertos and 'FIN' in tipos_esperados:
        return " Falta FIN al final del programa.", None, 'FIN'
    if tipos_esperados == ['$end']:
        return " Después de FIN no puede haber más instrucciones.", None, None
    esperados = sorted(simbolos.get(tipo, tipo) for tipo in tipos_esperados)
    return (f" Se esperaba: {', '.join(esperados)}." if esperados else ""), None, None


def registrar(diagnostico):
    if diagnostico in contexto.errores:
        return
    contexto.errores.append(diagnostico)
    if len(contexto.errores) >= MAX_ERRORES:
        raise Detener


def p_error(p):
    tipos_esperados = sorted(tipo for tipo in parser.action[parser.statestack[-1]] if tipo != 'error')
    texto = contexto.texto
    if p is None:
        sugerencia, despues, insertar = pista(len(texto), tipos_esperados)
        recortado = texto.rstrip()
        linea, columna = despues or (recortado.count('\n') + 1, len(recortado) - recortado.rfind('\n'))
        registrar(Diagnostico(SINTACTICO, f"El programa terminó antes de tiempo.{sugerencia}", linea, columna))
    else:
        encontrado = f"'{simbolos[p.type]}'" if p.type in simbolos else p.type
        if p.type in ('ENTERO', 'DECIMAL', 'CADENA', 'IDENTIFICADOR'):
            valor = repr(p.value) if p.type == 'CADENA' else p.value
            encontrado = f"{simbolos[p.type]} ({valor})"
        sugerencia, despues, insertar = pista(p.lexpos, tipos_esperados, p.type)
        if getattr(p, 'virtual', False):
            # El token que insertamos tampoco encajó: se deja que actúe el modo pánico.
            insertar = None
        elif despues:
            linea, columna, longitud = *despues, 1
        else:
            linea, columna = p.lineno, calcular_columna(texto, p.lexpos)
            longitud = max(1, getattr(p, 'fin', p.lexpos + 1) - p.lexpos)
        if not getattr(p, 'virtual', False):
            registrar(Diagnostico(SINTACTICO, f"No se esperaba {encontrado}.{sugerencia}", linea, columna, longitud))

    # Recuperación a nivel de frase: se inserta el token que falta y se vuelve a leer el que falló.
    if insertar and contexto.inserciones < MAX_INSERCIONES:
        contexto.inserciones += 1
        if p is not None:
            contexto.flujo.devolver(p)
        parser.errok()
        posicion = p if p is not None else (contexto.flujo.lista[-1] if contexto.flujo.lista else None)
        return token_virtual(insertar, getattr(posicion, 'lineno', 1), getattr(posicion, 'lexpos', 0))
    # Si no hay reparación local, PLY entra en modo pánico con las producciones de error.
    return None


# 8. TRAZA DEL ANÁLISIS LALR
class Traza:
    """Registro de PLY que convierte su bitácora de depuración en pasos estructurados.

    `parser.parse(debug=traza)` llama a debug/info/error con el formato de cada evento; aquí se leen los
    argumentos de cada evento (estado, pila, acción) en vez del texto, y además se arma el árbol de derivación:
    cada desplazamiento agrega una hoja y cada reducción agrupa los últimos nodos bajo el no terminal.
    """

    def __init__(self, flujo):
        self.flujo = flujo
        self.pasos = []
        self.completa = True
        self.actual = None
        self.pendiente = None
        self.nodos = []
        self.derivacion = None

    def debug(self, mensaje, *args):
        if mensaje.startswith('State'):
            self.aplicar_pendiente()
            self.actual = {'estado': args[0], 'estados': list(parser.statestack)}
        elif mensaje.startswith('Stack') and self.actual is not None:
            simbolos_pila, entrada = partir_pila(args[0])
            self.actual['simbolos'] = simbolos_pila
            if entrada is None:
                self.actual['entrada'] = self.flujo.siguientes(5)
            elif entrada == '$end':
                self.actual['entrada'] = ['$end']
            else:
                self.actual['entrada'] = [entrada] + self.flujo.siguientes(4)
        elif mensaje.startswith('Action : Shift'):
            self.cerrar('desplazar', ir_a=args[0])
            self.pendiente = ('desplazar', None)
        elif mensaje.startswith('Action : Reduce'):
            produccion = PRODUCCIONES[args[0]]
            self.cerrar('reducir', ir_a=args[2], regla=produccion['numero'])
            self.pendiente = ('reducir', produccion)
        elif mensaje.startswith('Done'):
            self.cerrar('aceptar')
            if len(self.nodos) == 1:
                self.derivacion = self.nodos[0]
        elif mensaje.startswith('Error'):
            self.cerrar('error')

    info = warning = error = critical = debug

    def cerrar(self, accion, **extra):
        if self.actual is None:
            return
        if len(self.pasos) >= MAX_PASOS_TRAZA:
            self.completa = False
        else:
            self.pasos.append({**self.actual, 'accion': accion, **extra})
        self.actual = None

    def aplicar_pendiente(self):
        if self.pendiente is None:
            return
        tipo, produccion = self.pendiente
        self.pendiente = None
        if tipo == 'desplazar':
            simbolo = parser.symstack[-1]
            valor = getattr(simbolo, 'value', None) if simbolo.type != 'error' else None
            self.nodos.append(hoja(simbolo.type, valor, getattr(simbolo, 'lineno', None)))
        else:
            cantidad = produccion['longitud']
            if cantidad:
                hijos = self.nodos[-cantidad:]
                del self.nodos[-cantidad:]
            else:
                hijos = [hoja('ε', None, None)]
            linea = next((h['linea'] for h in hijos if h['linea']), None)
            self.nodos.append({'simbolo': produccion['izquierda'], 'terminal': False, 'valor': None, 'linea': linea,
                               'regla': produccion['numero'], 'hijos': hijos})


def hoja(simbolo, valor, linea):
    return {'simbolo': simbolo, 'terminal': True, 'valor': valor, 'linea': linea, 'regla': None, 'hijos': []}


LOOKAHEAD = re.compile(r'^LexToken\((\w+),')


def partir_pila(texto):
    """'INICIO sentencias . LexToken(FIN,...)' → (['INICIO', 'sentencias'], 'FIN')."""
    if texto.startswith('. '):
        izquierda, derecha = '', texto[2:]
    else:
        izquierda, _, derecha = texto.partition(' . ')
    coincidencia = LOOKAHEAD.match(derecha)
    entrada = coincidencia.group(1) if coincidencia else derecha
    return izquierda.split(), (None if entrada == 'None' else entrada)


# 9. CONSTRUIR EL ANALIZADOR SINTÁCTICO
class Bitacora:
    """Captura los avisos de PLY al construir la tabla LALR para contar estados y conflictos."""

    def __init__(self):
        self.mensajes = []

    def debug(self, mensaje, *args):
        self.mensajes.append(mensaje % args if args else mensaje)

    info = warning = error = critical = debug


bitacora = Bitacora()
parser = yacc.yacc(debug=True, debuglog=bitacora, errorlog=bitacora, write_tables=False)
candado = threading.Lock()

PRODUCCIONES = {}
for _numero, _produccion in enumerate(parser.productions):
    _izquierda, _, _derecha = _produccion.str.partition(' -> ')
    PRODUCCIONES[_produccion.str] = {
        'numero': _numero,
        'izquierda': _izquierda,
        'derecha': [] if _derecha == '<empty>' else _derecha.split(),
        'longitud': _produccion.len,
    }


@dataclass
class ResultadoSintactico:
    programa: arbol.Programa | None
    errores: list
    traza: dict | None = None
    derivacion: dict | None = None


def analizar(texto, lista, trazar=False):
    """Analiza la lista de tokens. Devuelve el AST, los errores sintácticos y, si se pide, la traza LALR.

    El parser de PLY guarda su estado en el propio objeto (pilas de estados y símbolos), por eso un
    candado evita que dos peticiones lo usen a la vez.
    """
    global contexto
    with candado:
        flujo = FlujoTokens(texto, lista)
        contexto = Contexto(texto, flujo)
        traza = Traza(flujo) if trazar and len(lista) <= MAX_TOKENS_TRAZA else None
        try:
            programa = parser.parse(lexer=flujo, tracking=True, debug=traza or False)
        except Detener:
            programa = None
        errores = contexto.errores
        contexto = None

    resultado = ResultadoSintactico(programa if not errores else None, errores)
    if trazar:
        if traza is None:
            resultado.traza = {'pasos': [], 'completa': False,
                               'motivo': f"La traza se muestra para programas de hasta {MAX_TOKENS_TRAZA} tokens"}
        else:
            resultado.traza = {'pasos': traza.pasos, 'completa': traza.completa, 'motivo': None}
            resultado.derivacion = traza.derivacion if not errores else None
    return resultado
