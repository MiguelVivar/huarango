"""True y False son identificadores válidos, no constantes lógicas del código fuente."""
import pytest
from fastapi.testclient import TestClient

from huarango.controladores.compilacion import ejecutar_codigo
from huarango.modelos.intermedio import GeneradorTAC
from huarango.modelos.parser import analizar, lexemas
from huarango.modelos.semantico import AnalizadorSemantico
from main import app

CASOS = [
    pytest.param('True = 7; False = 4; imprimir(True); imprimir(False); imprimir(True + False);',
                 ['7', '4', '11'], {'True': 7, 'False': 4}, id='numeros'),
    pytest.param('True = 0; False = 3; MIENTRAS (True < False) { imprimir(True); True = True + 1; } '
                 'imprimir(False);', ['0', '1', '2', '3'], {'True': 3, 'False': 3}, id='bucle-True'),
    pytest.param('False = 0; True = 2; MIENTRAS (False < True) { False = False + 1; imprimir(False); }',
                 ['1', '2'], {'False': 2, 'True': 2}, id='bucle-False'),
    pytest.param('True = 7; False = 4; variable_True = 10; variable_True_1 = 20; '
                 'variable_False = 30; variable_False_1 = 40; '
                 'imprimir(True); imprimir(False); imprimir(variable_True); imprimir(variable_True_1); '
                 'imprimir(variable_False); imprimir(variable_False_1);',
                 ['7', '4', '10', '20', '30', '40'],
                 {'True': 7, 'False': 4, 'variable_True': 10, 'variable_True_1': 20,
                  'variable_False': 30, 'variable_False_1': 40}, id='alias-ocupados'),
    pytest.param('True = "False"; False = "True"; imprimir(True); imprimir(False); '
                 'imprimir("True False variable_True variable_False"); '
                 'SI (True == "False") { registrar(False, 20, 15.5); }',
                 ['False', 'True', 'True False variable_True variable_False'],
                 {'True': 'False', 'False': 'True'}, id='cadenas-y-registros'),
]


def comprobar_resultado(respuesta, salida, variables):
    assert respuesta['exito'] is True, respuesta['diagnosticos']
    assert respuesta['salida'] == salida
    assert {nombre: dato['valor'] for nombre, dato in respuesta['variables'].items()} == variables
    assert {simbolo['nombre'] for simbolo in respuesta['semantico']['simbolos']} == set(variables)
    comparacion = respuesta['comparacion']
    for etapa in ('original', 'optimizado', 'bytecode'):
        assert comparacion[etapa]['error'] is None
        assert comparacion[etapa]['salida'] == salida
        assert comparacion[etapa]['registros'] == respuesta['registros']
    assert comparacion['iguales'] is True


@pytest.mark.parametrize('sentencias,salida,variables', CASOS)
def test_identificadores_booleanos_conservan_resultados(sentencias, salida, variables):
    respuesta = ejecutar_codigo('INICIO\n' + sentencias + '\nFIN')
    comprobar_resultado(respuesta, salida, variables)


@pytest.mark.parametrize('sentencias,salida,variables', CASOS)
def test_api_acepta_identificadores_booleanos_sin_error_500(sentencias, salida, variables):
    with TestClient(app, raise_server_exceptions=False) as cliente:
        respuesta = cliente.post('/api/ejecutar', json={'codigo': 'INICIO\n' + sentencias + '\nFIN'})
    assert respuesta.status_code == 200, respuesta.text
    comprobar_resultado(respuesta.json(), salida, variables)


def test_alias_deterministas_con_tipos_y_sin_modificar_el_ast():
    texto = 'INICIO\nTrue = 7; False = 4; variable_True = 2; variable_True_1 = 3; imprimir(True + False);\nFIN'
    lista, errores = lexemas(texto)
    assert not errores
    ast = analizar(texto, lista, False).programa
    analizador = AnalizadorSemantico().analizar(ast)
    assert not analizador.errores
    generador = GeneradorTAC(analizador.tabla.simbolos)
    codigo = generador.generar_programa(ast)
    assert codigo[0] == ('=', '7', '', 'variable_True_2')
    assert codigo[1] == ('=', '4', '', 'variable_False')
    assert codigo[2:4] == [('=', '2', '', 'variable_True'), ('=', '3', '', 'variable_True_1')]
    assert codigo[4] == ('+', 'variable_True_2', 'variable_False', 't1')
    assert generador.nombres_ir == {'True': 'variable_True_2', 'False': 'variable_False'}
    assert generador.tipos['variable_True_2'] == 'entero'
    assert generador.tipos['variable_False'] == 'entero'
    assert 'True' not in generador.tipos and 'False' not in generador.tipos
    assert ast.sentencias[0].variable.nombre == 'True'
    assert ast.sentencias[1].variable.nombre == 'False'
    otro = GeneradorTAC(reversed(list(analizador.tabla.simbolos)))
    assert otro.generar_programa(ast) == codigo
    assert otro.nombres_ir == generador.nombres_ir
