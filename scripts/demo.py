"""Arranque y comprobación de la demo académica, sin dependencias Python externas."""
import argparse
import json
import os
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
CASOS = (
    ('01-aprobado.hua', ['APROBADO'], 15.5, None),
    ('02-desaprobado.hua', ['DESAPROBADO'], 8.5, None),
    ('03-desaprobado-adicional.hua', ['DESAPROBADO'], 9.5, None),
    ('04-contador.hua', ['1', '2', '3'], None, None),
    ('05-precedencia.hua', ['14', '20', '3.5'], None, None),
    ('06-error-lexico.hua', [], None, 'lexico'),
    ('07-error-sintactico.hua', [], None, 'sintactico'),
    ('08-bucle-infinito.hua', [], None, 'limite'),
)


def consultar(puerto, ruta, payload=None):
    datos = json.dumps(payload).encode('utf-8') if payload is not None else None
    solicitud = urllib.request.Request(
        f'http://127.0.0.1:{puerto}{ruta}', data=datos,
        headers={'Content-Type': 'application/json'} if datos is not None else {},
    )
    with urllib.request.urlopen(solicitud, timeout=15) as respuesta:
        return json.load(respuesta)


def verificar(puerto):
    if consultar(puerto, '/api/salud') != {'estado': 'ok'}:
        raise RuntimeError('El servicio no respondió con salud válida')
    resultados = []
    for archivo, salida, promedio, categoria in CASOS:
        codigo = (RAIZ / 'ejemplos' / archivo).read_text(encoding='utf-8')
        respuesta = consultar(puerto, '/api/ejecutar', {'codigo': codigo, 'traza': True})
        comprobaciones = [respuesta['salida'] == salida]
        if categoria is None:
            comprobaciones.append(respuesta['exito'] is True)
        else:
            comprobaciones += [respuesta['exito'] is False,
                               any(d['categoria'] == categoria for d in respuesta['diagnosticos'])]
        if promedio is not None:
            comprobaciones += [respuesta['variables']['promedio']['valor'] == promedio,
                               respuesta['variables']['continuar']['valor'] == 0,
                               respuesta['traza']['pasos'][-1]['accion'] == 'aceptar']
        if categoria in ('lexico', 'sintactico'):
            comprobaciones += [respuesta['arbol'] is None, respuesta['variables'] == {}]
        resultados.append({'archivo': archivo, 'ok': all(comprobaciones), 'respuesta': respuesta})
    posterior = consultar(puerto, '/api/ejecutar', {'codigo': 'INICIO\nimprimir("sigo vivo");\nFIN'})
    resultados.append({'archivo': 'disponibilidad-posterior', 'ok': posterior['salida'] == ['sigo vivo']
                       and posterior['exito'], 'respuesta': posterior})
    resumen = {'puerto': puerto, 'total': len(resultados), 'aprobados': sum(r['ok'] for r in resultados),
               'casos': resultados}
    print(json.dumps(resumen, ensure_ascii=False, indent=2))
    if resumen['aprobados'] != resumen['total']:
        raise RuntimeError('Una comprobación de la demo falló')
    return resumen


def compose(args, opciones):
    entorno = dict(os.environ, PUERTO=str(args.puerto))
    subprocess.run(['docker', 'compose', '-f', str(RAIZ / 'compose.yaml'), '-p', args.proyecto, *opciones],
                   cwd=RAIZ, env=entorno, check=True)


def puerto_valido(texto):
    puerto = int(texto)
    if not 1 <= puerto <= 65535:
        raise argparse.ArgumentTypeError('El puerto debe estar entre 1 y 65535')
    return puerto


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('accion', choices=('iniciar', 'verificar', 'detener'))
    parser.add_argument('--puerto', type=puerto_valido, default=3210)
    parser.add_argument('--proyecto', default='huarango-entrega')
    parser.add_argument('--sin-build', action='store_true',
                        help='Usar imágenes ya preparadas; no descargar ni construir')
    args = parser.parse_args()
    if args.accion == 'verificar':
        verificar(args.puerto)
    elif args.accion == 'detener':
        compose(args, ['down'])
    else:
        compose(args, ['up', '--detach', '--wait', '--wait-timeout', '120',
                       *(['--no-build', '--pull', 'never'] if args.sin_build else ['--build'])])
        verificar(args.puerto)
        print(f'Demo verificada: http://localhost:{args.puerto}/editor')


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, KeyError, urllib.error.URLError, subprocess.CalledProcessError, RuntimeError) as error:
        print(f'No se pudo completar la demo: {error}', file=sys.stderr)
        sys.exit(1)
