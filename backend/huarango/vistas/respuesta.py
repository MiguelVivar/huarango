"""Vista: la forma JSON con la que el compilador le responde al editor.

Convierte los objetos del modelo (tokens de PLY, nodos del AST, diagnósticos) en diccionarios.
No decide nada del análisis: solo da forma a lo que el controlador le entrega.
"""
import time
from dataclasses import asdict, fields

from huarango.modelos import arbol
from huarango.modelos.errores import calcular_columna
from huarango.modelos.interprete import tipo_de


def respuesta_vacia():
    """El contrato de /api/ejecutar con todos sus campos, antes de analizar nada."""
    return {'exito': False, 'etapa': 'lexico', 'salida': [], 'registros': [], 'variables': {}, 'tokens': [],
            'simbolos': [], 'arbol': None, 'traza': None, 'derivacion': None, 'diagnosticos': []}


def token(texto, tok):
    """Un LexToken de PLY como fila de la tabla de tokens (con columna calculada desde lexpos)."""
    return {'tipo': tok.type, 'valor': tok.value, 'linea': tok.lineno, 'columna': calcular_columna(texto, tok.lexpos)}


def nodo(valor):
    """El AST como diccionarios, para que el editor dibuje el árbol y el diagrama de flujo."""
    if isinstance(valor, arbol.Nodo):
        resultado = {'tipo': type(valor).__name__}
        for campo in fields(valor):
            resultado[campo.name] = nodo(getattr(valor, campo.name))
        return resultado
    if isinstance(valor, list):
        return [nodo(v) for v in valor]
    return valor


def variables(valores):
    """Las variables al terminar la ejecución, con su tipo en Huarango."""
    return {nombre: {'tipo': tipo_de(valor), 'valor': valor} for nombre, valor in valores.items()}


def terminar(respuesta, inicio):
    """Cierra la respuesta: diagnósticos como diccionarios y duración total en milisegundos."""
    respuesta['diagnosticos'] = [asdict(d) for d in respuesta['diagnosticos']]
    respuesta['duracion_ms'] = round((time.perf_counter() - inicio) * 1000, 2)
    return respuesta
