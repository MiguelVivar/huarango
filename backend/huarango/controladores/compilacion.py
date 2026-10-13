"""Controlador de la compilación: lleva el programa por las fases del modelo y arma la respuesta con la vista.

léxico (lexer.py, PLY lex) → sintáctico (parser.py, PLY yacc) → ejecución (interprete.py)

Si una fase falla, se detiene ahí y devuelve lo que ya tenía (tokens, traza, salida parcial).
"""
import time

from huarango.configuracion import MAX_CARACTERES
from huarango.modelos.errores import LIMITE, SINTACTICO, Diagnostico, ErrorCompilador
from huarango.modelos.interprete import Interprete, Limites
from huarango.modelos.parser import analizar, lexemas
from huarango.modelos.simbolos import tabla_de_simbolos
from huarango.vistas import respuesta as vista


def tokenizar(texto):
    """Solo la fase léxica: los tokens como filas y los errores léxicos."""
    lista, errores = lexemas(texto)
    return [vista.token(texto, tok) for tok in lista], errores


def ejecutar_codigo(texto, limites=None, trazar=False):
    inicio = time.perf_counter()
    respuesta = vista.respuesta_vacia()

    if len(texto) > MAX_CARACTERES:
        respuesta['diagnosticos'] = [Diagnostico(LIMITE, f"El programa supera {MAX_CARACTERES} caracteres", 1, 1)]
        return vista.terminar(respuesta, inicio)

    # 1. Análisis léxico
    lista, errores_lexicos = lexemas(texto)
    respuesta['tokens'] = [vista.token(texto, tok) for tok in lista]
    respuesta['simbolos'] = tabla_de_simbolos(respuesta['tokens'])
    if errores_lexicos:
        respuesta['diagnosticos'] = errores_lexicos
        return vista.terminar(respuesta, inicio)

    # 2. Análisis sintáctico
    respuesta['etapa'] = 'sintactico'
    sintactico = analizar(texto, lista, trazar)
    respuesta['traza'] = sintactico.traza
    respuesta['derivacion'] = sintactico.derivacion
    if sintactico.errores or sintactico.programa is None:
        respuesta['diagnosticos'] = sintactico.errores or [
            Diagnostico(SINTACTICO, "El programa no sigue la gramática del lenguaje", 1, 1)]
        return vista.terminar(respuesta, inicio)

    # 3. Ejecución (incluye los errores semánticos)
    programa = sintactico.programa
    respuesta['arbol'] = vista.nodo(programa)
    respuesta['arbol_texto'] = vista.arbol_texto(programa)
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
    respuesta['variables'] = vista.variables(interprete.resultado.variables)
    return vista.terminar(respuesta, inicio)
