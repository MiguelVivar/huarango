"""Etapa 2: código de tres direcciones y cuádruplas (Sesión 9)."""
from pathlib import Path

from huarango.controladores.compilacion import ejecutar_codigo
from huarango.modelos.intermedio import GeneradorTAC, instruccion_tac
from huarango.modelos.parser import analizar, lexemas
from huarango.modelos.semantico import AnalizadorSemantico

EJEMPLOS = Path(__file__).resolve().parent.parent.parent / 'ejemplos'


def programa(*lineas):
    return 'INICIO\n' + '\n'.join(lineas) + '\nFIN'


def cuadruplas(*lineas):
    return [tuple(c) for c in ejecutar_codigo(programa(*lineas))['intermedio']['cuadruplas']]


def test_expresion_de_la_sesion_9():
    # a = b + c * d  →  t1 = c * d ; t2 = b + t1 ; a = t2
    assert cuadruplas('b = 1;', 'c = 2;', 'd = 3;', 'a = b + c * d;', 'imprimir(a);')[3:6] == [
        ('*', 'c', 'd', 't1'), ('+', 'b', 't1', 't2'), ('=', 't2', '', 'a')]


def test_tac_completo_de_la_consigna():
    respuesta = ejecutar_codigo((EJEMPLOS / '01-aprobado.hua').read_text(encoding='utf-8'))
    assert respuesta['intermedio']['tac'] == [
        '01. continuar = 1', '02. L1:', '03. t1 = continuar == 1', '04. IF NOT t1 GOTO L2',
        '05. nota1 = 15', '06. nota2 = 14', '07. parcial = 16', '08. final = 17',
        '09. t2 = nota1 + nota2', '10. t3 = t2 + parcial', '11. t4 = t3 + final', '12. t5 = t4 / 4',
        '13. promedio = t5', '14. t6 = promedio >= 11', '15. IF NOT t6 GOTO L3', '16. PRINT "APROBADO"',
        '17. GOTO L4', '18. L3:', '19. PRINT "DESAPROBADO"', '20. L4:', '21. continuar = 0', '22. GOTO L1',
        '23. L2:']
    assert respuesta['intermedio']['temporales'] == ['t1', 't2', 't3', 't4', 't5', 't6']
    assert respuesta['intermedio']['etiquetas'] == ['L1', 'L3', 'L4', 'L2']


def test_si_sin_sino_usa_una_sola_etiqueta():
    assert cuadruplas('x = 5;', 'SI (x > 3) { imprimir("mayor"); }') == [
        ('=', '5', '', 'x'), ('>', 'x', '3', 't1'), ('IF_FALSE', 't1', '', 'L1'),
        ('PRINT', '"mayor"', '', ''), ('LABEL', '', '', 'L1')]


def test_si_sino_salta_al_final_desde_la_rama_verdadera():
    lista = cuadruplas('x = 5;', 'SI (x > 3) { imprimir(1); } SINO { imprimir(2); }')
    assert [instruccion_tac(c) for c in lista[2:]] == [
        'IF NOT t1 GOTO L1', 'PRINT 1', 'GOTO L2', 'L1:', 'PRINT 2', 'L2:']


def test_mientras_evalua_la_condicion_en_cada_vuelta():
    lista = cuadruplas('i = 0;', 'MIENTRAS (i < 3) { i = i + 1; }')
    assert [instruccion_tac(c) for c in lista] == [
        'i = 0', 'L1:', 't1 = i < 3', 'IF NOT t1 GOTO L2', 't2 = i + 1', 'i = t2', 'GOTO L1', 'L2:']


def test_operaciones_relacionales_y_aritmeticas_de_huarango():
    lista = cuadruplas('a = 9;', 'b = a // 2 % 3 ^ 2;', 'c = -a;', 'd = raiz(a);', 'imprimir(b + c + d);')
    operadores = [c[0] for c in lista]
    for operador in ('//', '%', '^', 'NEG', 'RAIZ', 'PRINT'):
        assert operador in operadores


def test_registrar_usa_param_y_call():
    assert cuadruplas('registrar("Ana", 20, 15.5);') == [
        ('PARAM', '"Ana"', '', ''), ('PARAM', '20', '', ''), ('PARAM', '15.5', '', ''),
        ('CALL', 'registrar', '3', '')]


def test_cadenas_conservan_sus_escapes():
    assert cuadruplas('imprimir("dijo \\"hola\\"");') == [('PRINT', '"dijo \\"hola\\""', '', '')]


def test_temporales_no_chocan_con_variables_del_programa():
    texto = programa('t1 = 4;', 't2 = t1 * 2;', 'imprimir(t2 + 1);')
    lista, _ = lexemas(texto)
    ast = analizar(texto, lista, False).programa
    analizador = AnalizadorSemantico().analizar(ast)
    generador = GeneradorTAC(analizador.tabla.simbolos)
    destinos = [c[3] for c in generador.generar_programa(ast)]
    assert destinos == ['t1', 't3', 't2', 't4', '']


def test_generador_guarda_el_tipo_de_cada_temporal():
    texto = programa('x = 7;', 'y = x / 2;', 'imprimir(y);')
    lista, _ = lexemas(texto)
    ast = analizar(texto, lista, False).programa
    AnalizadorSemantico().analizar(ast)
    generador = GeneradorTAC()
    generador.generar_programa(ast)
    assert generador.tipos == {'x': 'entero', 't1': 'decimal', 'y': 'decimal'}
