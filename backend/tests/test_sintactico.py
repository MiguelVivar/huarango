import json
from pathlib import Path

import pytest

from huarango.controladores.compilacion import ejecutar_codigo
from huarango.modelos.gramatica import describir
from huarango.modelos.parser import MAX_ERRORES, MAX_TOKENS_TRAZA, PRODUCCIONES


def diagnosticos(codigo):
    respuesta = ejecutar_codigo(codigo)
    assert not respuesta['exito']
    assert respuesta['arbol'] is None
    return [(d['linea'], d['columna'], d['mensaje']) for d in respuesta['diagnosticos']]


# 1. LA GRAMÁTICA
def test_gramatica_sin_conflictos():
    descripcion = describir()
    assert descripcion['conflictos'] == {'desplazamiento_reduccion': 0, 'reduccion_reduccion': 0}
    assert descripcion['conflictos_resueltos_por_precedencia'] > 0
    assert descripcion['estados'] > 50


def test_gramatica_exportada_al_frontend_esta_al_dia():
    exportada = Path(__file__).resolve().parents[2] / 'frontend' / 'src' / 'lib' / 'gramatica.json'
    if not exportada.exists():
        pytest.skip('El frontend no está junto al backend (por ejemplo, dentro de Docker)')
    assert json.loads(exportada.read_text(encoding='utf-8')) == json.loads(json.dumps(describir())), \
        'Ejecuta: uv run python exportar_gramatica.py'


# 2. RECUPERACIÓN DE ERRORES
def test_reporta_varios_errores_en_una_pasada():
    errores = diagnosticos('INICIO\nimprimir(1)\nimprimir(2)\nx = ;\nFIN')
    assert [(linea, columna) for linea, columna, _ in errores] == [(2, 12), (3, 12), (4, 5)]
    assert "';'" in errores[0][2] and "';'" in errores[1][2]


def test_recupera_dentro_de_la_condicion():
    errores = diagnosticos('INICIO\nSI (x > ) { imprimir(1); }\ny = 2\nFIN')
    assert [linea for linea, _, _ in errores] == [2, 3]


def test_recupera_dentro_de_un_bloque():
    errores = diagnosticos('INICIO\nMIENTRAS (i < 3) {\n    i = ;\n    imprimir(i)\n}\nFIN')
    assert [linea for linea, _, _ in errores] == [3, 4]


def test_insertar_parentesis_que_falta():
    errores = diagnosticos('INICIO\nimprimir(2;\nz = (1 + 2;\nFIN')
    assert [(linea, "')'" in mensaje) for linea, _, mensaje in errores] == [(2, True), (3, True)]


@pytest.mark.parametrize('codigo, pista', [
    ('imprimir(1);\nFIN', 'Falta INICIO'),
    ('INICIO\nx = 1;\nFIN\nimprimir(2);', 'Después de FIN'),
    ('INICIO\n} x = 1;\nFIN', "Sobra esta '}'"),
    ('INICIO\nimprimir(1));\nFIN', "Sobra este ')'"),
    ('INICIO\nSI (1 == 1) {\n    imprimir(1);\n', "Falta cerrar el bloque con '}'"),
])
def test_pistas_de_errores_frecuentes(codigo, pista):
    assert pista in diagnosticos(codigo)[0][2]


def test_maximo_de_errores():
    errores = diagnosticos('INICIO\n' + 'x = ;\n' * 30 + 'FIN')
    assert len(errores) == MAX_ERRORES


def test_un_programa_correcto_despues_de_un_error_no_cambia():
    assert ejecutar_codigo('INICIO\nx = 1;\nimprimir(x);\nFIN')['salida'] == ['1']


# 3. TRAZA LALR Y ÁRBOL DE DERIVACIÓN
def trazar(codigo):
    return ejecutar_codigo(codigo, trazar=True)


def hojas(nodo):
    if nodo['terminal']:
        return [] if nodo['simbolo'] == 'ε' else [nodo['simbolo']]
    return [simbolo for hijo in nodo['hijos'] for simbolo in hojas(hijo)]


def test_traza_desplaza_reduce_y_acepta():
    pasos = trazar('INICIO\nx = 1 + 2;\nFIN')['traza']['pasos']
    entrada = ['INICIO', 'IDENTIFICADOR', 'ASIGNACION', 'ENTERO', 'SUMA']
    assert pasos[0] == {'estado': 0, 'estados': [0], 'simbolos': [], 'entrada': entrada, 'accion': 'desplazar',
                        'ir_a': pasos[1]['estado']}
    assert pasos[-1]['accion'] == 'aceptar' and pasos[-1]['simbolos'] == ['programa']
    assert pasos[-1]['entrada'] == ['$end']
    reducciones = [p['regla'] for p in pasos if p['accion'] == 'reducir']
    reglas = {datos['numero']: datos for datos in PRODUCCIONES.values()}
    assert reglas[reducciones[-1]]['izquierda'] == 'programa'
    # La pila de símbolos siempre tiene un elemento menos que la de estados (el estado 0 no tiene símbolo).
    assert all(len(p['estados']) == len(p['simbolos']) + 1 for p in pasos)


def test_cantidad_de_desplazamientos_igual_a_tokens():
    respuesta = trazar('INICIO\nSI (1 == 1) { imprimir("si"); } SINO { imprimir("no"); }\nFIN')
    desplazamientos = [p for p in respuesta['traza']['pasos'] if p['accion'] == 'desplazar']
    assert len(desplazamientos) == len(respuesta['tokens'])


def test_arbol_de_derivacion_produce_la_entrada():
    respuesta = trazar('INICIO\nx = (2 + 3) * 4;\nMIENTRAS (x > 0) { x = x - 1; }\nFIN')
    derivacion = respuesta['derivacion']
    assert derivacion['simbolo'] == 'programa' and derivacion['regla'] == 1
    assert hojas(derivacion) == [t['tipo'] for t in respuesta['tokens']]


def test_derivacion_marca_las_producciones_vacias():
    derivacion = trazar('INICIO\nFIN')['derivacion']
    sentencias = derivacion['hijos'][1]
    assert sentencias['simbolo'] == 'sentencias'
    assert sentencias['hijos'][0]['simbolo'] == 'vacio'
    assert sentencias['hijos'][0]['hijos'][0]['simbolo'] == 'ε'


def test_traza_con_error_y_sin_derivacion():
    respuesta = trazar('INICIO\nx = ;\nFIN')
    assert 'error' in [p['accion'] for p in respuesta['traza']['pasos']]
    assert respuesta['derivacion'] is None


def test_traza_no_se_calcula_por_defecto():
    respuesta = ejecutar_codigo('INICIO\nFIN')
    assert respuesta['traza'] is None and respuesta['derivacion'] is None


def test_traza_limitada_a_programas_cortos():
    respuesta = trazar('INICIO\n' + 'x = 1;\n' * (MAX_TOKENS_TRAZA // 4 + 1) + 'FIN')
    assert respuesta['exito']
    assert respuesta['traza']['completa'] is False and respuesta['traza']['pasos'] == []
    assert respuesta['derivacion'] is None
