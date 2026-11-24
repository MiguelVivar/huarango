"""Programas generados al azar: el original y el optimizado deben producir exactamente la misma salida.

Cada programa se ejecuta con el intérprete del AST, la máquina de cuádruplas (originales y optimizadas)
y el bytecode de las optimizadas. Si alguna técnica cambiara un resultado (p. ej. 7.0 por 7), falla aquí.
"""
import random

import pytest

from huarango.controladores.compilacion import ejecutar_codigo

VARIABLES = ('a', 'b', 'c', 'x')
CONSTANTES = ('0', '1', '2', '3', '0.0', '1.0', '2.5', '-1.5', '-0.0', '7')
DIVISORES = ('1', '2', '3', '1.0', '2.5', '-1.5', '7')
OPERADORES = ('+', '-', '*', '/', '//', '%')
COMPARADORES = ('==', '!=', '<', '>', '<=', '>=')


def expresion(azar, profundidad=0):
    if profundidad > 2 or azar.random() < 0.3:
        return azar.choice(VARIABLES + CONSTANTES)
    if azar.random() < 0.1:
        return f"-({expresion(azar, profundidad + 1)})"
    operador = azar.choice(OPERADORES)
    if operador in ('/', '//', '%') and azar.random() < 0.85:
        # casi siempre un divisor constante distinto de 0, para que la mayoría de programas termine
        return f"({expresion(azar, profundidad + 1)} {operador} {azar.choice(DIVISORES)})"
    return f"({expresion(azar, profundidad + 1)} {operador} {expresion(azar, profundidad + 1)})"


def condicion(azar):
    return f"{expresion(azar, 1)} {azar.choice(COMPARADORES)} {expresion(azar, 1)}"


def sentencias(azar, cantidad, profundidad=0):
    lineas = []
    for _ in range(cantidad):
        tipo = azar.random()
        if tipo < 0.45:
            lineas.append(f"{azar.choice(VARIABLES)} = {expresion(azar)};")
        elif tipo < 0.7:
            lineas.append(f"imprimir({expresion(azar)});")
        elif tipo < 0.85 and profundidad < 2:
            si = ' '.join(sentencias(azar, 2, profundidad + 1))
            sino = ' '.join(sentencias(azar, 2, profundidad + 1))
            lineas.append(f"SI ({condicion(azar)}) {{ {si} }} SINO {{ {sino} }}")
        elif profundidad < 2:
            vueltas = azar.randint(0, 3)
            cuerpo = ' '.join(sentencias(azar, 2, profundidad + 1))
            contador = f"i{profundidad}"
            lineas.append(f"{contador} = 0; MIENTRAS ({contador} < {vueltas}) {{ {cuerpo} "
                          f"{contador} = {contador} + 1; }}")
    return lineas


def programa(semilla):
    azar = random.Random(semilla)
    inicio = [f"{v} = {azar.choice(CONSTANTES)};" for v in VARIABLES]
    final = [f"imprimir({v});" for v in VARIABLES]
    return 'INICIO\n' + '\n'.join(inicio + sentencias(azar, 6) + final) + '\nFIN'


@pytest.mark.parametrize('semilla', range(250))
def test_original_y_optimizado_dan_la_misma_salida(semilla):
    respuesta = ejecutar_codigo(programa(semilla))
    if not respuesta['exito']:
        # División entre cero u otro error de ejecución: el programa original tampoco termina.
        assert respuesta['diagnosticos'][0]['categoria'] in ('ejecucion', 'limite')
        return
    comparacion = respuesta['comparacion']
    assert comparacion['original']['salida'] == respuesta['salida']
    assert comparacion['optimizado']['salida'] == respuesta['salida']
    assert comparacion['bytecode']['salida'] == respuesta['salida']
    assert comparacion['iguales'] is True
    resumen = respuesta['optimizacion']['resumen']
    assert resumen['optimizadas'] <= resumen['originales']


def test_la_mayoria_de_programas_al_azar_si_terminan():
    exitos = sum(ejecutar_codigo(programa(semilla))['exito'] for semilla in range(250))
    assert exitos > 150
