"""Controlador de la compilación: lleva el programa por las fases del modelo y arma la respuesta con la vista.

léxico (lexer.py) → sintáctico (parser.py) → semántico (semantico.py) → código de tres direcciones
(intermedio.py) → optimización (optimizador.py) → Python Bytecode (bytecode.py) → ejecución

Si una fase falla, se detiene ahí y devuelve lo que ya tenía (tokens, AST, tabla de símbolos, salida parcial).
"""
import time

from huarango.configuracion import MAX_CARACTERES
from huarango.modelos.bytecode import GeneradorPythonBytecode, ejecutar_bytecode
from huarango.modelos.errores import LIMITE, SINTACTICO, Diagnostico, ErrorCompilador
from huarango.modelos.intermedio import GeneradorTAC
from huarango.modelos.interprete import Interprete, Limites
from huarango.modelos.maquina import ErrorMaquina, MaquinaCuadruplas
from huarango.modelos.optimizador import OptimizadorTAC
from huarango.modelos.parser import analizar, lexemas
from huarango.modelos.semantico import AnalizadorSemantico
from huarango.modelos.simbolos import tabla_de_simbolos
from huarango.vistas import respuesta as vista


def tokenizar(texto):
    """Solo la fase léxica: los tokens como filas y los errores léxicos."""
    lista, errores = lexemas(texto)
    return [vista.token(texto, tok) for tok in lista], errores


def ejecutar_codigo(texto, limites=None, trazar=False):
    inicio = time.perf_counter()
    limites = limites or Limites()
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
    programa = sintactico.programa
    respuesta['arbol'] = vista.nodo(programa)
    respuesta['arbol_texto'] = vista.arbol_texto(programa)

    try:
        # 3. Análisis semántico: tabla de símbolos, tipos y variables sin valor, antes de ejecutar nada
        respuesta['etapa'] = 'semantico'
        analizador = AnalizadorSemantico().analizar(programa)
        respuesta['semantico'] = vista.semantico(analizador, programa)
        if analizador.errores:
            respuesta['diagnosticos'] = analizador.errores
            return vista.terminar(respuesta, inicio)

        # 4. Representación intermedia: código de tres direcciones y cuádruplas
        respuesta['etapa'] = 'intermedio'
        generador = GeneradorTAC(nombres_usados=analizador.tabla.simbolos)
        cuadruplas = generador.generar_programa(programa)
        respuesta['intermedio'] = vista.intermedio(cuadruplas, generador.tipos)

        # 5. Optimización: un módulo aparte que recibe las cuádruplas y devuelve otras nuevas
        respuesta['etapa'] = 'optimizacion'
        optimizador = OptimizadorTAC(cuadruplas, generador.tipos)
        optimizadas = optimizador.optimizar()
        respuesta['optimizacion'] = vista.optimizacion(optimizador)

        # 6. Python Bytecode: su única entrada son las cuádruplas optimizadas
        respuesta['etapa'] = 'bytecode'
        generador_bytecode = GeneradorPythonBytecode()
        codigo_python = generador_bytecode.generar_codigo_fuente(optimizadas)
        objeto_codigo = generador_bytecode.generar_objeto_codigo(codigo_python)
        respuesta['bytecode'] = vista.bytecode(codigo_python, objeto_codigo)
    except RecursionError:
        respuesta['diagnosticos'] = [Diagnostico(LIMITE, "El programa tiene demasiados niveles anidados", 1, 1)]
        return vista.terminar(respuesta, inicio)

    # 7. Ejecución del programa original (intérprete del AST)
    respuesta['etapa'] = 'ejecucion'
    interprete = Interprete(limites)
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

    # 8. Comparación: el programa original y el optimizado deben producir el mismo resultado observable
    if respuesta['exito']:
        respuesta['comparacion'] = comparar_ejecuciones(
            interprete.resultado, cuadruplas, optimizadas, objeto_codigo, generador_bytecode.nombres, limites)
    return vista.terminar(respuesta, inicio)


def ejecutar_en_maquina(cuadruplas, limites):
    maquina = MaquinaCuadruplas(cuadruplas, max_instrucciones=limites.max_pasos * 20,
                                max_digitos=limites.max_digitos_entero)
    try:
        maquina.ejecutar()
        error = None
    except (ErrorMaquina, KeyError, RecursionError) as excepcion:
        error = str(excepcion)
    return {'salida': maquina.salida, 'registros': maquina.registros, 'instrucciones_ejecutadas': maquina.ejecutadas,
            'error': error}


def comparar_ejecuciones(resultado, cuadruplas, optimizadas, objeto_codigo, nombres, limites):
    original = ejecutar_en_maquina(cuadruplas, limites)
    optimizado = ejecutar_en_maquina(optimizadas, limites)
    python = ejecutar_bytecode(objeto_codigo, nombres, max_lineas_python=limites.max_pasos * 50,
                               max_segundos=limites.max_segundos * 2, max_lineas_salida=limites.max_lineas_salida,
                               max_registros=limites.max_registros)
    observable = (resultado.salida, resultado.registros)
    iguales = all((ejecucion['salida'], ejecucion['registros']) == observable and ejecucion['error'] is None
                  for ejecucion in (original, optimizado, python))
    ahorro = original['instrucciones_ejecutadas'] - optimizado['instrucciones_ejecutadas']
    return {
        'interprete': {'salida': resultado.salida, 'registros': resultado.registros},
        'original': original,
        'optimizado': optimizado,
        'bytecode': {**python, 'variables': vista.valores_python(python['variables'])},
        'iguales': iguales,
        'instrucciones_ahorradas': ahorro,
        'porcentaje_ejecucion': round(ahorro / original['instrucciones_ejecutadas'] * 100, 2)
        if original['instrucciones_ejecutadas'] else 0.0,
    }
