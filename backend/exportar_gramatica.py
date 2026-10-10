"""Escribe la gramática y las reglas del lexer en el frontend para que la documentación las muestre.

Uso: uv run python exportar_gramatica.py
Un test comprueba que el archivo exportado coincide con los analizadores actuales.
"""
import json
from pathlib import Path

from huarango.modelos.gramatica import describir

DESTINO = Path(__file__).resolve().parent.parent / 'frontend' / 'src' / 'lib' / 'gramatica.json'


def contenido():
    return json.dumps(describir(), ensure_ascii=False, indent=2) + '\n'


if __name__ == '__main__':
    DESTINO.write_text(contenido(), encoding='utf-8')
    print(f'Gramática exportada a {DESTINO}')
