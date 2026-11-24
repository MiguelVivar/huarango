import time
from dataclasses import dataclass, field

from huarango.modelos import arbol, operaciones
from huarango.modelos.errores import LIMITE, SEMANTICO, Diagnostico, ErrorCompilador
from huarango.modelos.operaciones import ErrorOperacion, formatear, tipo_de  # noqa: F401  (las usa la vista)


@dataclass(frozen=True)
class Limites:
    max_pasos: int = 100_000
    max_segundos: float = 2.0
    max_lineas_salida: int = 500
    max_registros: int = 500
    max_digitos_entero: int = 100


@dataclass
class Resultado:
    salida: list = field(default_factory=list)
    registros: list = field(default_factory=list)
    variables: dict = field(default_factory=dict)


class Interprete:
    def __init__(self, limites=None):
        self.limites = limites or Limites()
        self.resultado = Resultado()
        self.pasos = 0
        self.inicio = 0.0

    def ejecutar(self, programa):
        self.inicio = time.monotonic()
        self.bloque(programa.sentencias)
        return self.resultado

    def error(self, nodo, mensaje, categoria=SEMANTICO):
        raise ErrorCompilador(Diagnostico(categoria, mensaje, nodo.linea, nodo.columna))

    def contar_paso(self, nodo):
        self.pasos += 1
        if self.pasos > self.limites.max_pasos:
            self.error(nodo, f"Se superó el límite de {self.limites.max_pasos} pasos: "
                             "¿un MIENTRAS que nunca deja de repetirse?", LIMITE)
        if time.monotonic() - self.inicio > self.limites.max_segundos:
            self.error(nodo, f"La ejecución superó {self.limites.max_segundos} segundos", LIMITE)

    # 1. SENTENCIAS
    def bloque(self, sentencias):
        for sentencia in sentencias:
            self.contar_paso(sentencia)
            self.ejecutar_sentencia(sentencia)

    def ejecutar_sentencia(self, nodo):
        if isinstance(nodo, arbol.Asignacion):
            self.ejecutar_asignacion(nodo)
        elif isinstance(nodo, arbol.Imprimir):
            self.ejecutar_imprimir(nodo)
        elif isinstance(nodo, arbol.Registrar):
            self.ejecutar_registrar(nodo)
        elif isinstance(nodo, arbol.SentenciaSi):
            self.ejecutar_si(nodo)
        elif isinstance(nodo, arbol.SentenciaMientras):
            self.ejecutar_mientras(nodo)

    def ejecutar_asignacion(self, nodo):
        self.resultado.variables[nodo.variable.nombre] = self.evaluar(nodo.expresion)

    def ejecutar_imprimir(self, nodo):
        valor = self.evaluar(nodo.expresion)
        if len(self.resultado.salida) >= self.limites.max_lineas_salida:
            self.error(nodo, f"Se superó el límite de {self.limites.max_lineas_salida} líneas de salida", LIMITE)
        self.resultado.salida.append(formatear(valor))

    def ejecutar_registrar(self, nodo):
        esperados = ('cadena', 'entero', 'decimal')
        if len(nodo.argumentos) != len(esperados):
            self.error(nodo, f"registrar(...) recibe exactamente 3 argumentos (cadena, entero, decimal); "
                             f"se recibieron {len(nodo.argumentos)}")
        valores = []
        for posicion, (argumento, esperado) in enumerate(zip(nodo.argumentos, esperados, strict=True), start=1):
            valor = self.evaluar(argumento)
            if tipo_de(valor) != esperado:
                self.error(argumento, f"El argumento {posicion} de registrar(...) debe ser {esperado}, "
                                      f"pero es {tipo_de(valor)} ({formatear(valor)})")
            valores.append(valor)
        if len(self.resultado.registros) >= self.limites.max_registros:
            self.error(nodo, f"Se superó el límite de {self.limites.max_registros} registros", LIMITE)
        self.resultado.registros.append({'cadena': valores[0], 'entero': valores[1], 'decimal': valores[2]})

    def ejecutar_si(self, nodo):
        if self.evaluar(nodo.condicion):
            self.bloque(nodo.cuerpo_si)
        elif nodo.cuerpo_sino is not None:
            self.bloque(nodo.cuerpo_sino)

    def ejecutar_mientras(self, nodo):
        while self.evaluar(nodo.condicion):
            self.contar_paso(nodo)
            self.bloque(nodo.cuerpo)

    # 2. EXPRESIONES (el cálculo está en operaciones.py; aquí solo se ubica el error en su nodo)
    def evaluar(self, nodo):
        if isinstance(nodo, (arbol.Numero, arbol.Cadena)):
            return nodo.valor
        if isinstance(nodo, arbol.Variable):
            if nodo.nombre not in self.resultado.variables:
                self.error(nodo, f"La variable '{nodo.nombre}' se usa antes de asignarle un valor")
            return self.resultado.variables[nodo.nombre]
        if isinstance(nodo, arbol.OperacionUnaria):
            return self.calcular(nodo.operando, operaciones.negativo, self.evaluar(nodo.operando))
        if isinstance(nodo, arbol.LlamadaFuncion):
            argumento = nodo.argumentos[0]
            valor = self.evaluar(argumento)
            # El texto se señala en el argumento; la raíz de un negativo, en la llamada.
            return self.calcular(argumento if isinstance(valor, str) else nodo, operaciones.raiz, valor)
        izquierda = self.evaluar(nodo.izquierda)
        derecha = self.evaluar(nodo.derecha)
        if isinstance(nodo, arbol.Comparacion):
            return self.calcular(nodo, operaciones.comparar, nodo.operador, izquierda, derecha)
        return self.calcular(nodo, operaciones.aritmetica, nodo.operador, izquierda, derecha,
                             self.limites.max_digitos_entero)

    def calcular(self, nodo, operacion, *argumentos):
        try:
            return operacion(*argumentos)
        except ErrorOperacion as error:
            self.error(nodo, error.mensaje, error.categoria)
