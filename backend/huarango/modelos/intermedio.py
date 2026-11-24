"""Representación intermedia (Sesión 9): código de tres direcciones guardado como cuádruplas.

Cada cuádrupla es (operador, argumento 1, argumento 2, resultado), igual que el GeneradorTAC de clase.
Los argumentos son textos: un número ('15', '15.5'), una cadena entre comillas ('"APROBADO"'),
una variable ('nota1'), un temporal ('t1') o una etiqueta ('L1').
"""
import json

from huarango.modelos import arbol

ARITMETICOS = ('+', '-', '*', '/', '//', '%', '^')
RELACIONALES = ('>', '>=', '<', '<=', '==', '!=')
UNARIOS = ('NEG', 'RAIZ')


def constante(valor):
    """Un valor de Huarango escrito como argumento de una cuádrupla."""
    if isinstance(valor, str):
        return json.dumps(valor, ensure_ascii=False)
    return repr(valor)


class GeneradorTAC:
    def __init__(self, nombres_usados=()):
        self.cuadruplas = []
        self.contador_temporales = 0
        self.contador_etiquetas = 0
        # El tipo de cada temporal y variable, tomado del AST anotado por el análisis semántico.
        self.tipos = {}
        self.nombres_usados = set(nombres_usados)
        self.nombres_ir = {}

    def nombre_variable(self, nombre):
        # True y False son variables válidas en Huarango, pero constantes lógicas en el TAC.
        if nombre not in ('True', 'False'):
            return nombre
        if nombre not in self.nombres_ir:
            base = f"variable_{nombre}"
            alias = base
            numero = 0
            while alias in self.nombres_usados:
                numero += 1
                alias = f"{base}_{numero}"
            self.nombres_usados.add(alias)
            self.nombres_ir[nombre] = alias
        return self.nombres_ir[nombre]

    def nuevo_temporal(self):
        # Si el programa ya usa una variable llamada t3, el temporal salta a t4.
        self.contador_temporales += 1
        while f"t{self.contador_temporales}" in self.nombres_usados:
            self.contador_temporales += 1
        return f"t{self.contador_temporales}"

    def nueva_etiqueta(self):
        self.contador_etiquetas += 1
        return f"L{self.contador_etiquetas}"

    # Se establece la forma de almacenar las instrucciones como una Cuadrupla
    def emitir(self, operador, arg1="", arg2="", resultado=""):
        self.cuadruplas.append((operador, arg1, arg2, resultado))

    # 1. EXPRESIONES
    def generar_expresion(self, nodo):
        """Convierte una expresion del AST en instrucciones TAC y devuelve dónde quedó su valor."""

        if isinstance(nodo, (arbol.Numero, arbol.Cadena)):
            return constante(nodo.valor)

        if isinstance(nodo, arbol.Variable):
            return self.nombre_variable(nodo.nombre)

        if isinstance(nodo, (arbol.OperacionBinaria, arbol.Comparacion)):
            izquierda = self.generar_expresion(nodo.izquierda)
            derecha = self.generar_expresion(nodo.derecha)
            temporal = self.temporal_de(nodo)
            self.emitir(nodo.operador, izquierda, derecha, temporal)
            return temporal

        if isinstance(nodo, arbol.OperacionUnaria):
            operando = self.generar_expresion(nodo.operando)
            temporal = self.temporal_de(nodo)
            self.emitir('NEG', operando, "", temporal)
            return temporal

        if isinstance(nodo, arbol.LlamadaFuncion):
            argumento = self.generar_expresion(nodo.argumentos[0])
            temporal = self.temporal_de(nodo)
            self.emitir('RAIZ', argumento, "", temporal)
            return temporal

        raise TypeError(f"No se puede generar TAC para el nodo: {type(nodo).__name__}")

    def temporal_de(self, nodo):
        temporal = self.nuevo_temporal()
        self.tipos[temporal] = getattr(nodo, 'tipo_dato', None)
        return temporal

    # 2. SENTENCIAS
    def generar_sentencia(self, nodo):
        if isinstance(nodo, arbol.Asignacion):
            valor = self.generar_expresion(nodo.expresion)
            nombre = self.nombre_variable(nodo.variable.nombre)
            self.emitir('=', valor, "", nombre)
            self.tipos[nombre] = getattr(nodo.variable, 'tipo_dato', None)

        elif isinstance(nodo, arbol.Imprimir):
            valor = self.generar_expresion(nodo.expresion)
            self.emitir('PRINT', valor)

        elif isinstance(nodo, arbol.Registrar):
            valores = [self.generar_expresion(argumento) for argumento in nodo.argumentos]
            for valor in valores:
                self.emitir('PARAM', valor)
            self.emitir('CALL', 'registrar', str(len(valores)))

        elif isinstance(nodo, arbol.SentenciaSi):
            condicion = self.generar_expresion(nodo.condicion)
            if nodo.cuerpo_sino is None:
                etiqueta_fin = self.nueva_etiqueta()
                self.emitir('IF_FALSE', condicion, "", etiqueta_fin)
                self.generar_bloque(nodo.cuerpo_si)
                self.emitir('LABEL', "", "", etiqueta_fin)
            else:
                etiqueta_sino = self.nueva_etiqueta()
                etiqueta_fin = self.nueva_etiqueta()
                self.emitir('IF_FALSE', condicion, "", etiqueta_sino)
                self.generar_bloque(nodo.cuerpo_si)
                self.emitir('GOTO', "", "", etiqueta_fin)
                self.emitir('LABEL', "", "", etiqueta_sino)
                self.generar_bloque(nodo.cuerpo_sino)
                self.emitir('LABEL', "", "", etiqueta_fin)

        elif isinstance(nodo, arbol.SentenciaMientras):
            etiqueta_inicio = self.nueva_etiqueta()
            etiqueta_fin = self.nueva_etiqueta()
            self.emitir('LABEL', "", "", etiqueta_inicio)
            condicion = self.generar_expresion(nodo.condicion)
            self.emitir('IF_FALSE', condicion, "", etiqueta_fin)
            self.generar_bloque(nodo.cuerpo)
            self.emitir('GOTO', "", "", etiqueta_inicio)
            self.emitir('LABEL', "", "", etiqueta_fin)

        else:
            raise TypeError(f"No se puede generar TAC para la sentencia: {type(nodo).__name__}")

    def generar_bloque(self, sentencias):
        for sentencia in sentencias:
            self.generar_sentencia(sentencia)

    def generar_programa(self, ast):
        if not isinstance(ast, arbol.Programa):
            raise TypeError("Se esperaba un nodo Programa")
        self.generar_bloque(ast.sentencias)
        return self.cuadruplas


# 3. IMPRESIÓN (imprimir_tac e imprimir_cuadruplas de clase, devolviendo líneas en vez de usar print)
def instruccion_tac(cuadrupla):
    op, arg1, arg2, resultado = cuadrupla
    if op == 'LABEL':
        return f"{resultado}:"
    if op == 'GOTO':
        return f"GOTO {resultado}"
    if op == 'IF_FALSE':
        return f"IF NOT {arg1} GOTO {resultado}"
    if op == '=':
        return f"{resultado} = {arg1}"
    if op == 'NEG':
        return f"{resultado} = - {arg1}"
    if op == 'RAIZ':
        return f"{resultado} = raiz({arg1})"
    if op == 'PRINT':
        return f"PRINT {arg1}"
    if op == 'PARAM':
        return f"PARAM {arg1}"
    if op == 'CALL':
        return f"CALL {arg1}, {arg2}"
    return f"{resultado} = {arg1} {op} {arg2}"


def lineas_tac(cuadruplas):
    return [f"{numero:02d}. {instruccion_tac(cuadrupla)}" for numero, cuadrupla in enumerate(cuadruplas, start=1)]


def tabla_cuadruplas(cuadruplas, titulo="REPRESENTACION INTERMEDIA - CUADRUPLAS"):
    lineas = [titulo, "-" * 76,
              f"{'N°':<5}{'OPERADOR':<15}{'ARGUMENTO 1':<18}{'ARGUMENTO 2':<18}{'RESULTADO':<15}", "-" * 76]
    for numero, (op, arg1, arg2, resultado) in enumerate(cuadruplas, start=1):
        lineas.append(f"{numero:<5}{op:<15}{arg1 or '—':<17} {arg2 or '—':<17} {resultado or '—':<15}")
    return lineas
