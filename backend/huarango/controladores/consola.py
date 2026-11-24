"""Controlador de consola: compila un archivo .hua y lo imprime fase por fase, como los ejemplos de clase.

    uv run python -m huarango.controladores.consola ../ejemplos/01-aprobado.hua
"""
import sys
from pathlib import Path

from huarango.controladores.compilacion import ejecutar_codigo
from huarango.vistas.consola import texto


def main(argumentos=None):
    argumentos = sys.argv[1:] if argumentos is None else argumentos
    if len(argumentos) != 1:
        print("Uso: python -m huarango.controladores.consola <archivo.hua>", file=sys.stderr)
        return 2
    codigo = Path(argumentos[0]).read_text(encoding='utf-8')
    respuesta = ejecutar_codigo(codigo)
    sys.stdout.reconfigure(encoding='utf-8')
    print(texto(respuesta, codigo), end='')
    return 0 if respuesta['exito'] else 1


if __name__ == '__main__':
    sys.exit(main())
