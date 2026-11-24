"""Generación de Python Bytecode (Sesión 10) a partir de las cuádruplas optimizadas.

Restricción de la guía: este generador no recibe el AST ni las cuádruplas originales; su única
entrada es la lista de cuádruplas que devuelve OptimizadorTAC.optimizar().

Python no tiene GOTO: cada bloque básico (lo que empieza en una etiqueta) es un caso de un
despacho `while etiqueta != 'FIN'`, y un salto es asignar la etiqueta destino y volver al while.
"""
import dis
import io
import keyword
import sys
import time

from huarango.modelos import operaciones
from huarango.modelos.intermedio import ARITMETICOS, RELACIONALES
from huarango.modelos.operaciones import ErrorOperacion, formatear

OPERADORES_PYTHON = {'^': '**'}
NOMBRES_DEL_ENTORNO = ('etiqueta', 'imprimir', 'registrar', 'raiz', 'limitar', 'potencia')
INICIO, FIN = 'INICIO', 'FIN'


class ErrorBytecode(Exception):
    pass


class GeneradorPythonBytecode:
    """
    Traduce las cuadruplas optimizadas a codigo fuente Python equivalente
    y utiliza compile() para obtener un objeto de codigo ejecutable.
    """

    def __init__(self):
        self.nombres = {}

    # 1. NOMBRES: una variable de Huarango llamada `if` o `etiqueta` no puede usarse tal cual en Python
    def nombre_python(self, nombre):
        return self.nombres.get(nombre, nombre)

    def preparar_nombres(self, cuadruplas):
        usados = set()
        for op, arg1, arg2, destino in cuadruplas:
            for valor in (arg1, arg2) if op not in ('GOTO', 'LABEL', 'CALL') else ():
                if es_nombre(valor):
                    usados.add(valor)
            if op not in ('GOTO', 'LABEL', 'IF_FALSE') and es_nombre(destino):
                usados.add(destino)
        self.nombres = {}
        for nombre in sorted(usados):
            if keyword.iskeyword(nombre) or nombre in NOMBRES_DEL_ENTORNO or nombre.startswith('__'):
                nuevo = 'v' + nombre if nombre.startswith('__') else nombre + '_'
                while nuevo in usados or nuevo in self.nombres.values():
                    nuevo += '_'
                self.nombres[nombre] = nuevo

    def operando(self, valor):
        """Un argumento de cuádrupla escrito como expresión Python."""
        if es_nombre(valor):
            return self.nombre_python(valor)
        if valor.startswith('-'):
            # (-5) ** 2 no es lo mismo que -5 ** 2 en Python
            return f"({valor})"
        return valor

    # 2. INSTRUCCIONES
    def traducir(self, cuadrupla, parametros):
        op, arg1, arg2, destino = cuadrupla
        if op == '=':
            return [f"{self.nombre_python(destino)} = {self.operando(arg1)}"]
        if op == '^':
            return [f"{self.nombre_python(destino)} = potencia({self.operando(arg1)}, {self.operando(arg2)})"]
        if op in ARITMETICOS or op in RELACIONALES:
            operador = OPERADORES_PYTHON.get(op, op)
            expresion = f"{self.operando(arg1)} {operador} {self.operando(arg2)}"
            if op in ('+', '-', '*'):
                expresion = f"limitar({expresion})"
            return [f"{self.nombre_python(destino)} = {expresion}"]
        if op == 'NEG':
            return [f"{self.nombre_python(destino)} = -{self.operando(arg1)}"]
        if op == 'RAIZ':
            return [f"{self.nombre_python(destino)} = raiz({self.operando(arg1)})"]
        if op == 'PRINT':
            return [f"imprimir({self.operando(arg1)})"]
        if op == 'PARAM':
            parametros.append(self.operando(arg1))
            return []
        if op == 'CALL':
            cantidad = int(arg2)
            argumentos = parametros[len(parametros) - cantidad:]
            del parametros[len(parametros) - cantidad:]
            return [f"{arg1}({', '.join(argumentos)})"]
        raise TypeError(f"Cuádrupla no reconocida al generar Python: {op}")

    def dividir_en_bloques(self, cuadruplas):
        """Bloques básicos: el primero es INICIO y cada LABEL abre uno nuevo."""
        bloques = [(INICIO, [])]
        for cuadrupla in cuadruplas:
            if cuadrupla[0] == 'LABEL':
                bloques.append((cuadrupla[3], []))
            else:
                bloques[-1][1].append(cuadrupla)
        return bloques

    # 3. PROGRAMA
    def generar_codigo_fuente(self, cuadruplas_optimizadas):
        """Genera el programa Python equivalente a partir de las cuadruplas optimizadas."""
        self.preparar_nombres(cuadruplas_optimizadas)
        lineas = ["# Codigo Python generado automaticamente desde las cuadruplas optimizadas"]
        bloques = self.dividir_en_bloques(cuadruplas_optimizadas)
        parametros = []

        # Sin etiquetas no hay saltos: el programa es una secuencia de instrucciones.
        if len(bloques) == 1:
            for cuadrupla in bloques[0][1]:
                lineas.extend(self.traducir(cuadrupla, parametros))
            return "\n".join(lineas) + "\n"

        lineas.append(f"etiqueta = '{INICIO}'")
        lineas.append(f"while etiqueta != '{FIN}':")
        for numero, (nombre, instrucciones) in enumerate(bloques):
            palabra = 'if' if numero == 0 else 'elif'
            lineas.append(f"    {palabra} etiqueta == '{nombre}':")
            cuerpo = []
            termina_en_salto = False
            for cuadrupla in instrucciones:
                op, arg1, _arg2, destino = cuadrupla
                termina_en_salto = False
                if op == 'GOTO':
                    cuerpo += [f"etiqueta = '{destino}'", "continue"]
                    termina_en_salto = True
                elif op == 'IF_FALSE':
                    cuerpo += [f"if not {self.operando(arg1)}:", f"    etiqueta = '{destino}'", "    continue"]
                else:
                    cuerpo += self.traducir(cuadrupla, parametros)
            if termina_en_salto:
                cuerpo.pop()  # el `continue` final sobra: el while vuelve a despachar igual
            else:
                siguiente = bloques[numero + 1][0] if numero + 1 < len(bloques) else FIN
                cuerpo.append(f"etiqueta = '{siguiente}'")
            lineas.extend("        " + linea for linea in cuerpo)
        return "\n".join(lineas) + "\n"

    def generar_objeto_codigo(self, codigo_python):
        """
        Compila el codigo Python y devuelve un objeto CodeType.
        mode='exec' permite compilar un programa con varias sentencias.
        """
        return compile(codigo_python, filename="<programa_generado_desde_cuadruplas>", mode="exec")


# 4. VISUALIZACIÓN CON EL MÓDULO dis
def desensamblar(objeto_codigo):
    """El texto de dis.dis(): el desensamblador oficial de Python."""
    salida = io.StringIO()
    dis.dis(objeto_codigo, file=salida)
    return salida.getvalue()


def instrucciones_bytecode(objeto_codigo):
    """Las instrucciones como registros estructurados: offset, opcode, argumento y detalle."""
    filas = []
    for instruccion in dis.get_instructions(objeto_codigo):
        linea = getattr(instruccion, 'line_number', None)
        if linea is None and instruccion.positions is not None:
            linea = instruccion.positions.lineno
        filas.append({
            'offset': instruccion.offset,
            'linea': linea,
            'opcode': instruccion.opname,
            'argumento': instruccion.arg,
            'detalle': instruccion.argrepr or '',
        })
    return filas


# 5. EJECUCIÓN DEL OBJETO DE CÓDIGO
class EntornoEjecucion:
    """Las funciones que el código generado llama (imprimir, registrar, raiz) y su salida."""

    def __init__(self, max_lineas=500, max_registros=500):
        self.salida = []
        self.registros = []
        self.max_lineas = max_lineas
        self.max_registros = max_registros

    def imprimir(self, valor):
        if len(self.salida) >= self.max_lineas:
            raise ErrorBytecode(f"Se superó el límite de {self.max_lineas} líneas de salida")
        self.salida.append(formatear(valor))

    def registrar(self, *valores):
        if len(self.registros) >= self.max_registros:
            raise ErrorBytecode(f"Se superó el límite de {self.max_registros} registros")
        self.registros.append(operaciones.validar_registro(list(valores)))

    def espacio_de_nombres(self):
        return {'__builtins__': {}, 'imprimir': self.imprimir, 'registrar': self.registrar,
                'raiz': operaciones.raiz, 'limitar': operaciones.validar_tamano, 'potencia': operaciones.potencia}


def ejecutar_bytecode(objeto_codigo, nombres=None, max_lineas_python=5_000_000, max_segundos=5.0,
                      max_lineas_salida=500, max_registros=500):
    """
    Ejecuta el objeto de codigo en un espacio de nombres independiente.
    Un vigilante (sys.settrace) corta la ejecución si pasa de cierto número de líneas o segundos.
    """
    entorno = EntornoEjecucion(max_lineas_salida, max_registros)
    espacio = entorno.espacio_de_nombres()
    contador = {'lineas': 0}
    inicio = time.monotonic()

    def vigilar(marco, evento, _argumento):
        if marco.f_code is not objeto_codigo:
            return None
        if evento == 'line':
            contador['lineas'] += 1
            if contador['lineas'] > max_lineas_python or time.monotonic() - inicio > max_segundos:
                raise ErrorBytecode("La ejecución del bytecode superó su límite de pasos o de tiempo")
        return vigilar

    anterior = sys.gettrace()
    error = None
    sys.settrace(vigilar)
    try:
        exec(objeto_codigo, espacio)
    except ErrorBytecode as excepcion:
        error = str(excepcion)
    except ErrorOperacion as excepcion:
        error = excepcion.mensaje
    except (ArithmeticError, NameError, TypeError, ValueError) as excepcion:
        error = f"{type(excepcion).__name__}: {excepcion}"
    finally:
        sys.settrace(anterior)

    originales = {python: huarango for huarango, python in (nombres or {}).items()}
    variables = {}
    for nombre, valor in espacio.items():
        if nombre.startswith('__') or nombre in NOMBRES_DEL_ENTORNO:
            continue
        variables[originales.get(nombre, nombre)] = valor
    return {
        'salida': entorno.salida,
        'registros': entorno.registros,
        'variables': variables,
        'lineas_ejecutadas': contador['lineas'],
        'error': error,
    }


def es_nombre(valor):
    if not valor or valor in ('True', 'False') or valor.startswith('"'):
        return False
    return valor[0].isalpha() or valor[0] == '_'
