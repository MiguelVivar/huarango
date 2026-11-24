"""Etapa 1: análisis semántico y tabla de símbolos (Sesión 8)."""
from pathlib import Path

import pytest

from huarango.controladores.compilacion import ejecutar_codigo

EJEMPLOS = Path(__file__).resolve().parent.parent.parent / 'ejemplos'


def programa(*lineas):
    return 'INICIO\n' + '\n'.join(lineas) + '\nFIN'


def semantico(*lineas):
    return ejecutar_codigo(programa(*lineas))['semantico']


def errores(*lineas):
    return [(d['linea'], d['columna'], d['mensaje']) for d in semantico(*lineas)['errores']]


def advertencias(*lineas):
    return [d['mensaje'] for d in semantico(*lineas)['advertencias']]


def test_consigna_sin_errores_y_con_su_tabla_de_simbolos():
    respuesta = ejecutar_codigo((EJEMPLOS / '01-aprobado.hua').read_text(encoding='utf-8'))
    tabla = {fila['nombre']: fila for fila in respuesta['semantico']['simbolos']}
    assert respuesta['semantico']['errores'] == [] and respuesta['semantico']['advertencias'] == []
    assert list(tabla) == ['continuar', 'nota1', 'nota2', 'parcial', 'final', 'promedio']
    assert tabla['promedio']['tipo'] == 'decimal' and tabla['nota1']['tipo'] == 'entero'
    assert tabla['continuar']['asignaciones'] == 2 and tabla['continuar']['lineas_asignacion'] == [3, 26]
    assert all(fila['estado'] == 'correcta' for fila in tabla.values())


def test_ast_anotado_con_tipos():
    anotado = semantico('x = 7 / 2;', 'imprimir(x);')['arbol_anotado']
    assert 'OperacionBinaria(/) : decimal' in anotado
    assert 'Numero(7) : entero' in anotado


def test_variable_no_declarada():
    assert errores('imprimir(y);') == [(2, 10, "La variable 'y' no está declarada: nunca se le asigna un valor")]


def test_variable_usada_antes_de_asignarle_un_valor():
    assert errores('imprimir(y);', 'y = 1;') == [(2, 10, "La variable 'y' se usa antes de asignarle un valor")]


def test_variable_asignada_en_una_sola_rama_es_advertencia():
    lineas = ('a = 1;', 'SI (a > 0) { b = 2; }', 'imprimir(b);')
    assert errores(*lineas) == []
    assert any("'b' podría usarse antes" in mensaje for mensaje in advertencias(*lineas))


def test_variable_asignada_en_las_dos_ramas_esta_inicializada():
    lineas = ('a = 1;', 'SI (a > 0) { b = 2; } SINO { b = 3; }', 'imprimir(b);')
    assert errores(*lineas) == [] and advertencias(*lineas) == []


def test_variable_asignada_mas_adelante_en_el_bucle_es_advertencia():
    lineas = ('i = 0;', 'MIENTRAS (i < 2) { SI (i > 0) { imprimir(x); } x = i; i = i + 1; }')
    assert errores(*lineas) == []
    assert any("'x' podría usarse antes" in mensaje for mensaje in advertencias(*lineas))


def test_asignacion_de_tipo_incompatible():
    assert errores('nombre = "Ana";', 'nombre = 20;', 'imprimir(nombre);') == [
        (3, 10, "La variable 'nombre' es de tipo cadena (línea 2) y no puede recibir un valor entero")]


def test_entero_y_decimal_son_compatibles():
    respuesta = ejecutar_codigo(programa('x = 1;', 'x = x + 0.5;', 'imprimir(x);'))
    assert respuesta['exito'] and respuesta['semantico']['errores'] == []
    assert respuesta['semantico']['simbolos'][0]['tipo'] == 'numero'


def test_tipo_de_la_variable_considera_todas_las_vueltas_del_bucle():
    # En la primera vuelta x es entero; desde la segunda es decimal.
    respuesta = ejecutar_codigo(programa('x = 1;', 'MIENTRAS (x < 3) { x = x + 0.5; }', 'imprimir(x);'))
    assert respuesta['semantico']['simbolos'][0]['tipo'] == 'numero'


@pytest.mark.parametrize('lineas, mensaje', [
    (('t = "a" * 2;', 'imprimir(t);'), "El operador '*' solo trabaja con números, no con texto"),
    (('t = -"a";', 'imprimir(t);'), "No se puede cambiar de signo a un texto"),
    (('t = raiz("a");', 'imprimir(t);'), "No se puede sacar raíz a un texto"),
    (('SI ("a" > "b") { imprimir(1); }',), "Los textos solo se comparan con '==' o '!=', no con '>'"),
    (('n = "Ana";', 'SI (n == 1) { imprimir(1); }'), "No se puede comparar cadena con entero"),
])
def test_operaciones_aritmeticas_y_relacionales(lineas, mensaje):
    assert [error[2] for error in errores(*lineas)] == [mensaje]


def test_registrar_aridad_y_tipos():
    assert [e[2] for e in errores('registrar("Ana", 20);')] == [
        "registrar(...) recibe exactamente 3 argumentos (cadena, entero, decimal); se recibieron 2"]
    assert [e[2] for e in errores('registrar("Ana", 1.5, 20);')] == [
        "El argumento 2 de registrar(...) debe ser entero, pero es decimal",
        "El argumento 3 de registrar(...) debe ser decimal, pero es entero"]


def test_condicion_constante_es_advertencia():
    assert advertencias('SI (1 > 2) { imprimir(1); }') == [
        "La condición del SI compara dos constantes y siempre es falsa: el bloque nunca se ejecuta"]
    assert 'el MIENTRAS no terminaría nunca' in advertencias('MIENTRAS (1 == 1) { imprimir(1); }')[0]


def test_variable_sin_uso_es_advertencia():
    lineas = ('auxiliar = 100 * 0;', 'imprimir(1);')
    assert advertencias(*lineas) == ["La variable 'auxiliar' recibe un valor pero nunca se usa"]
    assert semantico(*lineas)['simbolos'][0]['estado'] == 'sin uso'


def test_division_entre_cero_constante_avisa_y_falla_al_ejecutar():
    respuesta = ejecutar_codigo(programa('x = 1 / 0;'))
    assert any('constante 0' in d['mensaje'] for d in respuesta['semantico']['advertencias'])
    assert respuesta['diagnosticos'][0]['categoria'] == 'ejecucion'


def test_reporta_todos_los_errores_en_una_pasada_y_no_ejecuta():
    respuesta = ejecutar_codigo((EJEMPLOS / '13-errores-semanticos.hua').read_text(encoding='utf-8'))
    assert respuesta['etapa'] == 'semantico' and not respuesta['exito']
    assert [(d['linea'], d['columna']) for d in respuesta['diagnosticos']] == [
        (5, 10), (6, 14), (7, 10), (8, 10), (10, 12), (13, 19), (13, 25)]
    assert respuesta['intermedio'] is None and respuesta['bytecode'] is None and respuesta['salida'] == []


def test_estilo_de_clase_sin_dataclasses():
    import inspect

    from huarango.modelos import semantico as modulo
    for clase in (modulo.Simbolo, modulo.TablaSimbolos, modulo.AnalizadorSemantico):
        assert not hasattr(clase, '__dataclass_fields__')
    assert list(inspect.signature(modulo.Simbolo).parameters) == ['nombre', 'tipo', 'linea', 'columna']
