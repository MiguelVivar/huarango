import time
from dataclasses import asdict, fields

from compilador import arbol
from compilador.errores import LIMITE, Diagnostico, ErrorCompilador, calcular_columna
from compilador.interprete import Interprete, Limites, tipo_de
from compilador.lexer import nuevo_lexer
from compilador.parser import analizar

MAX_CARACTERES = 20_000


def tokenizar(texto):
    lexer = nuevo_lexer()
    lexer.input(texto)
    encontrados = []
    while True:
        tok = lexer.token()
        if not tok:
            break
        encontrados.append({
            'tipo': tok.type,
            'valor': tok.value,
            'linea': tok.lineno,
            'columna': calcular_columna(texto, tok.lexpos),
        })
    return encontrados, lexer.errores


def ejecutar_codigo(texto, limites=None):
    inicio = time.perf_counter()
    respuesta = {'exito': False, 'etapa': 'lexico', 'salida': [], 'registros': [], 'variables': {}, 'tokens': [],
                 'arbol': None, 'diagnosticos': []}

    if len(texto) > MAX_CARACTERES:
        respuesta['diagnosticos'] = [Diagnostico(LIMITE, f"El programa supera {MAX_CARACTERES} caracteres", 1, 1)]
        return terminar(respuesta, inicio)

    respuesta['tokens'], errores_lexicos = tokenizar(texto)
    if errores_lexicos:
        respuesta['diagnosticos'] = errores_lexicos
        return terminar(respuesta, inicio)

    interprete = Interprete(limites or Limites())
    try:
        respuesta['etapa'] = 'sintactico'
        programa = analizar(texto, nuevo_lexer())
        respuesta['arbol'] = serializar(programa)
        respuesta['etapa'] = 'ejecucion'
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
