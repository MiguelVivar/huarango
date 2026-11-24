"""Regresiones de la revisión: conservar fallos además de resultados correctos."""
import pytest

from huarango.controladores.compilacion import ejecutar_codigo
from huarango.modelos.bytecode import GeneradorPythonBytecode, ejecutar_bytecode
from huarango.modelos.maquina import ErrorMaquina, MaquinaCuadruplas
from huarango.modelos.optimizador import OptimizadorTAC


def programa(cuerpo):
    return 'INICIO\n' + cuerpo + '\nFIN'


def ejecutar_ir(respuesta, campo):
    maquina = MaquinaCuadruplas(respuesta[campo]['cuadruplas'])
    try:
        maquina.ejecutar()
        error = None
    except ErrorMaquina as exc:
        error = str(exc)
    return maquina.salida, error


def bytecode_ir(respuesta):
    generador = GeneradorPythonBytecode()
    fuente = generador.generar_codigo_fuente(respuesta['optimizacion']['cuadruplas'])
    return ejecutar_bytecode(generador.generar_objeto_codigo(fuente), generador.nombres)


def test_resta_de_cero_negativo_conserva_signo():
    r = ejecutar_codigo(programa('x = -0.0; i = 0; MIENTRAS (i < 1) { imprimir(x - (-0.0)); i = i + 1; }'))
    assert r['salida'] == ['0.0']
    assert r['comparacion']['optimizado']['salida'] == ['0.0']
    assert r['comparacion']['bytecode']['salida'] == ['0.0']
    assert r['comparacion']['iguales']


@pytest.mark.parametrize('expresion', ['(10 ^ 99) * 10', '(10 ^ 99) + (10 ^ 100)', '(10 ^ 99) - (-(10 ^ 100))'])
def test_dce_conserva_error_de_tamano(expresion):
    r = ejecutar_codigo(programa(f'x = {expresion}; imprimir("ok");'))
    assert not r['exito']
    original = ejecutar_ir(r, 'intermedio')
    assert original[0] == [] and original[1] is not None
    assert ejecutar_ir(r, 'optimizacion') == original
    bc = bytecode_ir(r)
    assert bc['salida'] == [] and bc['error'] == original[1]


@pytest.mark.parametrize('expresion', ['x + 1', 'x', 'x * 0', '0 * x', '-x', 'x / 2'])
def test_optimizacion_no_suprime_lecturas_sin_valor(expresion):
    r = ejecutar_codigo(programa(f'SI (1 > 2) {{ x = 1; }} y = {expresion}; imprimir("ok");'))
    assert not r['exito']
    original = ejecutar_ir(r, 'intermedio')
    assert original[0] == [] and original[1] is not None
    assert ejecutar_ir(r, 'optimizacion') == original
    bc = bytecode_ir(r)
    assert bc['salida'] == [] and bc['error'] is not None


def test_dce_no_elimina_multiplicacion_desconocida_potencialmente_fallida():
    codigo = [('*', 'x', '10', 't1'), ('PRINT', '"ok"', '', '')]
    assert OptimizadorTAC(codigo).optimizar() == codigo


@pytest.mark.parametrize('operacion', ['x + 0', 'x - 0', 'x * 1', '1 * x'])
def test_identidades_no_ocultan_limite_de_un_valor_grande(operacion):
    r = ejecutar_codigo(programa(f'x = 10 ^ 100; i = 0; MIENTRAS (i < 1) {{ y = {operacion}; '
                                'i = i + 1; } imprimir("ok");'))
    assert not r['exito']
    original = ejecutar_ir(r, 'intermedio')
    assert original[1] is not None
    assert ejecutar_ir(r, 'optimizacion') == original
    bc = bytecode_ir(r)
    assert bc['salida'] == [] and bc['error'] == original[1]


@pytest.mark.parametrize('expresion', ['9 ^ 999', '0 ^ (-1)', '(-4) ^ 0.5'])
def test_bytecode_conserva_errores_de_potencia(expresion):
    r = ejecutar_codigo(programa(f'x = {expresion}; imprimir("ok");'))
    assert not r['exito']
    original = ejecutar_ir(r, 'intermedio')
    assert original[1] is not None
    bc = bytecode_ir(r)
    assert bc['salida'] == [] and bc['error'] == original[1]


def test_dce_cuenta_la_lectura_de_la_condicion():
    codigo = [('=', 'True', '', 't1'), ('IF_FALSE', 't1', '', 'L1'),
              ('PRINT', '"ok"', '', ''), ('LABEL', '', '', 'L1')]
    optimizador = OptimizadorTAC(codigo)
    resultado = optimizador.eliminar_codigo_muerto(codigo)
    assert resultado == codigo
    assert MaquinaCuadruplas(resultado).ejecutar().salida == ['ok']


def test_resumen_desglosa_simplificaciones_de_saltos():
    r = ejecutar_codigo(programa('i = 1; MIENTRAS (i < 3) { SI (1 > 2) { imprimir(i); } i = i + 1; }'))
    s = r['optimizacion']['resumen']
    assert s['simplificaciones_saltos'] == 1
    assert s['simplificadas'] == s['plegadas'] + s['simplificaciones_algebraicas'] + s['simplificaciones_saltos']
