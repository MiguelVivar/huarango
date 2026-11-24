"""Etapa 3 y 4: técnicas de optimización y comparación (Sesiones 11 y 12)."""
from pathlib import Path

import pytest

from huarango.controladores.compilacion import ejecutar_codigo
from huarango.modelos.optimizador import OptimizadorTAC

EJEMPLOS = Path(__file__).resolve().parent.parent.parent / 'ejemplos'


def programa(*lineas):
    return 'INICIO\n' + '\n'.join(lineas) + '\nFIN'


def optimizar(cuadruplas, tipos=None):
    return OptimizadorTAC(cuadruplas, tipos).optimizar()


def tac(*lineas):
    return ejecutar_codigo(programa(*lineas))['optimizacion']['tac']


# A. PLEGADO DE CONSTANTES
def test_plegado_ejemplo_de_la_guia():
    # t1 = 10 + 5  →  t1 = 15
    optimizador = OptimizadorTAC([('+', '10', '5', 't1'), ('PRINT', 't1', '', '')])
    assert optimizador.plegar_constantes(optimizador.codigo_original) == [
        ('=', '15', '', 't1'), ('PRINT', 't1', '', '')]


@pytest.mark.parametrize('cuadrupla, valor', [
    (('*', '60', '60', 't1'), '3600'),
    (('/', '7', '2', 't1'), '3.5'),
    (('//', '7', '2', 't1'), '3'),
    (('%', '7', '2', 't1'), '1'),
    (('^', '2', '10', 't1'), '1024'),
    (('>=', '15.5', '11', 't1'), 'True'),
    (('==', '"a"', '"b"', 't1'), 'False'),
    (('NEG', '5', '', 't1'), '-5'),
    (('RAIZ', '16', '', 't1'), '4.0'),
])
def test_plegado_usa_la_misma_aritmetica_que_el_interprete(cuadrupla, valor):
    optimizador = OptimizadorTAC([cuadrupla])
    assert optimizador.plegar_constantes([cuadrupla]) == [('=', valor, '', 't1')]


@pytest.mark.parametrize('cuadrupla', [
    ('/', '1', '0', 't1'), ('//', '1', '0', 't1'), ('%', '1', '0', 't1'),
    ('^', '9', '999', 't1'), ('RAIZ', '-4', '', 't1'), ('+', '"a"', '1', 't1'),
])
def test_no_pliega_operaciones_que_fallarian_al_ejecutar(cuadrupla):
    assert OptimizadorTAC([cuadrupla]).plegar_constantes([cuadrupla]) == [cuadrupla]


# B. PROPAGACION DE CONSTANTES
def test_propagacion_ejemplo_de_la_guia():
    # a = 10 ; b = a + 5  →  a = 10 ; b = 15
    codigo = [('=', '10', '', 'a'), ('+', 'a', '5', 't1'), ('=', 't1', '', 'b'), ('PRINT', 'a', '', ''),
              ('PRINT', 'b', '', '')]
    optimizador = OptimizadorTAC(codigo)
    assert optimizador.propagar_constantes(codigo) == [
        ('=', '10', '', 'a'), ('=', '15', '', 't1'), ('=', '15', '', 'b'), ('PRINT', '10', '', ''),
        ('PRINT', '15', '', '')]


def test_propagacion_no_cruza_etiquetas():
    # contador cambia dentro del bucle: no se puede reemplazar por 1 en la condición.
    assert tac('contador = 1;', 'MIENTRAS (contador <= 3) { contador = contador + 1; }', 'imprimir(contador);')[2] \
        == '03. t1 = contador <= 3'


def test_propagacion_de_copias_se_invalida_si_el_original_cambia():
    codigo = [('=', 'x', '', 'y'), ('=', '5', '', 'x'), ('PRINT', 'y', '', '')]
    optimizador = OptimizadorTAC(codigo)
    assert optimizador.propagar_constantes(codigo)[2] == ('PRINT', 'y', '', '')


# C. SIMPLIFICACION ALGEBRAICA
@pytest.mark.parametrize('cuadrupla, esperado', [
    (('+', 'x', '0', 't1'), 'x'),
    (('+', '0', 'x', 't1'), 'x'),
    (('-', 'x', '0', 't1'), 'x'),
    (('*', 'x', '1', 't1'), 'x'),
    (('*', '1', 'x', 't1'), 'x'),
    (('*', 'x', '0', 't1'), '0'),
    (('*', '0', 'x', 't1'), '0'),
])
def test_simplificacion_ejemplos_de_la_guia_con_enteros(cuadrupla, esperado):
    # La identidad presupone una lectura válida de x; x * 0 no debe ocultar un nombre sin valor.
    codigo = [('=', '7', '', 'x'), cuadrupla]
    optimizador = OptimizadorTAC(codigo, {'x': 'entero'})
    assert optimizador.simplificar_algebraica(codigo) == [codigo[0], ('=', esperado, '', 't1')]


@pytest.mark.parametrize('cuadrupla, tipo', [
    (('/', 'x', '1', 't1'), 'entero'),     # 7 / 1 es 7.0, no 7
    (('*', 'x', '0', 't1'), 'decimal'),    # -2.5 * 0 es -0.0
    (('+', 'x', '0', 't1'), 'decimal'),    # -0.0 + 0 es 0.0
    (('*', 'x', '1.0', 't1'), 'entero'),   # 7 * 1.0 es 7.0
    (('+', 'x', '0', 't1'), None),         # tipo desconocido
])
def test_simplificacion_no_cambia_el_tipo_del_resultado(cuadrupla, tipo):
    optimizador = OptimizadorTAC([cuadrupla], {'x': tipo})
    assert optimizador.simplificar_algebraica([cuadrupla]) == [cuadrupla]


def test_division_entre_uno_si_se_simplifica_en_decimales():
    cuadrupla = ('/', 'x', '1', 't1')
    assert OptimizadorTAC([cuadrupla], {'x': 'decimal'}).simplificar_algebraica([cuadrupla]) == [
        ('=', 'x', '', 't1')]


# D. ELIMINACION DE CODIGO MUERTO
def test_codigo_muerto_ejemplo_de_la_guia():
    # auxiliar = 100 * 0 nunca se usa: se elimina.
    assert tac('auxiliar = 100 * 0;', 'imprimir("listo");') == ['01. PRINT "listo"']


def test_codigo_muerto_en_cadena_se_repite_hasta_no_cambiar():
    codigo = [('+', 'a', '1', 't1'), ('*', 't1', '2', 't2'), ('-', 't1', '5', 't3'), ('PRINT', 't3', '', '')]
    # Sin rango conocido, t1 * 2 puede exceder el límite numérico: debe conservarse.
    assert optimizar(codigo) == codigo
    # Con operandos conocidos, el plegado prueba seguridad y la cadena sí desaparece.
    assert optimizar([('=', '4', '', 'a')] + codigo) == [('PRINT', '0', '', '')]


def test_no_elimina_salidas_ni_divisiones_que_pueden_fallar():
    codigo = [('/', 'a', 'b', 't1'), ('^', 'a', 'b', 't2'), ('RAIZ', 'a', '', 't3'), ('PRINT', 'a', '', ''),
              ('PARAM', '"x"', '', ''), ('PARAM', '1', '', ''), ('PARAM', '1.5', '', ''),
              ('CALL', 'registrar', '3', '')]
    assert optimizar(codigo) == codigo


def test_division_constante_solo_se_elimina_si_la_lectura_es_segura():
    codigo = [('/', 'a', '2', 't1'), ('PRINT', 'a', '', '')]
    assert optimizar(codigo) == codigo
    assert optimizar([('=', '8', '', 'a')] + codigo) == [('PRINT', '8', '', '')]


# E. CODIGO INALCANZABLE
def test_condicion_falsa_elimina_el_bloque():
    assert tac('SI (1 > 2) { imprimir("nunca"); }', 'imprimir("siempre");') == ['01. PRINT "siempre"']


def test_condicion_verdadera_elimina_la_rama_sino():
    assert tac('SI (2 > 1) { imprimir("si"); } SINO { imprimir("no"); }') == ['01. PRINT "si"']


def test_instrucciones_despues_de_un_goto_son_inalcanzables():
    codigo = [('GOTO', '', '', 'L1'), ('PRINT', '"x"', '', ''), ('LABEL', '', '', 'L1'), ('PRINT', '"y"', '', '')]
    assert optimizar(codigo) == [('PRINT', '"y"', '', '')]


def test_bucle_infinito_se_conserva():
    assert tac('MIENTRAS (1 == 1) { x = 1; }') == ['01. L1:', '02. GOTO L1']


# EVIDENCIA Y ETAPA 4
def test_cada_tecnica_deja_sus_cuadruplas_y_sus_cambios():
    respuesta = ejecutar_codigo((EJEMPLOS / '12-codigo-muerto.hua').read_text(encoding='utf-8'))
    etapas = respuesta['optimizacion']['etapas']
    assert [e['clave'] for e in etapas if e['ronda'] == 1] == [
        'plegado', 'propagacion', 'algebraica', 'muerto', 'saltos', 'inalcanzable']
    reglas = {c['regla'] for e in etapas for c in e['cambios']}
    assert {'x * 1 → x', 'x + 0 → x', 'x - 0 → x', 'x * 0 → 0'} <= reglas
    assert all(set(e) >= {'tecnica', 'cuadruplas', 'tac', 'cambios'} for e in etapas)


def test_comparacion_de_la_consigna():
    respuesta = ejecutar_codigo((EJEMPLOS / '01-aprobado.hua').read_text(encoding='utf-8'))
    resumen = respuesta['optimizacion']['resumen']
    assert (resumen['originales'], resumen['optimizadas'], resumen['eliminadas']) == (23, 8, 15)
    assert resumen['porcentaje_reduccion'] == round((23 - 8) / 23 * 100, 2) == 65.22
    assert resumen['simplificadas'] == 5
    assert respuesta['optimizacion']['tac'] == [
        '01. continuar = 1', '02. L1:', '03. t1 = continuar == 1', '04. IF NOT t1 GOTO L2',
        '05. PRINT "APROBADO"', '06. continuar = 0', '07. GOTO L1', '08. L2:']
    comparacion = respuesta['comparacion']
    assert comparacion['iguales'] is True
    assert comparacion['original']['salida'] == comparacion['optimizado']['salida'] == ['APROBADO']
    assert comparacion['original']['instrucciones_ejecutadas'] == 24
    assert comparacion['optimizado']['instrucciones_ejecutadas'] == 11


def test_optimizador_no_modifica_las_cuadruplas_originales():
    respuesta = ejecutar_codigo((EJEMPLOS / '01-aprobado.hua').read_text(encoding='utf-8'))
    assert len(respuesta['intermedio']['cuadruplas']) == 23


def test_estilo_de_clase():
    import inspect
    metodos = {'es_temporal', 'obtener_constante', 'formatear_constante', 'resolver_operando', 'evaluar_operacion',
               'simplificar_operacion', 'propagar_constantes', 'eliminar_codigo_muerto',
               'simplificar_saltos_constantes', 'eliminar_codigo_inalcanzable', 'optimizar'}
    assert metodos <= set(dir(OptimizadorTAC))
    assert list(inspect.signature(OptimizadorTAC).parameters) == ['cuadruplas', 'tipos']
