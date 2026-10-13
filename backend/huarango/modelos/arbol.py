"""Las clases del AST (Sesión 6): cada regla del parser crea un nodo y cada nodo guarda a sus hijos."""


class Nodo:
    # El parser las completa con ubicar(): así los errores y el editor saben en qué línea está el nodo.
    linea = 0
    columna = 0


# 1. PROGRAMA
class Programa(Nodo):
    def __init__(self, sentencias):
        self.sentencias = sentencias


# 2. SENTENCIAS
class Asignacion(Nodo):
    def __init__(self, variable, expresion):
        self.variable = variable
        self.expresion = expresion


class Imprimir(Nodo):
    def __init__(self, expresion):
        self.expresion = expresion


class Registrar(Nodo):
    def __init__(self, argumentos):
        self.argumentos = argumentos


class SentenciaSi(Nodo):
    def __init__(self, condicion, cuerpo_si, cuerpo_sino=None):
        self.condicion = condicion
        self.cuerpo_si = cuerpo_si
        self.cuerpo_sino = cuerpo_sino


class SentenciaMientras(Nodo):
    def __init__(self, condicion, cuerpo):
        self.condicion = condicion
        self.cuerpo = cuerpo


# 3. EXPRESIONES
class Numero(Nodo):
    def __init__(self, valor):
        self.valor = valor


class Cadena(Nodo):
    def __init__(self, valor):
        self.valor = valor


class Variable(Nodo):
    def __init__(self, nombre):
        self.nombre = nombre


class OperacionBinaria(Nodo):
    def __init__(self, izquierda, operador, derecha):
        self.izquierda = izquierda
        self.operador = operador
        self.derecha = derecha


class OperacionUnaria(Nodo):
    def __init__(self, operador, operando):
        self.operador = operador
        self.operando = operando


class Comparacion(Nodo):
    def __init__(self, izquierda, operador, derecha):
        self.izquierda = izquierda
        self.operador = operador
        self.derecha = derecha


class LlamadaFuncion(Nodo):
    def __init__(self, nombre, argumentos):
        self.nombre = nombre
        self.argumentos = argumentos
