import time
from dataclasses import asdict, fields

from compilador import arbol
from compilador.errores import LIMITE, SINTACTICO, Diagnostico, ErrorCompilador, calcular_columna
from compilador.interprete import Interprete, Limites, tipo_de
from compilador.parser import analizar, lexemas

MAX_CARACTERES = 20_000


def tokenizar(texto):
    lista, errores = lexemas(texto)
    return [a_diccionario(texto, tok) for tok in lista], errores


def a_diccionario(texto, tok):
    return {'tipo': tok.type, 'valor': tok.value, 'linea': tok.lineno, 'columna': calcular_columna(texto, tok.lexpos)}


def tabla_de_simbolos(encontrados):
    """Tabla de símbolos del análisis léxico: cada identificador distinto, dónde aparece primero y cuántas veces."""
    tabla = {}
    for tok in encontrados:
        if tok['tipo'] != 'IDENTIFICADOR':
            continue
        entrada = tabla.setdefault(tok['valor'], {
            'nombre': tok['valor'], 'linea': tok['linea'], 'columna': tok['columna'], 'apariciones': 0, 'lineas': [],
        })
        entrada['apariciones'] += 1
        if tok['linea'] not in entrada['lineas']:
            entrada['lineas'].append(tok['linea'])
    return list(tabla.values())


def ejecutar_codigo(texto, limites=None, trazar=False):
    inicio = time.perf_counter()
    respuesta = {'exito': False, 'etapa': 'lexico', 'salida': [], 'registros': [], 'variables': {}, 'tokens': [],
                 'simbolos': [], 'arbol': None, 'traza': None, 'derivacion': None, 'diagnosticos': []}

    if len(texto) > MAX_CARACTERES:
        respuesta['diagnosticos'] = [Diagnostico(LIMITE, f"El programa supera {MAX_CARACTERES} caracteres", 1, 1)]
        return terminar(respuesta, inicio)

    lista, errores_lexicos = lexemas(texto)
    respuesta['tokens'] = [a_diccionario(texto, tok) for tok in lista]
    respuesta['simbolos'] = tabla_de_simbolos(respuesta['tokens'])
    if errores_lexicos:
        respuesta['diagnosticos'] = errores_lexicos
        return terminar(respuesta, inicio)

    respuesta['etapa'] = 'sintactico'
    sintactico = analizar(texto, lista, trazar)
    respuesta['traza'] = sintactico.traza
    respuesta['derivacion'] = sintactico.derivacion
    if sintactico.errores or sintactico.programa is None:
        respuesta['diagnosticos'] = sintactico.errores or [
            Diagnostico(SINTACTICO, "El programa no sigue la gramática del lenguaje", 1, 1)]
        return terminar(respuesta, inicio)

    programa = sintactico.programa
    respuesta['arbol'] = serializar(programa)
    respuesta['etapa'] = 'ejecucion'
    interprete = Interprete(limites or Limites())
    try:
        interprete.ejecutar(programa)
        respuesta['exito'] = True
    except ErrorCompilador as error:
        respuesta['diagnosticos'] = [error.diagnostico]
    except RecursionError:
        respuesta['diagnosticos'] = [Diagnostico(LIMITE, "El programa tiene demasiados niveles anidados", 1, 1)]

    respuesta['salida'] = interprete.resultado.salida
    respuesta['registros'] = interprete.resultado.registros
    respuesta['variables'] = {
        nombre: {'tipo': tipo_de(valor), 'valor': valor} for nombre, valor in interprete.resultado.variables.items()
    }
    return terminar(respuesta, inicio)


def serializar(valor):
    """Convierte el AST en diccionarios para que el editor dibuje el árbol y el diagrama de flujo."""
    if isinstance(valor, arbol.Nodo):
        nodo = {'tipo': type(valor).__name__}
        for campo in fields(valor):
            nodo[campo.name] = serializar(getattr(valor, campo.name))
        return nodo
    if isinstance(valor, list):
        return [serializar(v) for v in valor]
    return valor


def terminar(respuesta, inicio):
    respuesta['diagnosticos'] = [asdict(d) for d in respuesta['diagnosticos']]
    respuesta['duracion_ms'] = round((time.perf_counter() - inicio) * 1000, 2)
    return respuesta
