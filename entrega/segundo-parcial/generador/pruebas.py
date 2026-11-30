"""Corre las pruebas reales del compilador y guarda sus conteos para el informe.

    python pruebas.py            (usa el .venv del backend y el node_modules del frontend)

Escribe datos/pruebas.json y ../04_Evidencias/pruebas/*.txt con la salida completa de cada comando.
Falla si algo falla: el informe nunca cita una cifra que no salió de aquí.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
from rutas import ENTREGA, REPO, TEMPORAL  # noqa: E402
BACKEND = REPO / 'backend'
FRONTEND = REPO / 'frontend'
PY = str(BACKEND / '.venv' / 'Scripts' / 'python.exe')
NODE = 'node'
SALIDA = ENTREGA / '04_Evidencias' / 'pruebas'


def correr(nombre, comando, cwd, timeout=900):
    proceso = subprocess.run(comando, cwd=cwd, capture_output=True, text=True, encoding='utf-8', errors='replace',
                             timeout=timeout)
    texto = proceso.stdout + proceso.stderr
    (SALIDA / f'{nombre}.txt').write_text(f"$ {' '.join(comando)}\n\n{texto}", encoding='utf-8')
    if proceso.returncode != 0:
        raise SystemExit(f"{nombre} falló (código {proceso.returncode}):\n{texto[-3000:]}")
    return texto


def main():
    SALIDA.mkdir(parents=True, exist_ok=True)
    datos = {}

    texto = correr('pytest', [PY, '-m', 'pytest', '-q', '-p', 'no:warnings', '-p', 'no:cacheprovider'], BACKEND)
    datos['pytest_aprobados'] = int(re.search(r'(\d+) passed', texto).group(1))
    assert 'failed' not in texto.splitlines()[-1]
    por_archivo = {}
    texto = correr('pytest_por_archivo', [PY, '-m', 'pytest', '-q', '-p', 'no:warnings', '-p', 'no:cacheprovider',
                                          '--collect-only'], BACKEND)
    for linea in texto.splitlines():
        m = re.match(r'(tests/[\w]+\.py)::', linea)
        if m:
            por_archivo[m.group(1)] = por_archivo.get(m.group(1), 0) + 1
    datos['pytest_por_archivo'] = por_archivo
    assert sum(por_archivo.values()) == datos['pytest_aprobados'], 'el conteo por archivo no cuadra'

    correr('ruff', [PY, '-m', 'ruff', 'check', '.'], BACKEND)
    datos['ruff'] = 'sin observaciones'

    archivos = sorted(str(p.relative_to(FRONTEND)) for p in (FRONTEND / 'tests').glob('*.test.mjs'))
    texto = correr('node_test', [NODE, '--test', '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', *archivos], FRONTEND)
    datos['node_aprobados'] = int(re.search(r'pass (\d+)', texto).group(1))
    assert re.search(r'fail 0', texto)
    correr('tsc', [NODE, 'node_modules/typescript/bin/tsc', '--noEmit'], FRONTEND)
    correr('eslint', [NODE, 'node_modules/eslint/bin/eslint.js', 'src'], FRONTEND)
    datos['tsc_eslint'] = 'sin errores'

    destino = Path(sys.argv[1]) if len(sys.argv) > 1 else TEMPORAL / '_mutantes' / 'backend'
    texto = correr('mutantes', [PY, str(AQUI / 'mutantes.py'), str(BACKEND), str(destino)], AQUI, timeout=1800)
    filas = [linea for linea in texto.splitlines() if linea.startswith(('MUERE', 'SOBREVIVE'))]
    datos['mutantes'] = [{'resultado': f.split()[0], 'guarda': f.split('  ')[1], 'test': f.split('  ')[2]} for f in filas]
    datos['mutantes_detectados'] = sum(1 for f in filas if f.startswith('MUERE'))
    assert datos['mutantes_detectados'] == len(filas), 'algún mutante sobrevivió'

    (AQUI / 'datos' / 'pruebas.json').write_text(json.dumps(datos, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f"pytest {datos['pytest_aprobados']} · node {datos['node_aprobados']} · "
          f"mutantes {datos['mutantes_detectados']}/{len(filas)}")


if __name__ == '__main__':
    main()
