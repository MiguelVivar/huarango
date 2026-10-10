"""Descripción de la gramática y del lexer leída de los propios analizadores de PLY.

La documentación del frontend se genera desde aquí (`exportar_gramatica.py`), así nunca se desalinea del código.
"""
import re

from huarango.modelos import lexer as modulo_lexer
from huarango.modelos import parser as modulo_parser

CONFLICTO_SIN_RESOLVER = re.compile(r'^(\d+) (shift/reduce|reduce/reduce) conflicts?$')

# Reglas del lexer que no producen token: se reconocen para descartarlas o para reportar un error preciso.
DESCARTADAS = {
    'ignore_COMENTARIO_BLOQUE': 'Comentario de bloque: se descarta',
    'ignore_COMENTARIO_SIN_CERRAR': 'Error léxico: comentario sin cerrar',
    'ignore_COMENTARIO_LINEA': 'Comentario de línea (#): se descarta',
    'ignore_NUMERO_MAL_FORMADO': 'Error léxico: número pegado a letras',
    'ignore_DECIMAL_INCOMPLETO': 'Error léxico: decimal sin parte entera o decimal',
    'newline': 'Salto de línea: suma una línea al contador y se descarta',
}


def reglas_del_lexer():
    """Patrones en el orden en que PLY los prueba: primero las funciones (en orden de definición),
    luego las cadenas ordenadas de la expresión regular más larga a la más corta."""
    reglas = []
    for maestra in modulo_lexer.lexer.lexstateretext['INITIAL']:
        for patron in maestra.split('|(?P<'):
            nombre, _, regex = patron.removeprefix('(?P<').partition('>')
            reglas.append((nombre.removeprefix('t_'), regex[:-1]))
    resultado = []
    for nombre, regex in reglas:
        resultado.append({
            'nombre': nombre.removeprefix('ignore_'),
            'patron': regex,
            'produce_token': nombre in modulo_lexer.tokens,
            'descripcion': DESCARTADAS.get(nombre),
        })
    return resultado


def describir():
    producciones = [
        {'numero': datos['numero'], 'izquierda': datos['izquierda'], 'derecha': datos['derecha']}
        for datos in sorted(modulo_parser.PRODUCCIONES.values(), key=lambda d: d['numero'])
    ]
    conflictos = {'desplazamiento_reduccion': 0, 'reduccion_reduccion': 0}
    for mensaje in modulo_parser.bitacora.mensajes:
        coincidencia = CONFLICTO_SIN_RESOLVER.match(mensaje)
        if coincidencia:
            clave = 'desplazamiento_reduccion' if coincidencia.group(2) == 'shift/reduce' else 'reduccion_reduccion'
            conflictos[clave] = int(coincidencia.group(1))
    # En la bitácora de PLY, cada acción descartada de la tabla se marca con '!': son los conflictos que la
    # tabla de precedencia resolvió.
    resueltos = sum(1 for mensaje in modulo_parser.bitacora.mensajes if mensaje.startswith('  ! '))
    no_terminales = list(dict.fromkeys(p['izquierda'] for p in producciones[1:]))
    return {
        'metodo': 'LALR(1)',
        'simbolo_inicial': modulo_parser.start,
        'producciones': producciones,
        'no_terminales': no_terminales,
        'terminales': list(modulo_lexer.tokens),
        'precedencia': [
            {'asociatividad': asociatividad, 'tokens': list(grupo)}
            for asociatividad, *grupo in modulo_parser.precedence
        ],
        'estados': len(modulo_parser.parser.action),
        'conflictos': conflictos,
        'conflictos_resueltos_por_precedencia': resueltos,
        'lexer': reglas_del_lexer(),
        'ignorados': modulo_lexer.t_ignore,
    }
