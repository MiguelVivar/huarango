import logging

from fastapi.testclient import TestClient

from main import app

cliente = TestClient(app)


def test_salud():
    assert cliente.get('/api/salud').json() == {'estado': 'ok'}


def test_contrato_de_exito():
    respuesta = cliente.post('/api/ejecutar', json={'codigo': 'INICIO\nimprimir("Hola, mundo");\nFIN'})
    assert respuesta.status_code == 200
    cuerpo = respuesta.json()
    claves = {'exito', 'etapa', 'salida', 'registros', 'variables', 'tokens', 'simbolos', 'arbol', 'arbol_texto',
              'traza', 'derivacion', 'semantico', 'intermedio', 'optimizacion', 'bytecode', 'comparacion',
              'diagnosticos', 'duracion_ms'}
    assert set(cuerpo) == claves
    assert cuerpo['exito'] is True
    assert cuerpo['salida'] == ['Hola, mundo']
    assert cuerpo['tokens'][0] == {'tipo': 'INICIO', 'valor': 'INICIO', 'linea': 1, 'columna': 1}
    assert cuerpo['traza'] is None and cuerpo['derivacion'] is None
    assert cuerpo['intermedio']['cuadruplas'] == [['PRINT', '"Hola, mundo"', '', '']]
    assert cuerpo['comparacion']['iguales'] is True


def test_traza_solo_cuando_se_pide():
    cuerpo = cliente.post('/api/ejecutar', json={'codigo': 'INICIO\nx = 1;\nFIN', 'traza': True}).json()
    assert cuerpo['traza']['pasos'][-1]['accion'] == 'aceptar'
    assert cuerpo['derivacion']['simbolo'] == 'programa'


def test_gramatica():
    cuerpo = cliente.get('/api/gramatica').json()
    assert cuerpo['simbolo_inicial'] == 'programa'
    programa = {'numero': 1, 'izquierda': 'programa', 'derecha': ['INICIO', 'sentencias', 'FIN']}
    assert cuerpo['producciones'][1] == programa
    assert cuerpo['conflictos'] == {'desplazamiento_reduccion': 0, 'reduccion_reduccion': 0}


def test_contrato_de_error():
    cuerpo = cliente.post('/api/ejecutar', json={'codigo': 'INICIO\nx = ;\nFIN'}).json()
    assert cuerpo['exito'] is False
    assert cuerpo['diagnosticos'][0].keys() == {'categoria', 'mensaje', 'linea', 'columna', 'longitud'}


def test_cors_solo_para_el_frontend_local():
    permitido = cliente.options('/api/ejecutar', headers={
        'Origin': 'http://localhost:3000', 'Access-Control-Request-Method': 'POST'})
    ajeno = cliente.options('/api/ejecutar', headers={
        'Origin': 'https://ajeno.example', 'Access-Control-Request-Method': 'POST'})
    assert permitido.headers.get('access-control-allow-origin') == 'http://localhost:3000'
    assert 'access-control-allow-origin' not in ajeno.headers


def test_logs_no_contienen_codigo_ni_salida(caplog):
    secreto = 'SecretoDelAlumno123'
    with caplog.at_level(logging.INFO, logger='compilador'):
        cliente.post('/api/ejecutar', json={'codigo': f'INICIO\nimprimir("{secreto}");\nFIN'})
        cliente.post('/api/ejecutar', json={'codigo': f'INICIO\n{secreto.lower()} = ;\nFIN'})
    assert len(caplog.records) == 2
    assert 'error=sintactico linea=2' in caplog.text
    assert secreto.lower() not in caplog.text.lower()
