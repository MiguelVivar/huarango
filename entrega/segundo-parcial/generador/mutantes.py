"""Mutation pass: cada guardia rota a propósito debe hacer fallar al menos un test."""
import shutil
import subprocess
import sys
from pathlib import Path

ORIGEN = Path(sys.argv[1])
DESTINO = Path(sys.argv[2])
PYTHON = str(ORIGEN / '.venv' / 'Scripts' / 'python.exe')

MUTANTES = [
    ('x / 1 sin mirar el tipo', 'huarango/modelos/optimizador.py',
     "if operador == '/' and es(derecha, 1) and tipo_izq == 'decimal':", "if operador == '/' and es(derecha, 1):"),
    ('x * 0 también en decimales', 'huarango/modelos/optimizador.py',
     "if operador == '*' and es(derecha, 0) and tipo_izq == tipo_der == 'entero':",
     "if operador == '*' and es(derecha, 0):"),
    ('x + 0 también en decimales', 'huarango/modelos/optimizador.py',
     "if operador == '+' and es(derecha, 0) and tipo_izq == tipo_der == 'entero':",
     "if operador == '+' and es(derecha, 0):"),
    ('propagación cruza etiquetas', 'huarango/modelos/optimizador.py',
     "            if op == 'LABEL':\n                self.nuevo_bloque()",
     "            if op == 'LABEL':\n                pass"),
    ('copias no se invalidan', 'huarango/modelos/optimizador.py',
     "        for copia in [c for c, original in self.copias.items() if original == destino]:\n            del self.copias[copia]",
     "        pass"),
    ('código muerto ignora los usos en IF_FALSE', 'huarango/modelos/optimizador.py',
     "elif op in UNARIOS or op in ('=', 'IF_FALSE', 'PRINT', 'PARAM'):",
     "elif op in UNARIOS or op in ('=', 'PRINT', 'PARAM'):"),
    ('código muerto elimina operaciones sin probar seguridad', 'huarango/modelos/optimizador.py',
     'if sin_uso and segura:', 'if sin_uso:'),
    ('plegado sin proteger la división entre cero', 'huarango/modelos/optimizador.py',
     "        except (operaciones.ErrorOperacion, OverflowError):\n            # No se realiza el plegado si la operacion no es segura: el error debe ocurrir al ejecutar.\n            return False, None",
     "        except OverflowError:\n            return False, None"),
    ('inalcanzable: IF_FALSE no sigue a la siguiente', 'huarango/modelos/optimizador.py',
     "                    pendientes.append(etiquetas[destino])\n                pendientes.append(indice + 1)",
     "                    pendientes.append(etiquetas[destino])"),
    ('bytecode sin límite numérico', 'huarango/modelos/bytecode.py',
     "if op in ('+', '-', '*'):", 'if False:'),
    ('bytecode: IF_FALSE sin continue', 'huarango/modelos/bytecode.py',
     "f\"    etiqueta = '{destino}'\", \"    continue\"]", "f\"    etiqueta = '{destino}'\"]"),
    ('semántico: SI une en vez de intersecar', 'huarango/modelos/semantico.py',
     'return seguras_si & seguras_sino, posibles_si | posibles_sino',
     'return seguras_si | seguras_sino, posibles_si | posibles_sino'),
    ('semántico: sin chequeo de tipos en asignaciones', 'huarango/modelos/semantico.py',
     'and not misma_familia(simbolo.tipo_declarado, nuevo):', 'and False:'),
    ('semántico: el bucle no se recorre dos veces', 'huarango/modelos/semantico.py',
     'self.bloque(nodo.cuerpo, set(seguras), posibles | posibles_cuerpo)',
     'self.bloque(nodo.cuerpo, set(seguras), set(posibles))'),
    ('TAC: SI-SINO sin GOTO al final', 'huarango/modelos/intermedio.py',
     "                self.emitir('GOTO', \"\", \"\", etiqueta_fin)\n                self.emitir('LABEL', \"\", \"\", etiqueta_sino)",
     "                self.emitir('LABEL', \"\", \"\", etiqueta_sino)"),
]

MUTANTES += [
    ('resta con cero negativo', 'huarango/modelos/optimizador.py',
     "if operador == '-' and es(derecha, 0) and tipo_izq == tipo_der == 'entero':",
     "if operador == '-' and es(derecha, 0) and conserva(tipo_izq, tipo_der):"),
    ('identidades sin comprobar rango', 'huarango/modelos/optimizador.py',
     "if op in ('+', '-', '*') and valor != '0' and not self.valor_acotado(valor, self.acotados):",
     'if False:'),
    ('multiplicar por cero borra lectura sin valor', 'huarango/modelos/optimizador.py',
     "if valor == '0' and any(self.es_nombre(a) and a not in definidas for a in (arg1, arg2)):",
     'if False:'),
]

resultados = []
for nombre, archivo, antes, despues in MUTANTES:
    if DESTINO.exists():
        shutil.rmtree(DESTINO)
    shutil.copytree(ORIGEN.parent, DESTINO.parent, dirs_exist_ok=True,
                    ignore=shutil.ignore_patterns('.venv', '__pycache__', '.pytest_cache', 'node_modules', '.next',
                                                  '.git', 'public'))
    ruta = DESTINO / archivo
    texto = ruta.read_text(encoding='utf-8')
    assert texto.count(antes) == 1, f"{nombre}: el patrón aparece {texto.count(antes)} veces"
    ruta.write_text(texto.replace(antes, despues), encoding='utf-8')
    proceso = subprocess.run([PYTHON, '-m', 'pytest', '-q', '-x', '-p', 'no:warnings', '-p', 'no:cacheprovider'],
                             cwd=DESTINO, capture_output=True, text=True, timeout=600)
    fallo = [linea for linea in proceso.stdout.splitlines() if linea.startswith('FAILED')]
    assert proceso.returncode in (0, 1), f"Fallo de infraestructura en {nombre}: {proceso.stderr}"
    assert proceso.returncode == 0 or fallo, f"No se observó un test fallido en {nombre}: {proceso.stdout}"
    resultados.append((nombre, proceso.returncode == 1, fallo[:1]))
    print(f"{'MUERE' if proceso.returncode else 'SOBREVIVE'}  {nombre}  {fallo[:1]}", flush=True)

vivos = [r for r in resultados if not r[1]]
print(f"\n{len(resultados) - len(vivos)}/{len(resultados)} mutantes detectados")
sys.exit(1 if vivos else 0)
