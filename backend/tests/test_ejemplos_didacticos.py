"""Ejemplos didácticos del 2.º parcial: cada uno demuestra lo que su título promete."""
import re
from pathlib import Path

import pytest

from huarango.controladores.compilacion import ejecutar_codigo

EJEMPLOS = Path(__file__).resolve().parent.parent.parent / 'ejemplos'


def leer(archivo):
    return (EJEMPLOS / archivo).read_text(encoding='utf-8')


def corregir(codigo, antes, despues):
    """Corrige una línea de código (no los comentarios que la citan)."""
    lineas = codigo.split('\n')
    indices = [i for i, linea in enumerate(lineas) if antes in linea and not linea.lstrip().startswith('//')]
    if antes.lstrip().startswith('//'):
        indices = [i for i, linea in enumerate(lineas) if linea.strip() == antes.strip()]
    assert len(indices) == 1, antes
    lineas[indices[0]] = lineas[indices[0]].replace(antes, despues)
    return '\n'.join(lineas)


CORRECCIONES = [
    ('precio = 3.;', 'precio = 3.5;'),
    ('cantidad = 4', 'cantidad = 4;'),
    ('precio * "4";', 'precio * cantidad;'),
    ('divisor = 0;', 'divisor = 2;'),
    ('    // i = i + 1;', '    i = i + 1;'),
]


def test_todos_los_errores_aparecen_uno_por_fase():
    codigo = leer('14-todos-los-errores.hua')
    fases = []
    for antes, despues in CORRECCIONES:
        r = ejecutar_codigo(codigo)
        assert not r['exito']
        categorias = {d['categoria'] for d in r['diagnosticos']}
        assert len(categorias) == 1, r['diagnosticos']
        fases.append(categorias.pop())
        codigo = corregir(codigo, antes, despues)
    assert fases == ['lexico', 'sintactico', 'semantico', 'ejecucion', 'limite']
    r = ejecutar_codigo(codigo)
    assert r['exito'] and r['salida'] == ['7.0', '1', '2', '3']
    assert r['comparacion']['iguales']


def test_hasta_el_error_semantico_no_se_genera_codigo_intermedio():
    codigo = leer('14-todos-los-errores.hua')
    for antes, despues in CORRECCIONES[:2]:
        codigo = corregir(codigo, antes, despues)
    r = ejecutar_codigo(codigo)
    assert r['etapa'] == 'semantico' and r['intermedio'] is None and r['bytecode'] is None


def test_el_error_de_ejecucion_se_conserva_al_optimizar():
    codigo = leer('14-todos-los-errores.hua')
    for antes, despues in CORRECCIONES[:3]:
        codigo = corregir(codigo, antes, despues)
    r = ejecutar_codigo(codigo)
    assert [d['mensaje'] for d in r['diagnosticos']] == ['División entre cero']
    # La división entre cero no se pliega: la cuádrupla sigue en la IR optimizada.
    assert any(c[0] == '/' for c in r['optimizacion']['cuadruplas'])


def test_advertencias_no_impiden_ejecutar():
    r = ejecutar_codigo(leer('15-advertencias.hua'))
    assert r['exito'] and r['salida'] == ['17']
    mensajes = [a['mensaje'] for a in r['semantico']['advertencias']]
    assert any("'bono' podría usarse antes" in m for m in mensajes)
    assert any("'sobrante' recibe un valor pero nunca se usa" in m for m in mensajes)


def test_temporales_de_la_formula_general():
    r = ejecutar_codigo(leer('16-temporales-cuadruplas.hua'))
    assert r['salida'] == ['1', '3.0', '2.0']
    temporales = {c[3] for c in r['intermedio']['cuadruplas'] if c[3].startswith('t')}
    assert len(temporales) >= 10
    assert (r['optimizacion']['resumen']['originales'], r['optimizacion']['resumen']['optimizadas']) == (24, 3)
    assert r['comparacion']['iguales']


def test_codigo_muerto_en_cadena_e_inalcanzable():
    r = ejecutar_codigo(leer('17-codigo-muerto-cadena.hua'))
    assert r['salida'] == ['final', '8']
    resumen = r['optimizacion']['resumen']
    assert (resumen['originales'], resumen['optimizadas']) == (26, 2)
    etapas = r['optimizacion']['etapas']
    eliminadas = [c['antes'] for e in etapas if e['clave'] == 'muerto' for c in e['cambios']]
    assert any(a.startswith('triple =') for a in eliminadas) and any(a.startswith('doble =') for a in eliminadas)
    inalcanzables = [c['antes'] for e in etapas if e['clave'] == 'inalcanzable' for c in e['cambios']]
    for texto in ('este SINO no se alcanza', 'este MIENTRAS nunca entra', 'tampoco este SI'):
        assert not any(texto in str(c) for c in r['optimizacion']['cuadruplas'])
    assert inalcanzables
    assert r['comparacion']['iguales']


def test_bytecode_del_factorial_sale_de_las_cuadruplas_optimizadas():
    r = ejecutar_codigo(leer('18-python-bytecode.hua'))
    assert r['salida'] == ['120']
    bytecode = r['bytecode']
    assert "while etiqueta != 'FIN'" in bytecode['codigo_python']
    assert r['comparacion']['bytecode']['salida'] == ['120']
    assert 'L1' in bytecode['codigo_python'] and bytecode['total_instrucciones'] > 0
    assert r['comparacion']['iguales']


def test_integrador_completo_usa_todo_el_lenguaje():
    codigo = leer('19-integrador-completo.hua')
    elementos = ('MIENTRAS', 'SINO', 'registrar(', 'raiz(', ' // 60', ' % 60', ' ^ 2', '!=', '>=', '<=', '/*', '//')
    for elemento in elementos:
        assert elemento in codigo, elemento
    r = ejecutar_codigo(codigo)
    assert r['exito'] and r['diagnosticos'] == []
    assert r['salida'] == [
        'Cristian Gutierrez', 'APROBADO', '76.5', 'Mario Muñoz', 'APROBADO', '80.5', 'Juan Diego Pachas',
        'APROBADO', '86.5', 'Angielina Soto', 'APROBADO', '92.0', 'Miguel Vivar', 'DESAPROBADO', '48.5',
        'Promedio del aula:', '15.36', 'Media cuadrática:', '15.65400907', 'Aprobados:', '4',
        'Hay alumnos por reforzar', '2', '15',
    ]
    assert [(f['cadena'], f['entero'], f['decimal']) for f in r['registros']] == [
        ('Cristian Gutierrez', 20, 15.3), ('Mario Muñoz', 21, 16.1), ('Juan Diego Pachas', 20, 17.3),
        ('Angielina Soto', 19, 18.4), ('Miguel Vivar', 22, 9.7),
    ]
    resumen = r['optimizacion']['resumen']
    assert resumen['plegadas'] > 0 and resumen['simplificaciones_algebraicas'] > 0
    assert resumen['simplificaciones_saltos'] > 0 and resumen['optimizadas'] < resumen['originales']
    assert r['comparacion']['iguales']


def capas(codigo):
    """Agrupa las líneas de código por la capa del último encabezado «// === CAPA» o «// --- CAPA»."""
    capa, filas = None, []
    for linea in codigo.split('\n'):
        texto = linea.strip()
        encabezado = re.match(r'//\s*[=-]+\s*(MODELO|CONTROLADOR|VISTA)\b', texto)
        if encabezado:
            capa = encabezado.group(1)
        elif capa and texto and not texto.startswith('//') and texto != 'FIN':
            filas.append((capa, texto))
    return filas


def test_proyecto_mvc_respeta_las_capas():
    filas = capas(leer('20-proyecto-mvc-notas.hua'))
    assert {capa for capa, _ in filas} == {'MODELO', 'CONTROLADOR', 'VISTA'}
    for capa, texto in filas:
        muestra = re.match(r'(imprimir|registrar)\(', texto)
        if capa == 'VISTA':
            # La vista solo muestra; su única decisión es el interruptor de depuración.
            assert muestra or texto in ('}', 'SI (modo_depuracion == 1) {'), texto
        else:
            assert not muestra, f'{capa} no debe imprimir: {texto}'


INTEGRANTES = ['Cristian Gutierrez', 'Mario Muñoz', 'Juan Diego Pachas', 'Angielina Soto', 'Miguel Vivar']


@pytest.mark.parametrize('archivo', ['19-integrador-completo.hua', '20-proyecto-mvc-notas.hua'])
def test_los_alumnos_son_los_integrantes_del_grupo(archivo):
    r = ejecutar_codigo(leer(archivo))
    assert [f['cadena'] for f in r['registros']] == INTEGRANTES


def test_proyecto_mvc_reporte_del_aula():
    r = ejecutar_codigo(leer('20-proyecto-mvc-notas.hua'))
    assert r['exito'] and r['diagnosticos'] == [] and r['semantico']['advertencias'] == []
    assert r['salida'] == [
        'REPORTE DE NOTAS · COMPILADORES 2026-II', '--------------------------------------',
        'Cristian Gutierrez', '16.2', 'APROBADO', 'Mario Muñoz', '8.8', 'VA A SUSTITUTORIO',
        'Juan Diego Pachas', '18.2', 'APROBADO', 'Angielina Soto', '18.3', 'APROBADO', 'Miguel Vivar', '5.8',
        'DESAPROBADO', '--------------------------------------', 'Promedio del aula:', '13.46',
        'Desviación estándar:', '5.172852211', 'Mejor alumno:', 'Angielina Soto', 'Rango de notas:', '12.5',
        'Aprobados, sustitutorio y desaprobados:', '3', '1', '1', 'Porcentaje de aprobados:', '60.0',
        'Hay alumnos que necesitan reforzamiento',
    ]
    assert [(f['cadena'], f['entero'], f['decimal']) for f in r['registros']] == [
        ('Cristian Gutierrez', 20, 16.2), ('Mario Muñoz', 21, 8.8), ('Juan Diego Pachas', 20, 18.2),
        ('Angielina Soto', 19, 18.3), ('Miguel Vivar', 22, 5.8),
    ]
    # El peso total del modelo (2 + 3 + 5) se calcula al compilar.
    cambios = [c for e in r['optimizacion']['etapas'] for c in e['cambios']]
    assert any(c['antes'] == 'peso_total = t2' and c['despues'] == 'peso_total = 10' for c in cambios)
    # La propagación es local al bloque: el SI de depuración dentro del MIENTRAS se conserva.
    assert any('depuración' in str(c) for c in r['optimizacion']['cuadruplas'])
    assert r['optimizacion']['resumen']['optimizadas'] < r['optimizacion']['resumen']['originales']


@pytest.mark.parametrize('archivo', [
    '15-advertencias.hua', '16-temporales-cuadruplas.hua', '17-codigo-muerto-cadena.hua',
    '18-python-bytecode.hua', '19-integrador-completo.hua', '20-proyecto-mvc-notas.hua',
])
def test_cuatro_salidas_iguales(archivo):
    r = ejecutar_codigo(leer(archivo))
    comparacion = r['comparacion']
    salidas = [comparacion[k]['salida'] for k in ('interprete', 'original', 'optimizado', 'bytecode')]
    assert comparacion['iguales'] and all(s == r['salida'] for s in salidas)
