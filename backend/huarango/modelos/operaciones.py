"""Las operaciones de Huarango sin nodos: las comparten el intérprete, el optimizador y la máquina de cuádruplas.

Así el plegado de constantes calcula exactamente lo mismo que calcularía el programa al ejecutarse.
"""
import math

from huarango.modelos.errores import EJECUCION, LIMITE, SEMANTICO

MAX_DIGITOS_ENTERO = 100


class ErrorOperacion(Exception):
    def __init__(self, mensaje, categoria):
        super().__init__(mensaje)
        self.mensaje = mensaje
        self.categoria = categoria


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


def aritmetica(operador, izquierda, derecha, max_digitos=MAX_DIGITOS_ENTERO):
    if isinstance(izquierda, str) or isinstance(derecha, str):
        raise ErrorOperacion(f"El operador '{operador}' solo trabaja con números, no con texto", SEMANTICO)
    if operador == '+':
        return validar_tamano(izquierda + derecha, max_digitos)
    if operador == '-':
        return validar_tamano(izquierda - derecha, max_digitos)
    if operador == '*':
        return validar_tamano(izquierda * derecha, max_digitos)
    if operador == '/':
        if derecha == 0:
            raise ErrorOperacion("División entre cero", EJECUCION)
        return izquierda / derecha
    if operador in ('//', '%'):
        if derecha == 0:
            nombre = 'División entera' if operador == '//' else 'Residuo de una división'
            raise ErrorOperacion(f"{nombre} entre cero", EJECUCION)
        return izquierda // derecha if operador == '//' else izquierda % derecha
    return potencia(izquierda, derecha, max_digitos)


def potencia(base, exponente, max_digitos=MAX_DIGITOS_ENTERO):
    if base == 0 and exponente < 0:
        raise ErrorOperacion("No se puede elevar 0 a un exponente negativo", EJECUCION)
    if base < 0 and isinstance(exponente, float) and not exponente.is_integer():
        raise ErrorOperacion("Un número negativo no se puede elevar a un exponente decimal", EJECUCION)
    if isinstance(base, int) and isinstance(exponente, int) and exponente >= 0:
        if abs(base) > 1 and exponente * math.log10(abs(base)) > max_digitos:
            raise ErrorOperacion("El resultado de la potencia es demasiado grande", LIMITE)
        return base ** exponente
    try:
        return float(base) ** float(exponente)
    except OverflowError:
        raise ErrorOperacion("El resultado de la potencia es demasiado grande", LIMITE) from None


def validar_tamano(valor, max_digitos=MAX_DIGITOS_ENTERO):
    if isinstance(valor, int) and len(str(abs(valor))) > max_digitos:
        raise ErrorOperacion("El número es demasiado grande", LIMITE)
    if isinstance(valor, float) and math.isinf(valor):
        raise ErrorOperacion("El número es demasiado grande", LIMITE)
    return valor


def negativo(valor):
    if isinstance(valor, str):
        raise ErrorOperacion(f"No se puede cambiar de signo a un texto (\"{valor}\")", SEMANTICO)
    return -valor


def raiz(valor):
    if isinstance(valor, str):
        raise ErrorOperacion(f"No se puede sacar raíz a un texto (\"{valor}\")", SEMANTICO)
    if valor < 0:
        raise ErrorOperacion(f"No existe la raíz de un número negativo ({formatear(valor)})", EJECUCION)
    return math.sqrt(valor)


def comparar(operador, izquierda, derecha):
    if isinstance(izquierda, str) != isinstance(derecha, str):
        raise ErrorOperacion(f"No se puede comparar {tipo_de(izquierda)} con {tipo_de(derecha)}", SEMANTICO)
    if isinstance(izquierda, str) and operador not in ('==', '!='):
        raise ErrorOperacion(f"Los textos solo se comparan con '==' o '!=', no con '{operador}'", SEMANTICO)
    return {
        '==': izquierda == derecha,
        '!=': izquierda != derecha,
        '>': izquierda > derecha,
        '<': izquierda < derecha,
        '>=': izquierda >= derecha,
        '<=': izquierda <= derecha,
    }[operador]


def validar_registro(valores):
    """Los argumentos de registrar(...): cadena, entero y decimal, sin convertir uno en otro."""
    esperados = ('cadena', 'entero', 'decimal')
    if len(valores) != len(esperados):
        raise ErrorOperacion(f"registrar(...) recibe exactamente 3 argumentos (cadena, entero, decimal); "
                             f"se recibieron {len(valores)}", SEMANTICO)
    for posicion, (valor, esperado) in enumerate(zip(valores, esperados, strict=True), start=1):
        if tipo_de(valor) != esperado:
            raise ErrorOperacion(f"El argumento {posicion} de registrar(...) debe ser {esperado}, "
                                 f"pero es {tipo_de(valor)} ({formatear(valor)})", SEMANTICO)
    return {'cadena': valores[0], 'entero': valores[1], 'decimal': valores[2]}
