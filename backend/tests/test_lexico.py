import pytest

from huarango.controladores.compilacion import ejecutar_codigo, tokenizar


def tipos(codigo):
    encontrados, errores = tokenizar(codigo)
    assert errores == [], errores
    return [t['tipo'] for t in encontrados]


def unico_error(codigo):
    _, errores = tokenizar(codigo)
    assert len(errores) == 1, errores
    return errores[0]


def test_comentario_de_linea_se_descarta():
    assert tipos('x = 1; # nota del alumno\ny = 2;') == [
        'IDENTIFICADOR', 'ASIGNACION', 'ENTERO', 'PUNTO_COMA', 'IDENTIFICADOR', 'ASIGNACION', 'ENTERO', 'PUNTO_COMA']


def test_comentario_de_bloque_cuenta_sus_lineas():
    encontrados, errores = tokenizar('/* primera\nsegunda\ntercera */ x')
    assert errores == []
    assert [(t['tipo'], t['linea'], t['columna']) for t in encontrados] == [('IDENTIFICADOR', 3, 12)]


def test_division_y_comentarios_no_se_confunden():
    assert tipos('8 / 2') == ['ENTERO', 'DIVISION', 'ENTERO']
    assert tipos('8 // 2') == ['ENTERO', 'DIVISION_ENTERA', 'ENTERO']
    assert tipos('8 % 2') == ['ENTERO', 'MODULO', 'ENTERO']
    assert tipos('x = 1/*c*/+2') == ['IDENTIFICADOR', 'ASIGNACION', 'ENTERO', 'SUMA', 'ENTERO']
    assert tipos('x = 7 // 2; # resto') == ['IDENTIFICADOR', 'ASIGNACION', 'ENTERO', 'DIVISION_ENTERA', 'ENTERO',
                                            'PUNTO_COMA']


def test_dentro_de_un_texto_no_hay_operadores_ni_comentarios():
    encontrados, errores = tokenizar('"50 % // # /* nada */"')
    assert errores == []
    assert [(t['tipo'], t['valor']) for t in encontrados] == [('CADENA', '50 % // # /* nada */')]


@pytest.mark.parametrize('codigo', [
    '// comentario al estilo de C',
    'x = 1; // al final de la instrucción',
    'SI (1 == 1) { // dentro del bloque',
    '} // fin del bloque',
    'x = 7 // 2; // la primera es división, la segunda comentario',
])
def test_doble_barra_que_no_sigue_a_un_valor_es_comentario(codigo):
    encontrados, errores = tokenizar(codigo + '\ny = 2;')
    assert errores == []
    assert 'comentario' not in str([t['valor'] for t in encontrados])
    assert [t['tipo'] for t in encontrados][-4:] == ['IDENTIFICADOR', 'ASIGNACION', 'ENTERO', 'PUNTO_COMA']


@pytest.mark.parametrize('codigo', ['x // 2', '7 // 2', '7.5 // 2', '(x) // 2', '"a" // 2'])
def test_doble_barra_despues_de_un_valor_es_division_entera(codigo):
    assert 'DIVISION_ENTERA' in tipos(codigo)


def test_el_valor_de_la_linea_anterior_no_convierte_el_comentario_en_division():
    assert tipos('x = 1\n// sin punto y coma arriba') == ['IDENTIFICADOR', 'ASIGNACION', 'ENTERO']


def test_comentario_sin_cerrar():
    error = unico_error('x = 1;\n/* nunca se cierra\ny = 2;')
    assert (error.categoria, error.linea, error.columna) == ('lexico', 2, 1)
    assert "'*/'" in error.mensaje


@pytest.mark.parametrize('lexema', ['12abc', '3x', '12.5e3', '1_000'])
def test_numero_mal_formado_es_un_solo_error_lexico(lexema):
    error = unico_error(f'x = {lexema};')
    assert (error.columna, error.longitud) == (5, len(lexema))
    assert 'mal formado' in error.mensaje


@pytest.mark.parametrize('lexema, sugerencia', [('12.', '12.0'), ('.5', '0.5')])
def test_decimal_incompleto_sugiere_la_correccion(lexema, sugerencia):
    error = unico_error(f'x = {lexema};')
    assert 'Decimal incompleto' in error.mensaje and sugerencia in error.mensaje
    assert error.longitud == len(lexema)


def test_numero_mal_formado_llega_como_error_lexico_y_no_sintactico():
    respuesta = ejecutar_codigo('INICIO\nx = 12abc;\nFIN')
    assert [d['categoria'] for d in respuesta['diagnosticos']] == ['lexico']


@pytest.mark.parametrize('fuente, valor', [
    (r'"dijo \"hola\""', 'dijo "hola"'),
    (r'"a\\b"', 'a\\b'),
    (r'"uno\ndos"', 'uno\ndos'),
    (r'"a\tb"', 'a\tb'),
])
def test_secuencias_de_escape(fuente, valor):
    encontrados, errores = tokenizar(fuente)
    assert errores == []
    assert [(t['tipo'], t['valor']) for t in encontrados] == [('CADENA', valor)]


def test_escape_invalido_se_senala_en_su_posicion():
    error = unico_error(r'imprimir("mal\q");')
    assert (error.categoria, error.columna, error.longitud) == ('lexico', 14, 2)


def test_comilla_escapada_no_cierra_la_cadena():
    error = unico_error(r'imprimir("abierta\");')
    assert 'Cadena sin cerrar' in error.mensaje


def test_imprimir_con_escapes():
    respuesta = ejecutar_codigo('INICIO\nimprimir("Nota: \\"A\\"");\nFIN')
    assert respuesta['salida'] == ['Nota: "A"']


def test_tabla_de_simbolos_lexica():
    respuesta = ejecutar_codigo('INICIO\nnota = 15;\ntotal = nota + 1;\nimprimir(total);\nimprimir(nota);\nFIN')
    assert respuesta['simbolos'] == [
        {'nombre': 'nota', 'linea': 2, 'columna': 1, 'apariciones': 3, 'lineas': [2, 3, 5]},
        {'nombre': 'total', 'linea': 3, 'columna': 1, 'apariciones': 2, 'lineas': [3, 4]},
    ]


def test_tabla_de_simbolos_existe_aunque_falle_el_lexico():
    respuesta = ejecutar_codigo('INICIO\nx = 5 @ 2;\nFIN')
    assert respuesta['simbolos'][0]['nombre'] == 'x'
