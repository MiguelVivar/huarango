"""Vista: la forma JSON con la que el compilador le responde al editor.

Convierte los objetos del modelo (tokens de PLY, nodos del AST, diagnósticos, cuádruplas,
bytecode) en diccionarios. No decide nada del análisis: solo da forma a lo que el controlador le entrega.
"""
import dis
import json
import platform
import time
from dataclasses import asdict

from huarango.modelos import arbol
from huarango.modelos.bytecode import desensamblar, instrucciones_bytecode
from huarango.modelos.errores import calcular_columna
from huarango.modelos.intermedio import lineas_tac
from huarango.modelos.interprete import formatear, tipo_de


def respuesta_vacia():
    """El contrato de /api/ejecutar con todos sus campos, antes de analizar nada."""
    return {'exito': False, 'etapa': 'lexico', 'salida': [], 'registros': [], 'variables': {}, 'tokens': [],
            'simbolos': [], 'arbol': None, 'arbol_texto': None, 'traza': None, 'derivacion': None,
            'semantico': None, 'intermedio': None, 'optimizacion': None, 'bytecode': None, 'comparacion': None,
            'diagnosticos': []}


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


def arbol_texto(programa, tipos=False):
    """El AST como texto indentado, igual que print_ast de la Sesión 6 (con tipos: el AST anotado)."""
    lineas = ['ÁRBOL DE SINTAXIS ABSTRACTA ANOTADO:' if tipos else 'ÁRBOL DE SINTAXIS ABSTRACTA:']
    recorrer(programa, lineas, 0, tipos)
    return '\n'.join(lineas)


def recorrer(nodo, lineas, indent=0, tipos=False):
    space = '  ' * indent

    def poner(texto):
        tipo = getattr(nodo, 'tipo_dato', None) if tipos else None
        lineas.append(space + texto + (f" : {tipo}" if tipo else ''))

    def hijo(valor):
        recorrer(valor, lineas, indent + 1, tipos)

    if isinstance(nodo, arbol.Programa):
        poner('Programa')
        for sentencia in nodo.sentencias:
            hijo(sentencia)
    elif isinstance(nodo, arbol.Asignacion):
        poner('Asignacion')
        hijo(nodo.variable)
        hijo(nodo.expresion)
    elif isinstance(nodo, arbol.Imprimir):
        poner('Imprimir')
        hijo(nodo.expresion)
    elif isinstance(nodo, arbol.Registrar):
        poner('Registrar')
        for argumento in nodo.argumentos:
            hijo(argumento)
    elif isinstance(nodo, arbol.SentenciaSi):
        poner('SentenciaSi')
        hijo(nodo.condicion)
        recorrer_cuerpo('cuerpo_si', nodo.cuerpo_si, lineas, indent + 1, tipos)
        if nodo.cuerpo_sino is not None:
            recorrer_cuerpo('cuerpo_sino', nodo.cuerpo_sino, lineas, indent + 1, tipos)
    elif isinstance(nodo, arbol.SentenciaMientras):
        poner('SentenciaMientras')
        hijo(nodo.condicion)
        recorrer_cuerpo('cuerpo', nodo.cuerpo, lineas, indent + 1, tipos)
    elif isinstance(nodo, arbol.Numero):
        poner(f"Numero({formatear(nodo.valor)})")
    elif isinstance(nodo, arbol.Cadena):
        poner(f"Cadena({json.dumps(nodo.valor, ensure_ascii=False)})")
    elif isinstance(nodo, arbol.Variable):
        poner(f"Variable({nodo.nombre})")
    elif isinstance(nodo, (arbol.OperacionBinaria, arbol.Comparacion)):
        poner(f"{type(nodo).__name__}({nodo.operador})")
        hijo(nodo.izquierda)
        hijo(nodo.derecha)
    elif isinstance(nodo, arbol.OperacionUnaria):
        poner(f"OperacionUnaria({nodo.operador})")
        hijo(nodo.operando)
    elif isinstance(nodo, arbol.LlamadaFuncion):
        poner(f"LlamadaFuncion({nodo.nombre})")
        for argumento in nodo.argumentos:
            hijo(argumento)


def recorrer_cuerpo(nombre, sentencias, lineas, indent, tipos=False):
    """Las listas de sentencias no son nodos: se muestran con el nombre del atributo que las guarda."""
    lineas.append('  ' * indent + nombre + ':')
    for sentencia in sentencias:
        recorrer(sentencia, lineas, indent + 1, tipos)


def variables(valores):
    """Las variables al terminar la ejecución, con su tipo en Huarango."""
    return {nombre: {'tipo': tipo_de(valor), 'valor': valor} for nombre, valor in valores.items()}


# FASES POSTERIORES AL ANÁLISIS SINTÁCTICO (2.º parcial)
def semantico(analizador, programa):
    return {
        'simbolos': analizador.tabla.filas(),
        'errores': [asdict(d) for d in analizador.errores],
        'advertencias': [asdict(d) for d in analizador.advertencias],
        'arbol_anotado': arbol_texto(programa, tipos=True),
    }


def cuadruplas(lista):
    return [list(cuadrupla) for cuadrupla in lista]


def intermedio(lista, tipos):
    temporales = sorted({c[3] for c in lista if c[3] in tipos and c[3].startswith('t') and c[3][1:].isdigit()},
                        key=lambda t: int(t[1:]))
    etiquetas = [c[3] for c in lista if c[0] == 'LABEL']
    return {'tac': lineas_tac(lista), 'cuadruplas': cuadruplas(lista), 'temporales': temporales,
            'etiquetas': etiquetas}


def optimizacion(optimizador):
    return {
        'etapas': [{**etapa, 'cuadruplas': cuadruplas(etapa['cuadruplas']), 'tac': lineas_tac(etapa['cuadruplas'])}
                   for etapa in optimizador.etapas],
        'cuadruplas': cuadruplas(optimizador.codigo_optimizado),
        'tac': lineas_tac(optimizador.codigo_optimizado),
        'resumen': optimizador.comparacion(),
    }


def bytecode(codigo_python, objeto_codigo):
    instrucciones = instrucciones_bytecode(objeto_codigo)
    return {
        'codigo_python': codigo_python,
        'desensamblado': desensamblar(objeto_codigo),
        'instrucciones': instrucciones,
        'informacion': dis.code_info(objeto_codigo),
        'version_python': platform.python_version(),
        'total_instrucciones': len(instrucciones),
    }


def valores_python(valores):
    """Variables del objeto de código: además de los tipos de Huarango, los temporales lógicos (t1 = a > b)."""
    return {nombre: {'tipo': 'logico' if isinstance(valor, bool) else tipo_de(valor), 'valor': valor}
            for nombre, valor in valores.items()}


def terminar(respuesta, inicio):
    """Cierra la respuesta: diagnósticos como diccionarios y duración total en milisegundos."""
    respuesta['diagnosticos'] = [asdict(d) for d in respuesta['diagnosticos']]
    respuesta['duracion_ms'] = round((time.perf_counter() - inicio) * 1000, 2)
    return respuesta
