"""El AST al estilo de la Sesión 6: clases con __init__, nodos creados por las reglas y print_ast en texto."""
import inspect

import pytest

from huarango.controladores.compilacion import ejecutar_codigo
from huarango.modelos import arbol
from huarango.modelos.parser import analizar, lexemas


def parsear(codigo):
    lista, errores = lexemas(codigo)
    assert errores == []
    resultado = analizar(codigo, lista)
    assert resultado.errores == []
    return resultado.programa


@pytest.mark.parametrize('clase, parametros', [
    (arbol.Programa, ['sentencias']),
    (arbol.Asignacion, ['variable', 'expresion']),
    (arbol.Imprimir, ['expresion']),
    (arbol.Registrar, ['argumentos']),
    (arbol.SentenciaSi, ['condicion', 'cuerpo_si', 'cuerpo_sino']),
    (arbol.SentenciaMientras, ['condicion', 'cuerpo']),
    (arbol.Numero, ['valor']),
    (arbol.Cadena, ['valor']),
    (arbol.Variable, ['nombre']),
    (arbol.OperacionBinaria, ['izquierda', 'operador', 'derecha']),
    (arbol.OperacionUnaria, ['operador', 'operando']),
    (arbol.Comparacion, ['izquierda', 'operador', 'derecha']),
    (arbol.LlamadaFuncion, ['nombre', 'argumentos']),
])
def test_cada_nodo_es_una_clase_con_init_propio(clase, parametros):
    assert '__init__' in vars(clase)
    assert not hasattr(clase, '__dataclass_fields__')
    assert list(inspect.signature(clase).parameters) == parametros


def test_el_si_sin_sino_tiene_cuerpo_sino_none():
    nodo = arbol.SentenciaSi(arbol.Numero(1), [])
    assert nodo.cuerpo_sino is None


def test_el_parser_construye_los_nodos_del_ejemplo_de_clase():
    asignacion = parsear('INICIO\nx = 3 + 4 * 2;\nFIN').sentencias[0]
    assert isinstance(asignacion, arbol.Asignacion)
    assert isinstance(asignacion.variable, arbol.Variable) and asignacion.variable.nombre == 'x'
    suma = asignacion.expresion
    assert isinstance(suma, arbol.OperacionBinaria) and suma.operador == '+'
    assert isinstance(suma.izquierda, arbol.Numero) and suma.izquierda.valor == 3
    producto = suma.derecha
    assert isinstance(producto, arbol.OperacionBinaria) and producto.operador == '*'
    assert (producto.izquierda.valor, producto.derecha.valor) == (4, 2)


def test_los_parentesis_no_crean_nodo():
    expresion = parsear('INICIO\nx = (3 + 4) * 2;\nFIN').sentencias[0].expresion
    assert expresion.operador == '*'
    assert isinstance(expresion.izquierda, arbol.OperacionBinaria) and expresion.izquierda.operador == '+'


def test_negativo_y_raiz():
    negativo, raiz = (s.expresion for s in parsear('INICIO\nimprimir(-5);\nimprimir(raiz(16));\nFIN').sentencias)
    assert isinstance(negativo, arbol.OperacionUnaria) and negativo.operador == '-'
    assert negativo.operando.valor == 5
    assert isinstance(raiz, arbol.LlamadaFuncion) and raiz.nombre == 'raiz'
    assert [a.valor for a in raiz.argumentos] == [16]


def test_cada_nodo_guarda_su_linea_y_columna():
    si = parsear('INICIO\nx = 1;\n  SI (x > 0) {\n    imprimir(x);\n  }\nFIN').sentencias[1]
    assert (si.linea, si.columna) == (3, 3)
    assert (si.condicion.linea, si.condicion.columna) == (3, 9)
    imprimir = si.cuerpo_si[0]
    assert (imprimir.linea, imprimir.columna) == (4, 5)
    assert (imprimir.expresion.linea, imprimir.expresion.columna) == (4, 14)


def test_print_ast_como_en_la_sesion_6():
    respuesta = ejecutar_codigo('INICIO\nx = 3 + 4 * 2;\nFIN')
    assert respuesta['arbol_texto'] == """ÁRBOL DE SINTAXIS ABSTRACTA:
Programa
  Asignacion
    Variable(x)
    OperacionBinaria(+)
      Numero(3)
      OperacionBinaria(*)
        Numero(4)
        Numero(2)"""


def test_print_ast_de_control_y_funciones():
    codigo = ('INICIO\nSI (1 < 2) { imprimir(-raiz(4.0)); } SINO { registrar("a", 1, 2.5); }\n'
              'MIENTRAS (0 == 1) { }\nFIN')
    assert ejecutar_codigo(codigo)['arbol_texto'].splitlines()[1:] == [
        'Programa',
        '  SentenciaSi',
        '    Comparacion(<)',
        '      Numero(1)',
        '      Numero(2)',
        '    cuerpo_si:',
        '      Imprimir',
        '        OperacionUnaria(-)',
        '          LlamadaFuncion(raiz)',
        '            Numero(4.0)',
        '    cuerpo_sino:',
        '      Registrar',
        '        Cadena("a")',
        '        Numero(1)',
        '        Numero(2.5)',
        '  SentenciaMientras',
        '    Comparacion(==)',
        '      Numero(0)',
        '      Numero(1)',
        '    cuerpo:',
    ]


def test_sin_arbol_en_texto_si_falla_la_sintaxis():
    assert ejecutar_codigo('INICIO\nx = 1\nFIN')['arbol_texto'] is None
