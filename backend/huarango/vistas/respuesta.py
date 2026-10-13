"""Vista: la forma JSON con la que el compilador le responde al editor.

Convierte los objetos del modelo (tokens de PLY, nodos del AST, diagnósticos) en diccionarios.
No decide nada del análisis: solo da forma a lo que el controlador le entrega.
"""
import json
import time
from dataclasses import asdict

from huarango.modelos import arbol
from huarango.modelos.errores import calcular_columna
from huarango.modelos.interprete import formatear, tipo_de


def respuesta_vacia():
    """El contrato de /api/ejecutar con todos sus campos, antes de analizar nada."""
    return {'exito': False, 'etapa': 'lexico', 'salida': [], 'registros': [], 'variables': {}, 'tokens': [],
            'simbolos': [], 'arbol': None, 'arbol_texto': None, 'traza': None, 'derivacion': None, 'diagnosticos': []}


def token(texto, tok):
    """Un LexToken de PLY como fila de la tabla de tokens (con columna calculada desde lexpos)."""
    return {'tipo': tok.type, 'valor': tok.value, 'linea': tok.lineno, 'columna': calcular_columna(texto, tok.lexpos)}


def nodo(valor):
    """El AST como diccionarios, para que el editor dibuje el árbol y el diagrama de flujo."""
    if isinstance(valor, arbol.Nodo):
        resultado = {'tipo': type(valor).__name__, 'linea': valor.linea, 'columna': valor.columna}
        for campo, hijo in vars(valor).items():
            if campo not in resultado:
                resultado[campo] = nodo(hijo)
        return resultado
    if isinstance(valor, list):
        return [nodo(v) for v in valor]
    return valor


def arbol_texto(programa):
    """El AST como texto indentado, igual que print_ast de la Sesión 6."""
    lineas = ['ÁRBOL DE SINTAXIS ABSTRACTA:']
    recorrer(programa, lineas)
    return '\n'.join(lineas)


def recorrer(nodo, lineas, indent=0):
    space = '  ' * indent
    if isinstance(nodo, arbol.Programa):
        lineas.append(space + 'Programa')
        for sentencia in nodo.sentencias:
            recorrer(sentencia, lineas, indent + 1)
    elif isinstance(nodo, arbol.Asignacion):
        lineas.append(space + 'Asignacion')
        recorrer(nodo.variable, lineas, indent + 1)
        recorrer(nodo.expresion, lineas, indent + 1)
    elif isinstance(nodo, arbol.Imprimir):
        lineas.append(space + 'Imprimir')
        recorrer(nodo.expresion, lineas, indent + 1)
    elif isinstance(nodo, arbol.Registrar):
        lineas.append(space + 'Registrar')
        for argumento in nodo.argumentos:
            recorrer(argumento, lineas, indent + 1)
    elif isinstance(nodo, arbol.SentenciaSi):
        lineas.append(space + 'SentenciaSi')
        recorrer(nodo.condicion, lineas, indent + 1)
        recorrer_cuerpo('cuerpo_si', nodo.cuerpo_si, lineas, indent + 1)
        if nodo.cuerpo_sino is not None:
            recorrer_cuerpo('cuerpo_sino', nodo.cuerpo_sino, lineas, indent + 1)
    elif isinstance(nodo, arbol.SentenciaMientras):
        lineas.append(space + 'SentenciaMientras')
        recorrer(nodo.condicion, lineas, indent + 1)
        recorrer_cuerpo('cuerpo', nodo.cuerpo, lineas, indent + 1)
    elif isinstance(nodo, arbol.Numero):
        lineas.append(space + f"Numero({formatear(nodo.valor)})")
    elif isinstance(nodo, arbol.Cadena):
        lineas.append(space + f"Cadena({json.dumps(nodo.valor, ensure_ascii=False)})")
    elif isinstance(nodo, arbol.Variable):
        lineas.append(space + f"Variable({nodo.nombre})")
    elif isinstance(nodo, (arbol.OperacionBinaria, arbol.Comparacion)):
        lineas.append(space + f"{type(nodo).__name__}({nodo.operador})")
        recorrer(nodo.izquierda, lineas, indent + 1)
        recorrer(nodo.derecha, lineas, indent + 1)
    elif isinstance(nodo, arbol.OperacionUnaria):
        lineas.append(space + f"OperacionUnaria({nodo.operador})")
        recorrer(nodo.operando, lineas, indent + 1)
    elif isinstance(nodo, arbol.LlamadaFuncion):
        lineas.append(space + f"LlamadaFuncion({nodo.nombre})")
        for argumento in nodo.argumentos:
            recorrer(argumento, lineas, indent + 1)


def recorrer_cuerpo(nombre, sentencias, lineas, indent):
    """Las listas de sentencias no son nodos: se muestran con el nombre del atributo que las guarda."""
    lineas.append('  ' * indent + nombre + ':')
    for sentencia in sentencias:
        recorrer(sentencia, lineas, indent + 1)


def variables(valores):
    """Las variables al terminar la ejecución, con su tipo en Huarango."""
    return {nombre: {'tipo': tipo_de(valor), 'valor': valor} for nombre, valor in valores.items()}


def terminar(respuesta, inicio):
    """Cierra la respuesta: diagnósticos como diccionarios y duración total en milisegundos."""
    respuesta['diagnosticos'] = [asdict(d) for d in respuesta['diagnosticos']]
    respuesta['duracion_ms'] = round((time.perf_counter() - inicio) * 1000, 2)
    return respuesta
