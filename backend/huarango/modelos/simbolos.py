"""Tabla de símbolos del análisis léxico."""


def tabla_de_simbolos(tokens):
    """Cada identificador distinto: dónde aparece primero, en qué líneas y cuántas veces.

    Recibe los tokens ya convertidos a diccionario (tipo, valor, linea, columna).
    """
    tabla = {}
    for tok in tokens:
        if tok['tipo'] != 'IDENTIFICADOR':
            continue
        entrada = tabla.setdefault(tok['valor'], {
            'nombre': tok['valor'], 'linea': tok['linea'], 'columna': tok['columna'], 'apariciones': 0, 'lineas': [],
        })
        entrada['apariciones'] += 1
        if tok['linea'] not in entrada['lineas']:
            entrada['lineas'].append(tok['linea'])
    return list(tabla.values())
