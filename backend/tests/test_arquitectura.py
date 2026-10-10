"""Las fronteras del MVC: el compilador (modelos) no sabe nada de HTTP ni de la forma de la respuesta."""
import ast
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent / 'huarango'

PROHIBIDOS = {
    'modelos': ('huarango.vistas', 'huarango.controladores', 'huarango.configuracion', 'fastapi', 'pydantic'),
    'vistas': ('huarango.controladores',),
}


def importaciones(archivo):
    arbol = ast.parse(archivo.read_text(encoding='utf-8'))
    for nodo in ast.walk(arbol):
        if isinstance(nodo, ast.Import):
            yield from (alias.name for alias in nodo.names)
        elif isinstance(nodo, ast.ImportFrom) and nodo.module:
            yield nodo.module


def test_capas_sin_dependencias_hacia_arriba():
    violaciones = []
    for capa, prohibidos in PROHIBIDOS.items():
        for archivo in sorted((RAIZ / capa).glob('*.py')):
            for modulo in importaciones(archivo):
                if modulo.startswith(prohibidos):
                    violaciones.append(f'{capa}/{archivo.name} importa {modulo}')
    assert violaciones == []


def test_lexer_y_parser_son_modelos():
    assert (RAIZ / 'modelos' / 'lexer.py').is_file()
    assert (RAIZ / 'modelos' / 'parser.py').is_file()
