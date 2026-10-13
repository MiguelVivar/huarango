import math
import time
from dataclasses import dataclass, field

from huarango.modelos import arbol
from huarango.modelos.errores import EJECUCION, LIMITE, SEMANTICO, Diagnostico, ErrorCompilador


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


def tipo_de(valor):
    if isinstance(valor, str):
        return 'cadena'
    if isinstance(valor, int):
        return 'entero'
    return 'decimal'


def formatear(valor):
    if isinstance(valor, float):
        texto = f"{valor:.10g}"
        return texto if any(c in texto for c in '.einf') else texto + '.0'
    return str(valor)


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

    # 2. EXPRESIONES
    def evaluar(self, nodo):
        if isinstance(nodo, (arbol.Numero, arbol.Cadena)):
            return nodo.valor
        if isinstance(nodo, arbol.Variable):
            if nodo.nombre not in self.resultado.variables:
                self.error(nodo, f"La variable '{nodo.nombre}' se usa antes de asignarle un valor")
            return self.resultado.variables[nodo.nombre]
        if isinstance(nodo, arbol.OperacionUnaria):
            return -self.numero(nodo.operando, 'cambiar de signo')
        if isinstance(nodo, arbol.LlamadaFuncion):
            valor = self.numero(nodo.argumentos[0], 'sacar raíz')
            if valor < 0:
                self.error(nodo, f"No existe la raíz de un número negativo ({formatear(valor)})", EJECUCION)
            return math.sqrt(valor)
        if isinstance(nodo, arbol.Comparacion):
            return self.comparar(nodo)
        return self.operar(nodo)

    def numero(self, nodo, accion):
        valor = self.evaluar(nodo)
        if isinstance(valor, str):
            self.error(nodo, f"No se puede {accion} a un texto (\"{valor}\")")
        return valor

    def operar(self, nodo):
        izquierda = self.evaluar(nodo.izquierda)
        derecha = self.evaluar(nodo.derecha)
        operador = nodo.operador
        if isinstance(izquierda, str) or isinstance(derecha, str):
            self.error(nodo, f"El operador '{operador}' solo trabaja con números, no con texto")
        if operador == '+':
            return self.validar_tamano(nodo, izquierda + derecha)
        if operador == '-':
            return self.validar_tamano(nodo, izquierda - derecha)
        if operador == '*':
            return self.validar_tamano(nodo, izquierda * derecha)
        if operador == '/':
            if derecha == 0:
                self.error(nodo, "División entre cero", EJECUCION)
            return izquierda / derecha
        if operador in ('//', '%'):
            if derecha == 0:
                nombre = 'División entera' if operador == '//' else 'Residuo de una división'
                self.error(nodo, f"{nombre} entre cero", EJECUCION)
            return izquierda // derecha if operador == '//' else izquierda % derecha
        return self.potencia(nodo, izquierda, derecha)

    def potencia(self, nodo, base, exponente):
        if base == 0 and exponente < 0:
            self.error(nodo, "No se puede elevar 0 a un exponente negativo", EJECUCION)
        if base < 0 and isinstance(exponente, float) and not exponente.is_integer():
            self.error(nodo, "Un número negativo no se puede elevar a un exponente decimal", EJECUCION)
        if isinstance(base, int) and isinstance(exponente, int) and exponente >= 0:
            if abs(base) > 1 and exponente * math.log10(abs(base)) > self.limites.max_digitos_entero:
                self.error(nodo, "El resultado de la potencia es demasiado grande", LIMITE)
            return base ** exponente
        try:
            return float(base) ** float(exponente)
        except OverflowError:
            self.error(nodo, "El resultado de la potencia es demasiado grande", LIMITE)

    def validar_tamano(self, nodo, valor):
        if isinstance(valor, int) and len(str(abs(valor))) > self.limites.max_digitos_entero:
            self.error(nodo, "El número es demasiado grande", LIMITE)
        if isinstance(valor, float) and math.isinf(valor):
            self.error(nodo, "El número es demasiado grande", LIMITE)
        return valor

    def comparar(self, nodo):
        izquierda = self.evaluar(nodo.izquierda)
        derecha = self.evaluar(nodo.derecha)
        if isinstance(izquierda, str) != isinstance(derecha, str):
            self.error(nodo, f"No se puede comparar {tipo_de(izquierda)} con {tipo_de(derecha)}")
        if isinstance(izquierda, str) and nodo.operador not in ('==', '!='):
            self.error(nodo, f"Los textos solo se comparan con '==' o '!=', no con '{nodo.operador}'")
        return {
            '==': izquierda == derecha,
            '!=': izquierda != derecha,
            '>': izquierda > derecha,
            '<': izquierda < derecha,
            '>=': izquierda >= derecha,
            '<=': izquierda <= derecha,
        }[nodo.operador]
