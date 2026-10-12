"""Capturas reales del compilador para la presentación: fragmentos del código y salidas del backend.

Ejecutar con el entorno del backend (usa huarango y pygments de sus dependencias de desarrollo):

    backend/.venv/Scripts/python scripts/capturas_codigo.py --salida <evidencias>/codigo

Cada fragmento se toma del commit actual (HEAD) con sus números de línea reales; el script se niega a
trabajar si el archivo tiene cambios sin confirmar o si la línea inicial ya no contiene la marca
esperada. Las salidas se obtienen ejecutando el backend en este momento, no se escriben a mano.
Edge headless fotografía cada tarjeta con capturar_tarjetas.mjs, recortada al borde exacto de la tarjeta.
"""

import argparse
import hashlib
import html
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import ClassVar

from pygments import lex
from pygments.lexer import RegexLexer
from pygments.lexers import PythonLexer, TypeScriptLexer
from pygments.token import Comment, Keyword, Name, Number, Operator, String, Token

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / "backend"))

from huarango.controladores.compilacion import ejecutar_codigo, tokenizar  # noqa: E402
from huarango.modelos.gramatica import describir  # noqa: E402

FONDO = "#1C1622"
TEXTO = "#FBFAF6"
COLORES = [
    (String.Doc, "#20C4FF"),
    (Comment, "#B9AFC4"),
    (String, "#2BF27A"),
    (Number, "#FF7A00"),
    (Keyword, "#FF2D8F"),
    (Operator.Word, "#FF2D8F"),
    (Name.Function, "#FFE300"),
    (Name.Class, "#FFE300"),
    (Name.Decorator, "#FF7A00"),
    (Name.Builtin, "#20C4FF"),
]


class HuarangoLexer(RegexLexer):
    """Solo para colorear los ejemplos .hua; el análisis real lo hace lexer.py con PLY."""

    tokens: ClassVar[dict] = {
        "root": [
            (r"\s+", Token.Text),
            (r"\b(INICIO|FIN|MIENTRAS|SINO|SI)\b", Keyword),
            (r"\b(imprimir|registrar|raiz)\b", Name.Function),
            (r'"[^"\n]*"', String),
            (r"[0-9]+(\.[0-9]+)?", Number),
            (r"[A-Za-z_][A-Za-z_0-9]*", Token.Name),
            (r".", Operator),
        ]
    }


# (id, ruta, desde, hasta, líneas resaltadas, texto que debe estar en la línea inicial)
FRAGMENTOS = [
    ("ejemplo-a", "ejemplos/01-aprobado.hua", 1, 14, [3, 5, 12, 14], "INICIO"),
    ("ejemplo-b", "ejemplos/01-aprobado.hua", 15, 29, [16, 20, 22, 26, 29], ""),
    ("compilacion-fases", "backend/huarango/controladores/compilacion.py", 31, 47, [32, 35, 41, 44], "# 1."),
    (
        "compilacion-ejecucion",
        "backend/huarango/controladores/compilacion.py",
        50,
        65,
        [53, 55, 57, 62, 64],
        "programa = sintactico.programa",
    ),
    ("lexer-reservadas", "backend/huarango/modelos/lexer.py", 7, 19, [14, 15], "# 1. PALABRAS"),
    ("lexer-tokens", "backend/huarango/modelos/lexer.py", 21, 28, [22, 28], "# 2. TOKENS"),
    ("lexer-operadores", "backend/huarango/modelos/lexer.py", 30, 45, [31, 37, 44], "# 3. OPERADORES"),
    ("lexer-dos-caracteres", "backend/huarango/modelos/lexer.py", 48, 61, [49, 50, 51], "# 4. OPERADORES"),
    ("lexer-numeros", "backend/huarango/modelos/lexer.py", 118, 129, [120, 121, 127, 128], "# 7. NÚMERO"),
    ("lexer-identificador", "backend/huarango/modelos/lexer.py", 155, 166, [157, 158, 159], "# 10."),
    ("lexer-ignorar", "backend/huarango/modelos/lexer.py", 169, 176, [170, 176], "# 11."),
    ("lexer-construir", "backend/huarango/modelos/lexer.py", 208, 216, [209, 213, 215], "# 14."),
    ("lexer-error", "backend/huarango/modelos/lexer.py", 180, 195, [180, 193, 194, 195], "def t_error"),
    ("simbolos", "backend/huarango/modelos/simbolos.py", 4, 19, [11, 16, 17], "def tabla_de_simbolos"),
    ("parser-precedencia", "backend/huarango/modelos/parser.py", 17, 25, [19, 20, 21, 22], "# 1. PRECEDENCIA"),
    ("parser-programa", "backend/huarango/modelos/parser.py", 45, 59, [47, 52, 53, 58], "# 2. PROGRAMA"),
    ("parser-sentencias", "backend/huarango/modelos/parser.py", 62, 79, [63, 73, 74, 78], "def p_sentencia"),
    ("parser-control", "backend/huarango/modelos/parser.py", 99, 108, [100, 101, 107], "def p_si"),
    ("parser-bloque", "backend/huarango/modelos/parser.py", 130, 132, [131], "def p_bloque"),
    ("parser-condicion", "backend/huarango/modelos/parser.py", 135, 143, [141, 143], "# 4. CONDICIONES"),
    ("parser-expresiones", "backend/huarango/modelos/parser.py", 146, 160, [148, 150, 155, 159], "# 5. EXPRESIONES"),
    ("parser-hojas", "backend/huarango/modelos/parser.py", 168, 186, [169, 170, 176, 186], "def p_expresion_agrupada"),
    ("parser-pista", "backend/huarango/modelos/parser.py", 286, 297, [290, 291], "if anterior is None"),
    (
        "parser-recuperacion",
        "backend/huarango/modelos/parser.py",
        335,
        344,
        [335, 339, 342, 343, 344],
        "# Recuperación",
    ),
    ("parser-analizar", "backend/huarango/modelos/parser.py", 484, 496, [485, 490, 496], "global contexto"),
    ("arbol-sentencias", "backend/huarango/modelos/arbol.py", 4, 18, [5, 6, 7, 11, 16], "@dataclass"),
    ("arbol-control", "backend/huarango/modelos/arbol.py", 31, 48, [32, 39, 45], "@dataclass"),
    ("interprete-limites", "backend/huarango/modelos/interprete.py", 9, 16, [11, 12], "@dataclass"),
    ("interprete-paso", "backend/huarango/modelos/interprete.py", 55, 61, [57, 60], "def contar_paso"),
    ("interprete-sentencias", "backend/huarango/modelos/interprete.py", 63, 76, [66, 67, 70, 76], "# 1. SENTENCIAS"),
    (
        "interprete-control",
        "backend/huarango/modelos/interprete.py",
        94,
        103,
        [95, 96, 98, 101, 102],
        "def ejecutar_si",
    ),
    ("interprete-evaluar", "backend/huarango/modelos/interprete.py", 106, 122, [108, 112, 121, 122], "def evaluar"),
    ("interprete-operar", "backend/huarango/modelos/interprete.py", 130, 145, [131, 132, 137, 143, 144], "def operar"),
    ("interprete-comparar", "backend/huarango/modelos/interprete.py", 174, 188, [177, 181, 186], "def comparar"),
    ("errores", "backend/huarango/modelos/errores.py", 10, 26, [11, 19, 25], "@dataclass"),
    ("api-ejecutar", "backend/huarango/controladores/api.py", 27, 39, [27, 28, 30, 33, 39], "@rutas.post"),
    ("test-oficiales", "backend/tests/test_compilador.py", 56, 62, [57, 58, 59], "@pytest.mark.parametrize"),
    # Interfaz: solo el código que conecta el navegador con el compilador.
    ("front-api", "frontend/src/lib/api.ts", 79, 90, [79, 80, 81, 83, 89], "export async function ejecutar"),
    ("front-proxy", "frontend/src/app/api/ejecutar/route.ts", 1, 18, [1, 5, 8, 11, 16], "const BACKEND_URL"),
    ("front-marcas", "frontend/src/components/editor-codigo.tsx", 267, 278, [267, 272, 273, 277], "const marcas"),
]


def git(*args):
    return subprocess.check_output(["git", *args], cwd=RAIZ)


def ultimo_cambio(*rutas):
    """Commit que dejó estos archivos como están: no cambia si después solo se tocan scripts o documentos."""
    return git("log", "-1", "--format=%H", "HEAD", "--", *rutas).decode().strip()


def color(tipo):
    while tipo is not Token:
        for base, valor in COLORES:
            if tipo is base:
                return valor
        tipo = tipo.parent
    return None


def lineas_coloreadas(ruta, contenido):
    if ruta.endswith(".hua"):
        lexer = HuarangoLexer()
    elif ruta.endswith((".ts", ".tsx")):
        lexer = TypeScriptLexer()
    else:
        lexer = PythonLexer()
    lineas, actual = [], []
    for tipo, valor in lex(contenido, lexer):
        partes = valor.split("\n")
        for indice, parte in enumerate(partes):
            if indice:
                lineas.append(actual)
                actual = []
            if parte:
                actual.append((color(tipo), parte))
    lineas.append(actual)
    return lineas


def html_tarjeta(titulo, detalle, filas, ancho_numero):
    cuerpo = []
    for numero, segmentos, resaltada in filas:
        texto = "".join(
            f'<span style="color:{c}">{html.escape(t)}</span>' if c else html.escape(t) for c, t in segmentos
        )
        clase = "l r" if resaltada else "l"
        n = "" if numero is None else str(numero)
        plano = "".join(t for _, t in segmentos)
        sangria = len(plano) - len(plano.lstrip(" ")) + 4  # Si la línea se ajusta, sigue bajo su propio código.
        cuerpo.append(
            f'<div class="{clase}"><span class="n">{n:>{ancho_numero}}</span>'
            f'<span class="x" style="padding-left:{sangria}ch;text-indent:-{sangria}ch">{texto or " "}</span></div>'
        )
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>
html,body{{margin:0;background:#120E17}}
.t{{display:inline-block;margin:24px;background:{FONDO};color:{TEXTO};font-family:Consolas,'Cascadia Mono',monospace;
font-size:20px;line-height:1.3;border-top:6px solid #FFE300}}
.h{{display:flex;gap:28px;justify-content:space-between;padding:10px 22px 8px;background:#120E17;color:#B9AFC4;
font-size:15px}}
.h b{{color:{TEXTO};font-weight:700}}
.c{{padding:10px 22px 12px 0}}
/* Las líneas largas se ajustan como en un editor con ajuste de línea (sangría colgante): el texto no cambia. */
.l{{display:flex;padding-left:12px;border-left:6px solid transparent}}
.x{{white-space:pre-wrap;overflow-wrap:anywhere;box-sizing:border-box;max-width:78ch}}
.r{{background:#2E2438;border-left-color:#FFE300}}
.n{{flex:none;white-space:pre;color:#7E7489;margin-right:20px;text-align:right}}
</style></head><body><div class="t"><div class="h"><b>{html.escape(titulo)}</b><span>{html.escape(detalle)}</span></div>
<div class="c">{"".join(cuerpo)}</div></div></body></html>"""


def fragmentos_de_codigo(commit):
    salida = []
    for ident, ruta, desde, hasta, resaltar, marca in FRAGMENTOS:
        contenido = git("show", f"{commit}:{ruta}").decode("utf-8")
        actual = (RAIZ / ruta).read_text(encoding="utf-8")
        if actual.replace("\r\n", "\n") != contenido.replace("\r\n", "\n"):
            raise RuntimeError(f"{ruta} tiene cambios sin confirmar: las capturas deben salir del commit")
        contenido = contenido.replace("\r\n", "\n")
        lineas = lineas_coloreadas(ruta, contenido)
        crudas = contenido.split("\n")
        if marca and marca not in crudas[desde - 1]:
            raise RuntimeError(f"{ident}: la línea {desde} de {ruta} ya no contiene {marca!r}")
        if not set(resaltar) <= set(range(desde, hasta + 1)):
            raise RuntimeError(f"{ident}: hay líneas resaltadas fuera del fragmento")
        filas = [(n, lineas[n - 1], n in resaltar) for n in range(desde, hasta + 1)]
        salida.append(
            {
                "id": ident,
                "tipo": "codigo",
                "ruta": ruta,
                "desde": desde,
                "hasta": hasta,
                "resaltar": resaltar,
                "sha256_archivo": hashlib.sha256(contenido.encode("utf-8")).hexdigest(),
                "texto": "\n".join(crudas[desde - 1 : hasta]),
                "commit_archivo": ultimo_cambio(ruta),
                "html": html_tarjeta(
                    ruta.removeprefix("backend/huarango/"),
                    f"líneas {desde}–{hasta} · {ultimo_cambio(ruta)[:7]}",
                    filas,
                    len(str(hasta)),
                ),
            }
        )
    return salida


def leer(nombre):
    return (RAIZ / "ejemplos" / nombre).read_text(encoding="utf-8")


def terminal_tokens():
    filas, errores = tokenizar(leer("01-aprobado.hua"))
    lineas = [f"{'LÍN:COL':<9}{'TOKEN':<16}VALOR"]
    for fila in filas[:12]:
        posicion = f"{fila['linea']}:{fila['columna']}"
        lineas.append(f"{posicion:<9}{fila['tipo']:<16}{fila['valor']!r}")
    lineas += ["...", f"{len(filas)} tokens · {len(errores)} errores léxicos"]
    return "filas, errores = tokenizar(leer('ejemplos/01-aprobado.hua'))", lineas


def terminal_simbolos():
    respuesta = ejecutar_codigo(leer("01-aprobado.hua"))
    lineas = [f"{'NOMBRE':<11}{'PRIMERA':<10}{'VECES':<7}LÍNEAS"]
    for s in respuesta["simbolos"]:
        primera = f"{s['linea']}:{s['columna']}"
        lineas.append(f"{s['nombre']:<11}{primera:<10}{s['apariciones']:<7}{s['lineas']}")
    lineas += ["", "Variables al terminar (otra tabla: el entorno de ejecución):"]
    for nombre, dato in respuesta["variables"].items():
        lineas.append(f"  {nombre:<10}{dato['tipo']:<9}{dato['valor']}")
    return "respuesta = ejecutar_codigo(leer('ejemplos/01-aprobado.hua'))", lineas


def dibujar_arbol(nodo, prefijo="", ultimo=True, raiz=True, etiqueta=""):
    nombre = nodo["tipo"]
    detalle = nodo.get("nombre") or nodo.get("operador") or ("" if "valor" not in nodo else repr(nodo["valor"]))
    texto = f"{etiqueta}{nombre}" + (f"  {detalle}" if detalle != "" else "")
    lineas = [texto if raiz else prefijo + ("└─ " if ultimo else "├─ ") + texto]
    hijos = []
    for campo, valor in nodo.items():
        if campo in ("tipo", "linea", "columna"):
            continue
        if isinstance(valor, dict):
            hijos.append((campo, valor))
        elif isinstance(valor, list):
            hijos += [(campo, v) for v in valor if isinstance(v, dict)]
    siguiente = "" if raiz else prefijo + ("   " if ultimo else "│  ")
    for indice, (campo, hijo) in enumerate(hijos):
        marca = "" if campo == "sentencias" else f"{campo}: "
        lineas += dibujar_arbol(hijo, siguiente, indice == len(hijos) - 1, False, marca)
    return lineas


def terminal_ast():
    programa = "INICIO\nx = (2 + 3) * 4;\nSI (x >= 11) { imprimir(x); }\nFIN"
    respuesta = ejecutar_codigo(programa)
    lineas = [f"programa = {programa!r}", "", "respuesta['arbol']:"]
    lineas += dibujar_arbol(respuesta["arbol"])
    lineas += ["", f"salida: {respuesta['salida']}"]
    return "respuesta = ejecutar_codigo(programa)", lineas


def terminal_traza():
    respuesta = ejecutar_codigo(leer("01-aprobado.hua"), trazar=True)
    pasos = respuesta["traza"]["pasos"]
    reglas = {p["numero"]: p for p in describir()["producciones"]}

    def fila(numero, paso):
        accion = paso["accion"].upper()
        if paso["accion"] == "reducir":
            regla = reglas[paso["regla"]]
            detalle = f"R{regla['numero']}: {regla['izquierda']} → {' '.join(regla['derecha']) or 'ε'}"
        elif paso["accion"] == "desplazar":
            detalle = f"ir a {paso['ir_a']}"
        else:
            detalle = ""
        return f"{numero:>4}  {accion:<10}{paso['entrada'][0]:<15}{detalle}"

    conteo = {a: sum(p["accion"] == a for p in pasos) for a in ("desplazar", "reducir", "aceptar")}
    lineas = [f"{'#':>4}  {'ACCIÓN':<10}{'ENTRADA':<15}REGLA / ESTADO"]
    lineas += [fila(i, p) for i, p in enumerate(pasos[:8], start=1)]
    lineas.append("   ...")
    lineas += [fila(i, p) for i, p in enumerate(pasos[-3:], start=len(pasos) - 2)]
    resumen = (
        f"{len(pasos)} pasos: {conteo['desplazar']} desplazamientos, {conteo['reducir']} reducciones, "
        f"{conteo['aceptar']} aceptación"
    )
    lineas += ["", resumen]
    return "respuesta = ejecutar_codigo(leer('ejemplos/01-aprobado.hua'), trazar=True)", lineas


def terminal_casos():
    lineas = []
    for archivo in ("01-aprobado.hua", "02-desaprobado.hua", "03-desaprobado-adicional.hua"):
        r = ejecutar_codigo(leer(archivo))
        v = {nombre: dato["valor"] for nombre, dato in r["variables"].items()}
        lineas += [
            f"▸ {archivo}",
            f"  notas    {v['nota1']}, {v['nota2']}, {v['parcial']}, {v['final']}",
            f"  promedio {v['promedio']}   continuar {v['continuar']}",
            f"  salida   {r['salida']}   exito {r['exito']}",
            "",
        ]
    return "for archivo in ejemplos: ejecutar_codigo(leer(archivo))", lineas[:-1]


def terminal_programas():
    lineas = []
    for archivo in ("04-contador.hua", "05-precedencia.hua"):
        fuente = leer(archivo).strip("\n").split("\n")
        r = ejecutar_codigo(leer(archivo))
        lineas += [f"▸ {archivo}", *("  " + linea for linea in fuente), f"  salida → {r['salida']}", ""]
    return "ejecutar_codigo(leer(archivo))", lineas[:-1]


def terminal_errores():
    lineas = []
    for archivo in ("06-error-lexico.hua", "07-error-sintactico.hua", "08-bucle-infinito.hua"):
        r = ejecutar_codigo(leer(archivo))
        d = r["diagnosticos"][0]
        lineas += [
            f"▸ {archivo}   exito {r['exito']}   etapa {r['etapa']}",
            f"  [{d['categoria']}] línea {d['linea']}, columna {d['columna']}",
            f"  {d['mensaje']}",
            f"  salida {r['salida']}   AST {'sí' if r['arbol'] else 'no'}",
            "",
        ]
    return "ejecutar_codigo(leer(archivo))['diagnosticos']", lineas[:-1]


def terminal_pytest():
    entorno = dict(os.environ, PYTHONDONTWRITEBYTECODE="1")
    python = sys.executable
    detalle = subprocess.run(
        [python, "-m", "pytest", "-v", "-p", "no:cacheprovider", "tests/test_compilador.py", "-k", "oficiales"],
        cwd=RAIZ / "backend",
        env=entorno,
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    ).stdout
    total = subprocess.run(
        [python, "-m", "pytest", "-q", "-p", "no:cacheprovider"],
        cwd=RAIZ / "backend",
        env=entorno,
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    ).stdout
    pruebas = [linea.split("::", 1)[1] for linea in detalle.splitlines() if "PASSED" in linea]
    lineas = [linea.replace(" PASSED", "").split(" [")[0] + "  PASSED" for linea in pruebas]
    resumen = [linea for linea in total.splitlines() if " passed" in linea][-1].strip("= ")
    lineas += ["", "$ pytest -q   (suite completa del backend)", resumen]
    return '$ pytest -v tests/test_compilador.py -k "oficiales"', lineas


def terminal_http():
    sys.path.insert(0, str(RAIZ / "backend"))
    from fastapi.testclient import TestClient

    from main import app

    codigo = leer("04-contador.hua")
    with TestClient(app) as cliente:
        r = cliente.post("/api/ejecutar", json={"codigo": codigo, "traza": False})
    datos = r.json()
    lineas = [f"HTTP {r.status_code}  {r.headers['content-type']}", "", "{"]
    for clave, valor in datos.items():
        if clave == "tokens":
            texto = f"[ … {len(valor)} tokens … ]"
        elif clave == "arbol":
            texto = "{ … AST … }" if valor else "null"
        elif clave == "simbolos":
            texto = f"[ … {len(valor)} {'símbolo' if len(valor) == 1 else 'símbolos'} … ]"
        else:
            texto = json.dumps(valor, ensure_ascii=False)
        if len(texto) > 58:
            texto = texto[:55] + " …"
        lineas.append(f'  "{clave}": {texto},')
    lineas[-1] = lineas[-1].removesuffix(",")
    lineas.append("}")
    return 'POST /api/ejecutar  {"codigo": <04-contador.hua>, "traza": false}', lineas


TERMINALES = {
    "salida-tokens": terminal_tokens,
    "salida-simbolos": terminal_simbolos,
    "salida-ast": terminal_ast,
    "salida-traza": terminal_traza,
    "salida-casos": terminal_casos,
    "salida-programas": terminal_programas,
    "salida-errores": terminal_errores,
    "salida-pytest": terminal_pytest,
    "salida-http": terminal_http,
}


def salidas():
    if git("status", "--porcelain", "--", "backend", "ejemplos").strip():
        raise RuntimeError("backend/ o ejemplos/ tienen cambios sin confirmar: las salidas deben salir del commit")
    commit = ultimo_cambio("backend", "ejemplos")
    resultado = []
    for ident, funcion in TERMINALES.items():
        comando, lineas = funcion()
        filas = [(None, [("#FFE300", comando)], False), (None, [], False)]
        filas += [(None, [(None, linea)], False) for linea in lineas]
        resultado.append(
            {
                "id": ident,
                "tipo": "salida",
                "comando": comando,
                "texto": "\n".join(lineas),
                "commit_backend": commit,
                "html": html_tarjeta("Salida real del backend", f"backend {commit[:7]}", filas, 0),
            }
        )
    return resultado


def metricas(commit):
    gramatica = describir()
    archivos = [r for r in git("ls-files", "backend/huarango").decode().split() if r.endswith(".py")]
    lineas = {
        r.removeprefix("backend/huarango/"): git("show", f"{commit}:{r}").decode("utf-8").count("\n") for r in archivos
    }
    return {
        "metodo": gramatica["metodo"],
        "producciones": len(gramatica["producciones"]) - 1,
        "terminales": len(gramatica["terminales"]),
        "no_terminales": len(gramatica["no_terminales"]),
        "estados": gramatica["estados"],
        "conflictos": gramatica["conflictos"],
        "conflictos_resueltos_por_precedencia": gramatica["conflictos_resueltos_por_precedencia"],
        "lineas_por_archivo": {k: v for k, v in lineas.items() if v},
        "lineas_backend": sum(lineas.values()),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--salida", required=True)
    parser.add_argument("--navegador", default="C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe")
    args = parser.parse_args()
    destino = Path(args.salida)
    destino.mkdir(parents=True, exist_ok=True)
    commit = git("rev-parse", "HEAD").decode().strip()
    elementos = fragmentos_de_codigo(commit) + salidas()
    with tempfile.TemporaryDirectory(prefix="huarango-capturas-") as temporal:
        for elemento in elementos:
            (Path(temporal) / f"{elemento['id']}.html").write_text(elemento.pop("html"), encoding="utf-8")
        medidas = subprocess.run(
            ["node", str(RAIZ / "scripts" / "capturar_tarjetas.mjs"), temporal, str(destino), args.navegador],
            capture_output=True,
            text=True,
            timeout=300,
            check=False,
        )
        if medidas.returncode:
            raise RuntimeError("No se pudieron fotografiar las tarjetas:\n" + medidas.stderr)
        medidas = json.loads(medidas.stdout)
    for elemento in elementos:
        imagen = destino / f"{elemento['id']}.png"
        medida = medidas[imagen.name]
        elemento.update(
            {
                "imagen": imagen.name,
                "ancho_css": medida["ancho_css"],
                "alto_css": medida["alto_css"],
                "escala": 2,
                "fuente_px": 20,
                "sha256_imagen": hashlib.sha256(imagen.read_bytes()).hexdigest(),
            }
        )
    manifiesto = elementos
    (destino / "capturas.json").write_text(
        json.dumps(
            {
                "commit": commit,
                "commit_backend": ultimo_cambio("backend", "ejemplos"),
                "metricas": metricas(commit),
                "capturas": manifiesto,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    print(json.dumps({"commit": commit, "capturas": len(manifiesto)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
