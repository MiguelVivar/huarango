"""Etapa 5: Python Bytecode generado solo desde las cuádruplas optimizadas (Sesión 10)."""
import ast
import dis
import inspect
from pathlib import Path

import pytest

from huarango.controladores.compilacion import ejecutar_codigo
from huarango.modelos import bytecode
from huarango.modelos.bytecode import GeneradorPythonBytecode, ejecutar_bytecode

EJEMPLOS = Path(__file__).resolve().parent.parent.parent / 'ejemplos'


def programa(*lineas):
    return 'INICIO\n' + '\n'.join(lineas) + '\nFIN'


def compilar(cuadruplas):
    generador = GeneradorPythonBytecode()
    codigo = generador.generar_codigo_fuente(cuadruplas)
    return codigo, generador.generar_objeto_codigo(codigo), generador


def test_la_unica_entrada_son_las_cuadruplas_optimizadas():
    assert list(inspect.signature(GeneradorPythonBytecode.generar_codigo_fuente).parameters) == [
        'self', 'cuadruplas_optimizadas']
    modulos = set()
    for nodo in ast.walk(ast.parse(Path(bytecode.__file__).read_text(encoding='utf-8'))):
        if isinstance(nodo, ast.ImportFrom) and nodo.module:
            modulos.add(nodo.module)
    prohibidos = {'huarango.modelos.arbol', 'huarango.modelos.parser', 'huarango.modelos.semantico',
                  'huarango.modelos.optimizador'}
    assert not modulos & prohibidos
    assert 'from huarango.modelos import arbol' not in Path(bytecode.__file__).read_text(encoding='utf-8')


def test_el_codigo_python_sale_de_las_cuadruplas_optimizadas_de_la_consigna():
    respuesta = ejecutar_codigo((EJEMPLOS / '01-aprobado.hua').read_text(encoding='utf-8'))
    codigo = respuesta['bytecode']['codigo_python']
    # nota1 y la rama DESAPROBADO desaparecen al optimizar: si estuvieran, vendría de la IR original o del AST.
    assert 'nota1' not in codigo and 'DESAPROBADO' not in codigo
    assert codigo == (
        "# Codigo Python generado automaticamente desde las cuadruplas optimizadas\n"
        "etiqueta = 'INICIO'\n"
        "while etiqueta != 'FIN':\n"
        "    if etiqueta == 'INICIO':\n"
        "        continuar = 1\n"
        "        etiqueta = 'L1'\n"
        "    elif etiqueta == 'L1':\n"
        "        t1 = continuar == 1\n"
        "        if not t1:\n"
        "            etiqueta = 'L2'\n"
        "            continue\n"
        "        imprimir(\"APROBADO\")\n"
        "        continuar = 0\n"
        "        etiqueta = 'L1'\n"
        "    elif etiqueta == 'L2':\n"
        "        etiqueta = 'FIN'\n")
    opcodes = {fila['opcode'] for fila in respuesta['bytecode']['instrucciones']}
    assert {'LOAD_NAME', 'STORE_NAME', 'LOAD_CONST', 'COMPARE_OP', 'CALL', 'POP_TOP'} <= opcodes
    assert 'STORE_NAME' in respuesta['bytecode']['desensamblado']
    assert respuesta['comparacion']['bytecode']['salida'] == ['APROBADO']


def test_programa_sin_saltos_no_necesita_despacho():
    codigo, objeto, _ = compilar([('=', '5', '', 'x'), ('+', 'x', '2', 't1'), ('PRINT', 't1', '', '')])
    assert codigo.splitlines()[1:] == ['x = 5', 't1 = limitar(x + 2)', 'imprimir(t1)']
    assert ejecutar_bytecode(objeto)['salida'] == ['7']


def test_operadores_de_huarango_en_python():
    codigo, objeto, _ = compilar([('^', '-5', '2', 't1'), ('PRINT', 't1', '', ''), ('NEG', 't1', '', 't2'),
                                  ('PRINT', 't2', '', ''), ('RAIZ', '16', '', 't3'), ('PRINT', 't3', '', '')])
    assert 't1 = potencia((-5), 2)' in codigo
    assert ejecutar_bytecode(objeto)['salida'] == ['25', '-25', '4.0']


def test_registrar_con_param_y_call():
    _, objeto, _ = compilar([('PARAM', '"Ana"', '', ''), ('PARAM', '20', '', ''), ('PARAM', '15.5', '', ''),
                             ('CALL', 'registrar', '3', '')])
    assert ejecutar_bytecode(objeto)['registros'] == [{'cadena': 'Ana', 'entero': 20, 'decimal': 15.5}]


@pytest.mark.parametrize('nombre', ['class', 'if', 'etiqueta', 'True_'])
def test_nombres_que_python_no_admite_se_renombran(nombre):
    respuesta = ejecutar_codigo(programa(f'{nombre} = 5;', 'i = 0;', f'MIENTRAS (i < 1) {{ {nombre} = {nombre} + 1;',
                                         'i = i + 1; }', f'imprimir({nombre});'))
    assert respuesta['exito'], respuesta['diagnosticos']
    comparacion = respuesta['comparacion']
    assert comparacion['bytecode']['salida'] == ['6'] and comparacion['iguales']
    assert comparacion['bytecode']['variables'][nombre]['valor'] == 6


def test_vigilante_corta_un_bucle_infinito():
    _, objeto, _ = compilar([('LABEL', '', '', 'L1'), ('GOTO', '', '', 'L1')])
    resultado = ejecutar_bytecode(objeto, max_lineas_python=1000)
    assert 'límite' in resultado['error']


def test_errores_de_ejecucion_del_bytecode_se_informan():
    _, objeto, _ = compilar([('=', '0', '', 'c'), ('/', '1', 'c', 't1'), ('PRINT', 't1', '', '')])
    assert 'ZeroDivisionError' in ejecutar_bytecode(objeto)['error']


def test_el_objeto_de_codigo_es_un_codetype_de_python():
    _, objeto, _ = compilar([('PRINT', '1', '', '')])
    assert isinstance(objeto, type(compile('', '', 'exec')))
    assert objeto.co_filename == '<programa_generado_desde_cuadruplas>'
    assert any(i.opname == 'CALL' for i in dis.get_instructions(objeto))


def test_estilo_de_clase():
    metodos = {'generar_codigo_fuente', 'generar_objeto_codigo'}
    assert metodos <= set(dir(GeneradorPythonBytecode))
    assert not hasattr(GeneradorPythonBytecode, '__dataclass_fields__')
