"""Análisis semántico (Sesión 8): una pasada separada sobre el AST con su tabla de símbolos.

Huarango no declara variables: la primera asignación hace de declaración y fija el tipo de la variable.
"""
from huarango.modelos import arbol
from huarango.modelos.errores import SEMANTICO, Diagnostico

ENTERO = 'entero'
DECIMAL = 'decimal'
NUMERO = 'numero'  # entero o decimal: no se sabe antes de ejecutar (p. ej. x ^ n con n variable)
CADENA = 'cadena'
LOGICO = 'logico'
NUMERICOS = (ENTERO, DECIMAL, NUMERO)

ARGUMENTOS_REGISTRAR = (CADENA, ENTERO, DECIMAL)


def unir_tipos(actual, nuevo):
    """El tipo de una variable que recibe valores de dos tipos numéricos distintos."""
    if actual is None or actual == nuevo:
        return nuevo
    if nuevo is None:
        return actual
    if actual in NUMERICOS and nuevo in NUMERICOS:
        return NUMERO
    return actual


def misma_familia(tipo_a, tipo_b):
    return (tipo_a in NUMERICOS) == (tipo_b in NUMERICOS)


# 1. TABLA DE SÍMBOLOS
class Simbolo:
    def __init__(self, nombre, tipo, linea, columna):
        self.nombre = nombre
        self.tipo = tipo
        self.linea = linea
        self.columna = columna
        self.tipo_declarado = None
        self.asignaciones = []
        self.usos = []


class TablaSimbolos:
    def __init__(self):
        self.simbolos = {}

    def declarar(self, nombre, tipo, linea, columna):
        if nombre not in self.simbolos:
            self.simbolos[nombre] = Simbolo(nombre, tipo, linea, columna)
        return self.simbolos[nombre]

    def buscar(self, nombre):
        return self.simbolos.get(nombre)

    def filas(self):
        filas = []
        for simbolo in self.simbolos.values():
            if not simbolo.asignaciones:
                estado = 'no declarada'
            elif not simbolo.usos:
                estado = 'sin uso'
            else:
                estado = 'correcta'
            filas.append({
                'nombre': simbolo.nombre,
                'categoria': 'variable',
                'tipo': simbolo.tipo or '—',
                'linea': simbolo.linea,
                'columna': simbolo.columna,
                'asignaciones': len(simbolo.asignaciones),
                'usos': len(simbolo.usos),
                'lineas_asignacion': sorted(set(simbolo.asignaciones)),
                'lineas_uso': sorted(set(simbolo.usos)),
                'estado': estado,
            })
        return filas


# 2. ANALIZADOR
class AnalizadorSemantico:
    def __init__(self):
        self.tabla = TablaSimbolos()
        self.errores = []
        self.advertencias = []
        self.tipos_variables = {}
        self.asignadas_en_programa = set()
        self.seguras = set()
        self.posibles = set()
        self.reportar = True
        self.infiriendo = False

    def analizar(self, programa):
        self.inferir_tipos_variables(programa)
        self.bloque(programa.sentencias, set(), set())
        for simbolo in self.tabla.simbolos.values():
            if simbolo.asignaciones and not simbolo.usos:
                self.advertir(simbolo, f"La variable '{simbolo.nombre}' recibe un valor pero nunca se usa")
        self.advertencias.sort(key=lambda d: (d.linea or 0, d.columna or 0))
        return self

    def error(self, nodo, mensaje):
        if self.reportar:
            self.errores.append(Diagnostico(SEMANTICO, mensaje, nodo.linea, nodo.columna))

    def advertir(self, nodo, mensaje):
        if self.reportar:
            self.advertencias.append(Diagnostico(SEMANTICO, mensaje, nodo.linea, nodo.columna))

    # 2.1 PRIMERA PASADA: el tipo final de cada variable (en un bucle puede cambiar de entero a decimal)
    def inferir_tipos_variables(self, programa):
        self.reportar, self.infiriendo = False, True
        asignaciones = list(recorrer_asignaciones(programa.sentencias))
        self.asignadas_en_programa = {asignacion.variable.nombre for asignacion in asignaciones}
        cambio = True
        while cambio:
            cambio = False
            for asignacion in asignaciones:
                nombre = asignacion.variable.nombre
                actual = self.tipos_variables.get(nombre)
                nuevo = self.tipo(asignacion.expresion)
                if nuevo is None or (actual is not None and not misma_familia(actual, nuevo)):
                    continue
                unido = unir_tipos(actual, nuevo)
                if unido != actual:
                    self.tipos_variables[nombre] = unido
                    cambio = True
        self.reportar, self.infiriendo = True, False

    # 2.2 SENTENCIAS: seguras = asignadas en todo camino; posibles = asignadas en algún camino
    def bloque(self, sentencias, seguras, posibles):
        for sentencia in sentencias:
            seguras, posibles = self.sentencia(sentencia, seguras, posibles)
        return seguras, posibles

    def sentencia(self, nodo, seguras, posibles):
        self.seguras, self.posibles = seguras, posibles
        if isinstance(nodo, arbol.Asignacion):
            self.asignacion(nodo)
            nombre = nodo.variable.nombre
            return seguras | {nombre}, posibles | {nombre}
        if isinstance(nodo, arbol.Imprimir):
            self.tipo(nodo.expresion)
        elif isinstance(nodo, arbol.Registrar):
            self.registrar(nodo)
        elif isinstance(nodo, arbol.SentenciaSi):
            self.condicion(nodo.condicion, 'SI')
            seguras_si, posibles_si = self.bloque(nodo.cuerpo_si, set(seguras), set(posibles))
            seguras_sino, posibles_sino = seguras, posibles
            if nodo.cuerpo_sino is not None:
                seguras_sino, posibles_sino = self.bloque(nodo.cuerpo_sino, set(seguras), set(posibles))
            return seguras_si & seguras_sino, posibles_si | posibles_sino
        elif isinstance(nodo, arbol.SentenciaMientras):
            self.condicion(nodo.condicion, 'MIENTRAS')
            # Una vuelta sin reportar descubre lo que el cuerpo asigna para la vuelta siguiente.
            reportar, self.reportar = self.reportar, False
            _, posibles_cuerpo = self.bloque(nodo.cuerpo, set(seguras), set(posibles))
            self.reportar = reportar
            self.bloque(nodo.cuerpo, set(seguras), posibles | posibles_cuerpo)
            return seguras, posibles | posibles_cuerpo
        return seguras, posibles

    def asignacion(self, nodo):
        nombre = nodo.variable.nombre
        nuevo = self.tipo(nodo.expresion)
        simbolo = self.tabla.buscar(nombre)
        if self.reportar:
            if simbolo is None or not simbolo.asignaciones:
                simbolo = self.tabla.declarar(nombre, self.tipos_variables.get(nombre), nodo.linea, nodo.columna)
                simbolo.linea, simbolo.columna = nodo.linea, nodo.columna
                simbolo.tipo = self.tipos_variables.get(nombre)
                simbolo.tipo_declarado = nuevo
            elif nuevo is not None and simbolo.tipo_declarado is not None \
                    and not misma_familia(simbolo.tipo_declarado, nuevo):
                self.error(nodo.expresion, f"La variable '{nombre}' es de tipo {simbolo.tipo_declarado} "
                                           f"(línea {simbolo.linea}) y no puede recibir un valor {nuevo}")
            simbolo.asignaciones.append(nodo.linea)
        nodo.variable.tipo_dato = self.tipos_variables.get(nombre)

    def registrar(self, nodo):
        tipos = [self.tipo(argumento) for argumento in nodo.argumentos]
        if len(nodo.argumentos) != len(ARGUMENTOS_REGISTRAR):
            self.error(nodo, f"registrar(...) recibe exactamente 3 argumentos (cadena, entero, decimal); "
                             f"se recibieron {len(nodo.argumentos)}")
            return
        for posicion, (argumento, tipo, esperado) in enumerate(
                zip(nodo.argumentos, tipos, ARGUMENTOS_REGISTRAR, strict=True), start=1):
            if tipo is None or (tipo == NUMERO and esperado != CADENA):
                continue
            if tipo != esperado:
                self.error(argumento, f"El argumento {posicion} de registrar(...) debe ser {esperado}, "
                                      f"pero es {tipo}")

    def condicion(self, nodo, estructura):
        self.tipo(nodo)
        constantes = (arbol.Numero, arbol.Cadena)
        if isinstance(nodo.izquierda, constantes) and isinstance(nodo.derecha, constantes):
            valor = comparar_constantes(nodo.operador, nodo.izquierda.valor, nodo.derecha.valor)
            if valor is None:
                return
            if valor:
                aviso = 'siempre es verdadera'
                if estructura == 'MIENTRAS':
                    aviso += ': el MIENTRAS no terminaría nunca'
            else:
                aviso = 'siempre es falsa: el bloque nunca se ejecuta'
            self.advertir(nodo, f"La condición del {estructura} compara dos constantes y {aviso}")

    # 2.3 EXPRESIONES: devuelven el tipo y lo anotan en el nodo (tipo_dato)
    def tipo(self, nodo):
        tipo = self.calcular_tipo(nodo)
        nodo.tipo_dato = tipo
        return tipo

    def calcular_tipo(self, nodo):
        if isinstance(nodo, arbol.Numero):
            return ENTERO if isinstance(nodo.valor, int) else DECIMAL
        if isinstance(nodo, arbol.Cadena):
            return CADENA
        if isinstance(nodo, arbol.Variable):
            return self.variable(nodo)
        if isinstance(nodo, arbol.OperacionUnaria):
            tipo = self.tipo(nodo.operando)
            if tipo == CADENA:
                self.error(nodo, "No se puede cambiar de signo a un texto")
                return None
            return tipo
        if isinstance(nodo, arbol.LlamadaFuncion):
            if self.tipo(nodo.argumentos[0]) == CADENA:
                self.error(nodo.argumentos[0], "No se puede sacar raíz a un texto")
                return None
            return DECIMAL
        if isinstance(nodo, arbol.Comparacion):
            return self.comparacion(nodo)
        return self.operacion(nodo)

    def variable(self, nodo):
        nombre = nodo.nombre
        if self.infiriendo:
            return self.tipos_variables.get(nombre)
        if self.reportar:
            simbolo = self.tabla.buscar(nombre) or self.tabla.declarar(nombre, None, nodo.linea, nodo.columna)
            simbolo.usos.append(nodo.linea)
        if nombre in self.seguras:
            return self.tipos_variables.get(nombre)
        if nombre in self.posibles:
            self.advertir(nodo, f"La variable '{nombre}' podría usarse antes de asignarle un valor "
                                "(solo se le asigna en algunos caminos)")
            return self.tipos_variables.get(nombre)
        if nombre in self.asignadas_en_programa:
            self.error(nodo, f"La variable '{nombre}' se usa antes de asignarle un valor")
        else:
            self.error(nodo, f"La variable '{nombre}' no está declarada: nunca se le asigna un valor")
        return None

    def operacion(self, nodo):
        izquierda = self.tipo(nodo.izquierda)
        derecha = self.tipo(nodo.derecha)
        operador = nodo.operador
        if CADENA in (izquierda, derecha):
            self.error(nodo, f"El operador '{operador}' solo trabaja con números, no con texto")
            return None
        if operador in ('/', '//', '%') and isinstance(nodo.derecha, arbol.Numero) and nodo.derecha.valor == 0:
            self.advertir(nodo, f"El divisor de '{operador}' es la constante 0: fallará al ejecutarse")
        if izquierda is None or derecha is None:
            return None
        if operador == '/':
            return DECIMAL
        if operador == '^':
            if izquierda == ENTERO and derecha == ENTERO:
                exponente = nodo.derecha
                if isinstance(exponente, arbol.Numero):
                    return ENTERO
                return NUMERO
            return DECIMAL if DECIMAL in (izquierda, derecha) else NUMERO
        if DECIMAL in (izquierda, derecha):
            return DECIMAL
        if izquierda == ENTERO and derecha == ENTERO:
            return ENTERO
        return NUMERO

    def comparacion(self, nodo):
        izquierda = self.tipo(nodo.izquierda)
        derecha = self.tipo(nodo.derecha)
        if izquierda is not None and derecha is not None:
            if (izquierda == CADENA) != (derecha == CADENA):
                self.error(nodo, f"No se puede comparar {izquierda} con {derecha}")
            elif izquierda == CADENA and nodo.operador not in ('==', '!='):
                self.error(nodo, f"Los textos solo se comparan con '==' o '!=', no con '{nodo.operador}'")
        return LOGICO


def recorrer_asignaciones(sentencias):
    for sentencia in sentencias:
        if isinstance(sentencia, arbol.Asignacion):
            yield sentencia
        elif isinstance(sentencia, arbol.SentenciaSi):
            yield from recorrer_asignaciones(sentencia.cuerpo_si)
            yield from recorrer_asignaciones(sentencia.cuerpo_sino or [])
        elif isinstance(sentencia, arbol.SentenciaMientras):
            yield from recorrer_asignaciones(sentencia.cuerpo)


def comparar_constantes(operador, izquierda, derecha):
    if isinstance(izquierda, str) != isinstance(derecha, str):
        return None
    if isinstance(izquierda, str) and operador not in ('==', '!='):
        return None
    return {
        '==': izquierda == derecha,
        '!=': izquierda != derecha,
        '>': izquierda > derecha,
        '<': izquierda < derecha,
        '>=': izquierda >= derecha,
        '<=': izquierda <= derecha,
    }[operador]
