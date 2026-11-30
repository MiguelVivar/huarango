"""Congela los resultados reales del compilador para el informe (Huarango, 2.º parcial).

    <repo>/backend/.venv/Scripts/python.exe resultados.py

Se niega a trabajar si backend/ o ejemplos/ tienen cambios sin confirmar: todo lo que el informe
afirma sale del commit registrado. Escribe:
  - datos/resultados.json   respuestas de /api/ejecutar para la consigna y las cinco pruebas
  - datos/fragmentos.json   fragmentos de código fuente (archivo, líneas, commit) citados en el informe
  - ../04_Evidencias/consola/*.txt   la salida de consola de cada programa, como los scripts de clase
"""
import ast
import json
import platform
import subprocess
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
from rutas import ENTREGA, REPO  # noqa: E402
sys.path.insert(0, str(REPO / 'backend'))

from huarango.controladores.compilacion import ejecutar_codigo  # noqa: E402
from huarango.vistas.consola import texto as texto_consola  # noqa: E402

PROGRAMAS = [
    ('consigna', '01-aprobado.hua', 'Programa oficial de la guía'),
    ('prueba1', '09-aritmetica-asignaciones.hua', 'Prueba 1: operaciones aritméticas y asignaciones'),
    ('prueba2', '10-si-sino.hua', 'Prueba 2: estructura SI-SINO'),
    ('prueba3', '11-plegado-propagacion.hua', 'Prueba 3: plegado y propagación de constantes'),
    ('prueba4', '12-codigo-muerto.hua', 'Prueba 4: eliminación de código muerto'),
    ('prueba5', '13-errores-semanticos.hua', 'Prueba 5: errores semánticos'),
]

# (clave, archivo, nombre de la función o clase.método)
FRAGMENTOS = [
    ('sem_tabla', 'backend/huarango/modelos/semantico.py', 'TablaSimbolos'),
    ('sem_asignacion', 'backend/huarango/modelos/semantico.py', 'AnalizadorSemantico.asignacion'),
    ('sem_variable', 'backend/huarango/modelos/semantico.py', 'AnalizadorSemantico.variable'),
    ('sem_operacion', 'backend/huarango/modelos/semantico.py', 'AnalizadorSemantico.operacion'),
    ('sem_sentencia', 'backend/huarango/modelos/semantico.py', 'AnalizadorSemantico.sentencia'),
    ('tac_nuevo_temporal', 'backend/huarango/modelos/intermedio.py', 'GeneradorTAC.nuevo_temporal'),
    ('tac_expresion', 'backend/huarango/modelos/intermedio.py', 'GeneradorTAC.generar_expresion'),
    ('tac_sentencia', 'backend/huarango/modelos/intermedio.py', 'GeneradorTAC.generar_sentencia'),
    ('opt_plegar', 'backend/huarango/modelos/optimizador.py', 'OptimizadorTAC.plegar_constantes'),
    ('opt_propagar', 'backend/huarango/modelos/optimizador.py', 'OptimizadorTAC.propagar_constantes'),
    ('opt_algebraica', 'backend/huarango/modelos/optimizador.py', 'OptimizadorTAC.simplificar_operacion'),
    ('opt_muerto', 'backend/huarango/modelos/optimizador.py', 'OptimizadorTAC.eliminar_codigo_muerto'),
    ('opt_saltos', 'backend/huarango/modelos/optimizador.py', 'OptimizadorTAC.simplificar_saltos_constantes'),
    ('opt_inalcanzable', 'backend/huarango/modelos/optimizador.py', 'OptimizadorTAC.eliminar_codigo_inalcanzable'),
    ('opt_optimizar', 'backend/huarango/modelos/optimizador.py', 'OptimizadorTAC.optimizar'),
    ('opt_comparacion', 'backend/huarango/modelos/optimizador.py', 'OptimizadorTAC.comparacion'),
    ('bc_traducir', 'backend/huarango/modelos/bytecode.py', 'GeneradorPythonBytecode.traducir'),
    ('bc_fuente', 'backend/huarango/modelos/bytecode.py', 'GeneradorPythonBytecode.generar_codigo_fuente'),
    ('bc_objeto', 'backend/huarango/modelos/bytecode.py', 'GeneradorPythonBytecode.generar_objeto_codigo'),
    ('ctl_comparar', 'backend/huarango/controladores/compilacion.py', 'comparar_ejecuciones'),
]


def git(*argumentos):
    return subprocess.run(['git', '-C', str(REPO), *argumentos], capture_output=True, text=True, check=True,
                          encoding='utf-8').stdout


def fragmento(archivo, nombre):
    texto = git('show', f'HEAD:{archivo}')
    arbol = ast.parse(texto)
    partes = nombre.split('.')
    nodos = arbol.body
    encontrado = None
    for parte in partes:
        encontrado = next((n for n in nodos if isinstance(n, (ast.FunctionDef, ast.ClassDef)) and n.name == parte), None)
        if encontrado is None:
            raise SystemExit(f"No existe {nombre} en {archivo}")
        nodos = encontrado.body
    inicio = (encontrado.decorator_list[0].lineno if encontrado.decorator_list else encontrado.lineno)
    lineas = texto.splitlines()[inicio - 1:encontrado.end_lineno]
    return {'archivo': archivo, 'nombre': nombre, 'desde': inicio, 'hasta': encontrado.end_lineno, 'lineas': lineas}


def main():
    sucio = git('status', '--porcelain', '--', 'backend', 'ejemplos', 'frontend/src')
    if sucio.strip():
        raise SystemExit(f"Hay cambios sin confirmar en el compilador; confirma antes de generar evidencias:\n{sucio}")
    commit = git('rev-parse', '--short', 'HEAD').strip()
    rama = git('rev-parse', '--abbrev-ref', 'HEAD').strip()
    fecha = git('log', '-1', '--format=%cd', '--date=format:%Y-%m-%d %H:%M').strip()

    datos = AQUI / 'datos'
    datos.mkdir(exist_ok=True)
    consola = ENTREGA / '04_Evidencias' / 'consola'
    consola.mkdir(parents=True, exist_ok=True)

    resultados = {'commit': commit, 'rama': rama, 'fecha_commit': fecha, 'python': platform.python_version(),
                  'programas': {}}
    for clave, archivo, titulo in PROGRAMAS:
        codigo = (REPO / 'ejemplos' / archivo).read_text(encoding='utf-8').replace('\r\n', '\n')
        respuesta = ejecutar_codigo(codigo)
        respuesta.pop('arbol', None)
        resultados['programas'][clave] = {'archivo': archivo, 'titulo': titulo, 'codigo': codigo, 'respuesta': respuesta}
        (consola / f"{clave}_{archivo.replace('.hua', '')}.txt").write_text(texto_consola(respuesta, codigo),
                                                                              encoding='utf-8')

    c = resultados['programas']['consigna']['respuesta']
    assert c['exito'] and c['salida'] == ['APROBADO'], 'la consigna debe imprimir APROBADO'
    assert c['comparacion']['iguales'], 'la consigna debe conservar su comportamiento'
    p5 = resultados['programas']['prueba5']['respuesta']
    assert not p5['exito'] and p5['etapa'] == 'semantico', 'la prueba 5 debe detenerse en el semántico'

    (datos / 'resultados.json').write_text(json.dumps(resultados, ensure_ascii=False, indent=1, default=str),
                                           encoding='utf-8')
    fragmentos = {clave: {**fragmento(archivo, nombre), 'commit': commit} for clave, archivo, nombre in FRAGMENTOS}
    (datos / 'fragmentos.json').write_text(json.dumps(fragmentos, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f"resultados del commit {commit}: {len(PROGRAMAS)} programas, {len(fragmentos)} fragmentos")


if __name__ == '__main__':
    main()
