from pathlib import Path

import pytest

from huarango.controladores.compilacion import ejecutar_codigo, tokenizar
from huarango.modelos.interprete import Limites

CONSIGNA = '''INICIO
continuar = 1;
MIENTRAS (continuar == 1) {
    nota1 = 15;
    nota2 = 14;
    parcial = 16;
    final = 17;
    promedio = (nota1 + nota2 + parcial + final) / 4;
    SI (promedio >= 11) {
        imprimir("APROBADO");
    }
    SINO {
        imprimir("DESAPROBADO");
    }
    continuar = 0;
}
FIN'''


def programa(*lineas):
    return 'INICIO\n' + '\n'.join(lineas) + '\nFIN'


def salida(*lineas):
    respuesta = ejecutar_codigo(programa(*lineas))
    assert respuesta['exito'], respuesta['diagnosticos']
    return respuesta['salida']


def error(*lineas, limites=None):
    respuesta = ejecutar_codigo(programa(*lineas), limites)
    assert not respuesta['exito']
    return respuesta['diagnosticos'][0]


def test_consigna_literal_imprime_aprobado():
    respuesta = ejecutar_codigo(CONSIGNA)
    assert respuesta['exito']
    assert respuesta['salida'] == ['APROBADO']
    assert respuesta['variables']['promedio'] == {'tipo': 'decimal', 'valor': 15.5}
    assert respuesta['variables']['continuar'] == {'tipo': 'entero', 'valor': 0}


def test_consigna_con_promedio_bajo_imprime_desaprobado():
    respuesta = ejecutar_codigo(CONSIGNA.replace('nota1 = 15', 'nota1 = 0').replace('final = 17', 'final = 0'))
    assert respuesta['salida'] == ['DESAPROBADO']


@pytest.mark.parametrize('notas, promedio, estado', [
    pytest.param(('15', '14', '16', '17'), 15.5, 'APROBADO', id='docx-aprobado'),
    pytest.param(('8', '10', '9', '7'), 8.5, 'DESAPROBADO', id='docx-desaprobado-seccion-8'),
    pytest.param(('11', '10', '08', '09'), 9.5, 'DESAPROBADO', id='docx-desaprobado-seccion-3'),
    pytest.param(('11', '11', '11', '11'), 11.0, 'APROBADO', id='umbral-11'),
    pytest.param(('10', '11', '11', '11'), 10.75, 'DESAPROBADO', id='debajo-del-umbral'),
])
def test_casos_oficiales_y_umbral_con_entorno_final(notas, promedio, estado):
    codigo = CONSIGNA
    nombres = ('nota1', 'nota2', 'parcial', 'final')
    for nombre, anterior, nuevo in zip(nombres, ('15', '14', '16', '17'), notas, strict=True):
        codigo = codigo.replace(f'{nombre} = {anterior};', f'{nombre} = {nuevo};')
    respuesta = ejecutar_codigo(codigo)
    assert respuesta['exito'], respuesta['diagnosticos']
    assert respuesta['salida'] == [estado]
    assert respuesta['diagnosticos'] == []
    assert respuesta['variables'] == {
        'continuar': {'tipo': 'entero', 'valor': 0},
        **{nombre: {'tipo': 'entero', 'valor': int(valor)} for nombre, valor in zip(nombres, notas, strict=True)},
        'promedio': {'tipo': 'decimal', 'valor': promedio},
    }


@pytest.mark.parametrize('archivo, promedio, estado', [
    ('01-aprobado.hua', 15.5, 'APROBADO'),
    ('02-desaprobado.hua', 8.5, 'DESAPROBADO'),
    ('03-desaprobado-adicional.hua', 9.5, 'DESAPROBADO'),
])
def test_archivos_de_entrega_ejecutan_los_casos_oficiales(archivo, promedio, estado):
    ruta = Path(__file__).resolve().parents[2] / 'ejemplos' / archivo
    respuesta = ejecutar_codigo(ruta.read_text(encoding='utf-8'), trazar=True)
    assert respuesta['exito'], respuesta['diagnosticos']
    assert respuesta['salida'] == [estado]
    assert respuesta['variables']['promedio']['valor'] == promedio
    assert respuesta['variables']['continuar']['valor'] == 0
    assert respuesta['traza']['completa']
    assert respuesta['traza']['pasos'][-1]['accion'] == 'aceptar'


@pytest.mark.parametrize('condicion, bloque_si, bloque_sino, esperado', [
    ('1 == 1', 'imprimir("si");', 'x = 1 / 0;', 'si'),
    ('1 == 2', 'x = 1 / 0;', 'imprimir("sino");', 'sino'),
])
def test_la_rama_no_elegida_no_ejecuta_sus_operaciones(condicion, bloque_si, bloque_sino, esperado):
    assert salida(f'SI ({condicion}) {{ {bloque_si} }} SINO {{ {bloque_sino} }}') == [esperado]


def test_hola_mundo_y_cambio_de_texto():
    assert salida('imprimir("Hola, mundo");') == ['Hola, mundo']
    assert salida('imprimir("Hola, Ica");') == ['Hola, Ica']


def test_tokens_tipados_con_posicion():
    encontrados, errores = tokenizar('INICIO\nx = 3.5 + 2;\nimprimir("hola");\nFIN')
    assert errores == []
    tipos = [(t['tipo'], t['valor']) for t in encontrados]
    assert tipos[:6] == [('INICIO', 'INICIO'), ('IDENTIFICADOR', 'x'), ('ASIGNACION', '='),
                         ('DECIMAL', 3.5), ('SUMA', '+'), ('ENTERO', 2)]
    cadena = next(t for t in encontrados if t['tipo'] == 'CADENA')
    assert (cadena['valor'], cadena['linea'], cadena['columna']) == ('hola', 3, 10)


@pytest.mark.parametrize('codigo, tipo', [
    ('==', 'IGUAL'), ('!=', 'DIFERENTE'), ('>=', 'MAYOR_IGUAL'), ('<=', 'MENOR_IGUAL'),
    ('>', 'MAYOR'), ('<', 'MENOR'), ('=', 'ASIGNACION'), ('^', 'POTENCIA'),
    ('MIENTRAS', 'MIENTRAS'), ('SINO', 'SINO'), ('registrar', 'REGISTRAR'), ('raiz', 'RAIZ'),
    ('_dato2', 'IDENTIFICADOR'),
])
def test_categorias_lexicas(codigo, tipo):
    encontrados, _ = tokenizar(codigo)
    assert [t['tipo'] for t in encontrados] == [tipo]


@pytest.mark.parametrize('palabra', ['si', 'Mientras', 'fin', 'IMPRIMIR', 'Registrar'])
def test_palabras_reservadas_exigen_su_capitalizacion(palabra):
    diagnostico = error(f'{palabra} = 1;')
    assert diagnostico['categoria'] == 'lexico'
    assert 'exactamente' in diagnostico['mensaje']


def test_palabra_reservada_no_es_identificador():
    assert error('SI = 1;')['categoria'] == 'sintactico'


@pytest.mark.parametrize('expresion, esperado', [
    ('2 + 3 * 4', '14'),
    ('(2 + 3) * 4', '20'),
    ('10 - 4 - 3', '3'),
    ('2 ^ 3 ^ 2', '512'),
    ('-2 ^ 2', '-4'),
    ('7 / 2', '3.5'),
    ('8 / 2', '4.0'),
    ('raiz(16) + 1', '5.0'),
    ('raiz(2 * 8)', '4.0'),
    ('1.5 * 2', '3.0'),
    ('7 // 2', '3'),
    ('7 % 2', '1'),
    ('-7 // 2', '-4'),
    ('-7 % 2', '1'),
    ('7.5 // 2', '3.0'),
    ('7.5 % 2', '1.5'),
    ('2 + 7 % 4 * 3', '11'),
    ('20 // 3 * 3 + 20 % 3', '20'),
    ('2 ^ 3 % 5', '3'),
    ('(10 - 4) // 4', '1'),
])
def test_aritmetica_precedencia_y_asociatividad(expresion, esperado):
    assert salida(f'imprimir({expresion});') == [esperado]


@pytest.mark.parametrize('condicion, rama', [
    ('5 == 5', 'si'), ('5 != 5', 'sino'), ('6 > 5', 'si'),
    ('6 < 5', 'sino'), ('5 >= 5', 'si'), ('6 <= 5', 'sino'),
])
def test_seis_comparaciones(condicion, rama):
    assert salida(f'SI ({condicion}) {{ imprimir("si"); }} SINO {{ imprimir("sino"); }}') == [rama]


def test_si_sin_sino_y_mientras_con_contador():
    assert salida(
        'i = 1;',
        'MIENTRAS (i <= 3) {',
        '    imprimir(i);',
        '    i = i + 1;',
        '}',
        'SI (i == 4) { imprimir("listo"); }',
    ) == ['1', '2', '3', 'listo']


def test_registrar_valido_agrega_fila():
    respuesta = ejecutar_codigo(programa('registrar("Juan Perez", 20, 15.5);', 'registrar("Maria Lopez", 19, 17.8);'))
    assert respuesta['registros'] == [
        {'cadena': 'Juan Perez', 'entero': 20, 'decimal': 15.5},
        {'cadena': 'Maria Lopez', 'entero': 19, 'decimal': 17.8},
    ]


@pytest.mark.parametrize('argumentos', ['"Ana", 20', '"Ana", 20, 1.5, 2', ''])
def test_registrar_aridad_incorrecta(argumentos):
    respuesta = ejecutar_codigo(programa(f'registrar({argumentos});'))
    assert respuesta['registros'] == []
    diagnostico = respuesta['diagnosticos'][0]
    assert diagnostico['categoria'] == 'semantico'
    assert (diagnostico['linea'], diagnostico['columna']) == (2, 1)


@pytest.mark.parametrize('argumentos, posicion, columna', [
    ('20, 20, 1.5', 1, 11),
    ('"Ana", 2.0, 1.5', 2, 18),
    ('"Ana", 20, 15', 3, 22),
])
def test_registrar_tipo_incorrecto_sin_coercion(argumentos, posicion, columna):
    respuesta = ejecutar_codigo(programa(f'registrar({argumentos});'))
    assert respuesta['registros'] == []
    diagnostico = respuesta['diagnosticos'][0]
    assert f'argumento {posicion}' in diagnostico['mensaje']
    assert (diagnostico['linea'], diagnostico['columna']) == (2, columna)


def test_cada_ejecucion_empieza_con_registros_vacios():
    ejecutar_codigo(programa('registrar("A", 1, 1.5);'))
    assert ejecutar_codigo(programa('imprimir("x");'))['registros'] == []


@pytest.mark.parametrize('lineas, categoria, linea, columna', [
    (['x = 5 @ 2;'], 'lexico', 2, 7),
    (['imprimir("sin cerrar);'], 'lexico', 2, 10),
    (['x = 5'], 'sintactico', 2, 6),
    (['imprimir("hola";'], 'sintactico', 2, 16),
    (['imprimir(y);'], 'semantico', 2, 10),
    (['imprimir("a" * 2);'], 'semantico', 2, 14),
    (['x = 1 / 0;'], 'ejecucion', 2, 7),
    (['x = 1 // 0;'], 'ejecucion', 2, 7),
    (['x = 1 % 0;'], 'ejecucion', 2, 7),
    (['x = "a" % 2;'], 'semantico', 2, 9),
    (['x = 1;', 'imprimir(x) // falta el punto y coma'], 'sintactico', 3, 13),
    (['x = raiz(-4);'], 'ejecucion', 2, 5),
])
def test_diagnosticos_por_fase_con_posicion(lineas, categoria, linea, columna):
    diagnostico = error(*lineas)
    assert (diagnostico['categoria'], diagnostico['linea'], diagnostico['columna']) == (categoria, linea, columna)


def test_comentarios_con_doble_barra_en_un_programa_completo():
    assert salida(
        '// tabla del 7',
        'n = 1; // contador',
        'MIENTRAS (n <= 3) { // tres vueltas',
        '    imprimir(7 * n // 1); // // aquí es división',
        '    n = n + 1;',
        '} // fin',
    ) == ['7', '14', '21']


def test_doble_barra_tras_parentesis_explica_las_dos_lecturas():
    mensaje = error('x = 1;', 'imprimir(x) // nota')['mensaje']
    assert 'división entera' in mensaje and "';'" in mensaje


def test_falta_punto_y_coma_da_pista():
    assert "';'" in error('x = 5', 'y = 2;')['mensaje']


def test_falta_punto_y_coma_se_senala_despues_de_la_instruccion():
    diagnostico = error('SI (1 == 1) {', '    imprimir("APROBADO")', '}')
    assert (diagnostico['linea'], diagnostico['columna']) == (3, 25)


def test_programa_sin_fin():
    respuesta = ejecutar_codigo('INICIO\nimprimir("hola");')
    assert respuesta['diagnosticos'][0]['categoria'] == 'sintactico'
    assert 'FIN' in respuesta['diagnosticos'][0]['mensaje']


def test_ciclo_infinito_se_detiene_por_pasos():
    diagnostico = error('MIENTRAS (1 == 1) { x = 1; }', limites=Limites(max_pasos=1000))
    assert diagnostico['categoria'] == 'limite'
    assert '1000 pasos' in diagnostico['mensaje']
    assert ejecutar_codigo(programa('imprimir("sigo vivo");'))['salida'] == ['sigo vivo']


def test_ciclo_infinito_se_detiene_por_tiempo():
    diagnostico = error('MIENTRAS (1 == 1) { x = 1; }', limites=Limites(max_pasos=300_000, max_segundos=0.05))
    assert diagnostico['categoria'] == 'limite'
    assert 'segundos' in diagnostico['mensaje']


def test_salida_parcial_se_conserva_ante_error():
    respuesta = ejecutar_codigo(programa('imprimir("antes");', 'x = 1 / 0;'))
    assert respuesta['salida'] == ['antes']


def test_potencia_gigante_se_rechaza():
    assert error('x = 9 ^ 9 ^ 9;')['categoria'] == 'limite'


def test_programa_demasiado_largo():
    respuesta = ejecutar_codigo('INICIO\n' + 'x = 1;\n' * 5000 + 'FIN')
    assert respuesta['diagnosticos'][0]['categoria'] == 'limite'


def test_el_arbol_refleja_la_precedencia_y_las_posiciones():
    respuesta = ejecutar_codigo('INICIO\nx = 1 + 2 * 3;\nSI (x > 5) {\n    imprimir(x);\n}\nFIN')
    programa = respuesta['arbol']
    assert programa['tipo'] == 'Programa'
    asignacion, si = programa['sentencias']
    assert asignacion['tipo'] == 'Asignacion' and asignacion['linea'] == 2
    assert asignacion['variable'] == {'tipo': 'Variable', 'linea': 2, 'columna': 1, 'nombre': 'x'}
    suma = asignacion['expresion']
    assert suma['operador'] == '+'
    assert suma['derecha']['operador'] == '*'
    assert si['tipo'] == 'SentenciaSi' and si['cuerpo_sino'] is None
    assert si['cuerpo_si'][0]['tipo'] == 'Imprimir'


def test_el_arbol_existe_aunque_falle_la_ejecucion():
    respuesta = ejecutar_codigo('INICIO\nimprimir(y);\nFIN')
    assert not respuesta['exito']
    assert respuesta['arbol']['sentencias'][0]['tipo'] == 'Imprimir'


def test_sin_arbol_si_falla_la_sintaxis():
    respuesta = ejecutar_codigo('INICIO\nx = 1\nFIN')
    assert respuesta['arbol'] is None
