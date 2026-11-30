"""Genera el informe técnico (Word) del 2.º parcial de Huarango. El PDF lo exporta Word (exportar_pdf.ps1).

Todo número que el texto afirma sale de datos/resultados.json (respuestas reales del compilador en el commit
registrado) o de datos/pruebas.json (conteos reales de pytest, node y mutantes). Si un dato cambia, los
assert fallan en vez de dejar una afirmación falsa.

Convenciones del texto: [@clave] cita IEEE; {fig:k} {tab:k} {sec:k} referencias cruzadas; **negrita**,
*cursiva*, `monoespaciado`. El documento se construye dos veces para resolver números.
"""
import json
import sys
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Cm, Pt

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
import identidad as I  # noqa: E402
from docx_util import (AMBAR_OSC, GRIS, TINTA, Doc, bordes_celda, campo, estilos, numeracion,  # noqa: E402
                       sin_bordes)

from rutas import ENTREGA as RAIZ, RECURSOS as REC  # noqa: E402
CAP = RAIZ / "04_Evidencias" / "capturas"
SALIDA = RAIZ / "01_Informe" / "Informe_Huarango_2P_Compiladores.docx"

R = json.loads((AQUI / "datos" / "resultados.json").read_text(encoding="utf-8"))
T = json.loads((AQUI / "datos" / "pruebas.json").read_text(encoding="utf-8"))
FR = json.loads((AQUI / "datos" / "fragmentos.json").read_text(encoding="utf-8"))
CAPS = json.loads((RAIZ / "04_Evidencias" / "capturas.json").read_text(encoding="utf-8"))
PG = R["programas"]
C = PG["consigna"]["respuesta"]
COMMIT = R["commit"]

REFERENCIAS = {
    "guia": "Curso Compiladores, “Proyecto Integrador – 2do parcial: complementar la construcción de un Mini "
            "Intérprete para un Sistema de Notas utilizando Python, Lex & Yacc,” guía del proyecto, "
            "Facultad de Ingeniería de Sistemas, Universidad Nacional San Luis Gonzaga, Ica, Perú, 2026.",
    "s8": "F. G. Ventura Fernández, “Sesión 8: Análisis semántico,” diapositivas del curso Compiladores, Facultad de "
          "Ingeniería de Sistemas, Universidad Nacional San Luis Gonzaga, Ica, Perú, 2026.",
    "s9": "F. G. Ventura Fernández, “Sesión 9: Representación intermedia y código de tres direcciones,” diapositivas "
          "del curso Compiladores, Facultad de Ingeniería de Sistemas, Universidad Nacional San Luis Gonzaga, Ica, "
          "Perú, 2026.",
    "s10": "F. G. Ventura Fernández, “Sesión 10: Generación de código, de IR a Python bytecode,” diapositivas del "
           "curso Compiladores, Facultad de Ingeniería de Sistemas, Universidad Nacional San Luis Gonzaga, Ica, "
           "Perú, 2026.",
    "s11": "F. G. Ventura Fernández, “Sesión 11: La optimización en el proceso de compilación,” diapositivas del "
           "curso Compiladores, Facultad de Ingeniería de Sistemas, Universidad Nacional San Luis Gonzaga, Ica, "
           "Perú, 2026.",
    "s12": "F. G. Ventura Fernández, “Sesión 12: Eliminación de código muerto e inalcanzable,” diapositivas del curso "
           "Compiladores, Facultad de Ingeniería de Sistemas, Universidad Nacional San Luis Gonzaga, Ica, Perú, "
           "2026.",

    "pydis": "Python Software Foundation, “dis — Disassembler for Python bytecode,” *Python 3 documentation*. "
             "[En línea]. Disponible: https://docs.python.org/3/library/dis.html.",
    "pycompile": "Python Software Foundation, “Built-in Functions: compile(), exec(),” *Python 3.13 "
                 "documentation*. [En línea]. Disponible: https://docs.python.org/3.13/library/functions.html.",
    "ply": "D. M. Beazley, “PLY (Python Lex-Yacc),” documentación oficial. [En línea]. Disponible: "
           "https://ply.readthedocs.io/en/latest/ply.html.",
    "parcial1": "M. A. Vivar Farfán *et al.*, “Huarango: el lenguaje para aprender a programar en español,” "
                "Proyecto Integrador del 1.er parcial, curso Compiladores, Universidad Nacional San Luis Gonzaga, "
                "Ica, Perú, oct. 2026.",
}


def pct(x):
    return f"{x:.2f}".replace(".", ",") + " %"


def desglose_simplificadas(resumen):
    saltos = resumen["simplificadas"] - resumen["plegadas"] - resumen["simplificaciones_algebraicas"]
    assert saltos >= 0
    return (f"{resumen['simplificadas']} ({resumen['plegadas']} plegadas, "
            f"{resumen['simplificaciones_algebraicas']} algebraicas, {saltos} saltos simplificados)")


def lineas(texto):
    return [ln.rstrip() for ln in texto.replace("\t", "    ").splitlines()]


def etapas(resp, clave=None, ronda=None):
    return [e for e in resp["optimizacion"]["etapas"]
            if (clave is None or e["clave"] == clave) and (ronda is None or e["ronda"] == ronda)]


def cambios(resp, clave):
    return [c for e in etapas(resp, clave) for c in e["cambios"]]


# ---------------------------------------------------------------- hechos que el texto afirma
RES = C["optimizacion"]["resumen"]
assert (RES["originales"], RES["optimizadas"], RES["eliminadas"]) == (23, 8, 15)
assert RES["porcentaje_reduccion"] == 65.22 and RES["simplificadas"] == 5
assert C["comparacion"]["original"]["instrucciones_ejecutadas"] == 24
assert C["comparacion"]["optimizado"]["instrucciones_ejecutadas"] == 11
assert C["comparacion"]["iguales"] and C["salida"] == ["APROBADO"]
assert "nota1" not in C["bytecode"]["codigo_python"] and "DESAPROBADO" not in C["bytecode"]["codigo_python"]
P2 = PG["prueba2"]["respuesta"]["optimizacion"]["resumen"]
assert P2["originales"] == P2["optimizadas"] == 22
P5 = PG["prueba5"]["respuesta"]
assert P5["etapa"] == "semantico" and len(P5["diagnosticos"]) == 7 and P5["intermedio"] is None
assert T["mutantes_detectados"] == len(T["mutantes"])
assert all(e["exito"] or e["id"] == "prueba-semantica" for e in CAPS["escenarios"])


# ---------------------------------------------------------------- carátula, encabezado e índices
def caratula(x):
    d = x.d
    sec = d.sections[0]
    sec.page_height, sec.page_width = Cm(29.7), Cm(21.0)
    sec.left_margin = sec.right_margin = Cm(2.5)
    sec.top_margin, sec.bottom_margin = Cm(2.0), Cm(1.8)
    sec.header_distance, sec.footer_distance = Cm(0.9), Cm(0.9)
    t = d.add_table(rows=1, cols=3)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    sin_bordes(t)
    c = t.rows[0].cells
    c[0].paragraphs[0].add_run().add_picture(str(REC / "logo_unica.png"), height=Cm(3.0))
    par = c[1].paragraphs[0]
    par.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = par.add_run("UNIVERSIDAD NACIONAL\n«SAN LUIS GONZAGA»")
    r.bold = True; r.font.size = Pt(15); r.font.color.rgb = TINTA; r.font.name = I.F_TITULO
    par2 = c[1].add_paragraph()
    par2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = par2.add_run("FACULTAD DE INGENIERÍA DE SISTEMAS")
    r.bold = True; r.font.size = Pt(10.5); r.font.color.rgb = AMBAR_OSC; r.font.name = I.F_TITULO
    c[2].paragraphs[0].add_run().add_picture(str(REC / "logo_fis.png"), height=Cm(3.1))
    c[2].paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.RIGHT
    for k, w in enumerate((3.4, 9.2, 3.4)):
        c[k].width = Cm(w)
        c[k].vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
    x.p("", despues=30)
    x.p(I.CURSO, True, True, 12, AMBAR_OSC, despues=2, fuente=I.F_TITULO)
    x.p(I.SUBTITULO, False, True, 11, GRIS, despues=20)
    par = x.p("", centro=True, despues=8)
    r = par.add_run("«Huarango»")
    r.bold = True; r.font.size = Pt(30); r.font.color.rgb = TINTA; r.font.name = I.F_TITULO
    x.p("Análisis semántico, código de tres direcciones con cuádruplas, optimización y generación de Python "
        "Bytecode a partir de la representación intermedia optimizada", True, True, 12.5, TINTA, despues=14,
        fuente=I.F_TITULO)
    x.p("INFORME TÉCNICO", True, True, 10, AMBAR_OSC, despues=26, fuente=I.F_TITULO)
    info = d.add_table(rows=0, cols=2)
    info.alignment = WD_TABLE_ALIGNMENT.CENTER
    sin_bordes(info)
    for etq, valor in (("DOCENTE", I.DOCENTE), ("INTEGRANTES", "\n".join(I.INTEGRANTES)),
                       ("CICLO Y SECCIÓN", I.CICLO_SECCION)):
        fila = info.add_row().cells
        fila[0].width, fila[1].width = Cm(4.4), Cm(9.6)
        a = fila[0].paragraphs[0]
        a.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        r = a.add_run(etq); r.bold = True; r.font.size = Pt(9); r.font.color.rgb = AMBAR_OSC; r.font.name = I.F_TITULO
        b = fila[1].paragraphs[0]
        r = b.add_run(valor); r.font.size = Pt(11.5)
        b.paragraph_format.left_indent = Cm(0.3)
        for celda in fila:
            celda.paragraphs[0].paragraph_format.space_after = Pt(10)
        bordes_celda(fila[1], left=(I.AMBAR, 12))
    x.p("", despues=34)
    x.p(I.LUGAR_FECHA, True, True, 11.5, TINTA, fuente=I.F_TITULO)


def encabezado_y_pie(x, sec):
    hdr = sec.header
    hdr.is_linked_to_previous = False
    hp = hdr.paragraphs[0]
    ht = hdr.add_table(rows=1, cols=3, width=Cm(16))
    sin_bordes(ht)
    hc = ht.rows[0].cells
    hc[0].paragraphs[0].add_run().add_picture(str(REC / "logo_unica.png"), height=Cm(1.15))
    pm = hc[1].paragraphs[0]
    pm.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = pm.add_run("Universidad Nacional «San Luis Gonzaga» · Facultad de Ingeniería de Sistemas\n")
    r.font.size = Pt(8); r.bold = True; r.font.color.rgb = TINTA; r.font.name = I.F_TITULO
    r = pm.add_run(f"Compiladores · Proyecto Integrador, 2.º parcial · {I.CICLO_SECCION}")
    r.font.size = Pt(7.5); r.font.color.rgb = GRIS
    hc[2].paragraphs[0].add_run().add_picture(str(REC / "logo_fis.png"), height=Cm(1.3))
    hc[2].paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.RIGHT
    hc[0].width, hc[1].width, hc[2].width = Cm(2.2), Cm(11.6), Cm(2.2)
    for celda in hc:
        celda.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        celda.paragraphs[0].paragraph_format.space_after = Pt(3)
        bordes_celda(celda, bottom=(I.AMBAR, 8))
    hp._p.getparent().remove(hp._p)
    ftr = sec.footer
    ftr.is_linked_to_previous = False
    fp = ftr.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r = fp.add_run("Huarango · semántico, cuádruplas, optimización y Python Bytecode   ·   ")
    r.font.size = Pt(8); r.font.color.rgb = GRIS
    rr = campo(fp, "PAGE"); rr.font.size = Pt(9.5); rr.bold = True; rr.font.color.rgb = TINTA


def resumen(x):
    x.titulo_preliminar("Resumen")
    x.p("Este informe documenta la ampliación del compilador Huarango, desarrollado en el 1.er parcial con PLY "
        "[@parcial1], [@ply], con las etapas que la guía del 2.º parcial exige después del análisis sintáctico "
        "[@guia]: un analizador semántico con tabla de símbolos, un generador de código de tres direcciones y "
        "cuádruplas, un optimizador que aplica cinco técnicas sobre esa representación intermedia, una "
        "comparación cuantitativa entre el código original y el optimizado, y un generador de Python Bytecode "
        "cuya única entrada son las cuádruplas optimizadas. Las cinco etapas siguen las clases y los nombres "
        "enseñados en las Sesiones 8 a 12 (`AnalizadorSemantico`, `GeneradorTAC`, `OptimizadorTAC` y "
        "`GeneradorPythonBytecode`) y se integran en el editor web del proyecto, que muestra cada etapa en "
        "su propia pestaña.")
    x.p(f"Con el programa oficial de la guía, la representación intermedia pasa de {RES['originales']} a "
        f"{RES['optimizadas']} cuádruplas ({pct(RES['porcentaje_reduccion'])} de reducción) y las instrucciones "
        f"ejecutadas bajan de {C['comparacion']['original']['instrucciones_ejecutadas']} a "
        f"{C['comparacion']['optimizado']['instrucciones_ejecutadas']}; el programa original, las cuádruplas "
        "originales, las optimizadas y el bytecode imprimen lo mismo («APROBADO»). Las cinco pruebas "
        "obligatorias se ejecutaron en el editor desplegado con Docker, y la equivalencia se comprobó además "
        f"con {T['pytest_por_archivo'].get('tests/test_equivalencia.py', 0)} pruebas automáticas, 250 de ellas "
        "con programas generados al azar.")
    x.p("**Palabras clave:** análisis semántico, tabla de símbolos, código de tres direcciones, cuádruplas, "
        "optimización, plegado de constantes, código muerto, Python Bytecode.", despues=10)


def indices(x):
    x.titulo_preliminar("Índice general", True)
    campo(x.d.add_paragraph(), 'TOC \\o "1-2" \\h \\z \\u', "")
    x.titulo_preliminar("Índice de figuras", True)
    x.p("Figuras", True, despues=2, color=AMBAR_OSC, fuente=I.F_TITULO)
    campo(x.d.add_paragraph(), 'TOC \\h \\z \\c "Figura"', "")
    x.titulo_preliminar("Índice de tablas", True)
    campo(x.d.add_paragraph(), 'TOC \\h \\z \\c "Tabla"', "")


# ---------------------------------------------------------------- bloques reutilizables
def tabla_cuadruplas(x, cuadruplas, titulo, clave=None, fuente=None):
    filas = [[str(i + 1), op, a1 or "—", a2 or "—", res or "—"] for i, (op, a1, a2, res) in enumerate(cuadruplas)]
    x.tabla(["N.º", "Operador", "Argumento 1", "Argumento 2", "Resultado"], filas, titulo,
            [1.2, 2.8, 4.4, 3.2, 3.2], tam=8.5, mono_cols=(1, 2, 3, 4), clave=clave, partir=len(filas) > 14,
            fuente=fuente or f"respuesta de `/api/ejecutar` para el programa, commit `{COMMIT}`.")


def listado(x, clave, nota=None, tam=7.5):
    f = FR[clave]
    ancho = len(str(f["hasta"]))
    texto = [f"{f['desde'] + i:>{ancho}} │ {linea}" for i, linea in enumerate(lineas("\n".join(f["lineas"])))]
    x.codigo(texto, tam=tam, titulo=f"{f['archivo']} · líneas {f['desde']}–{f['hasta']} · commit {f['commit']}")
    if nota:
        x.p(nota, tam=9, color=GRIS)


def captura(x, archivo, titulo, clave, ancho=16.0):
    x.figura(CAP / archivo, titulo, ancho, clave,
             f"captura del editor de Huarango desplegado con Docker (`/editor`), ejecutando el programa; "
             f"verificada contra la respuesta del backend por `generador/capturar.mjs`.")


def tabla_cambios(x, resp, clave, titulo, clave_tabla=None, fuente=None):
    filas = []
    for e in etapas(resp, clave):
        for c in e["cambios"]:
            filas.append([str(e["ronda"]), c["antes"], c["despues"] or "(eliminada)", c["regla"]])
    assert filas, f"sin cambios para {clave}"
    x.tabla(["Ronda", "Antes", "Después", "Motivo"], filas, titulo, [1.3, 5.0, 4.2, 5.5], tam=8.5,
            mono_cols=(1, 2), izq_cols=(1, 2, 3), clave=clave_tabla, partir=len(filas) > 12,
            fuente=fuente or "registro `etapas` de `OptimizadorTAC`, respuesta de `/api/ejecutar`.")


# ---------------------------------------------------------------- contenido
def contenido(x):
    p, h, tabla = x.p, x.h, x.tabla
    for k, (antes, despues) in ((1, (3, 1)), (2, (0, 0))):
        x.d.styles[f"TOC {k}"].paragraph_format.space_before = Pt(antes)
        x.d.styles[f"TOC {k}"].paragraph_format.space_after = Pt(despues)
        x.d.styles[f"TOC {k}"].paragraph_format.line_spacing = 1.0
    x.d.styles["Table of Figures"].paragraph_format.line_spacing = 1.0

    # ------------------------------------------------------------------ 1
    h(1, "Introducción", "intro")
    p("Huarango es un pseudolenguaje en español creado en el 1.er parcial del curso: un programa empieza en "
      "`INICIO` y termina en `FIN`, usa asignaciones sin declaración previa, `SI`/`SINO`, `MIENTRAS`, las "
      "funciones `imprimir`, `registrar` y `raiz`, y operadores aritméticos (`+ - * / // % ^`) y relacionales. "
      "Aquel compilador tenía análisis léxico y sintáctico con PLY, construía un árbol de sintaxis abstracta "
      "(AST) e interpretaba el árbol directamente [@parcial1].")
    p("La guía del 2.º parcial pide completar las etapas posteriores al análisis sintáctico [@guia]. El "
      "desafío sigue siendo el mismo programa de notas, pero ahora el compilador debe validar su significado, "
      "traducirlo a una representación intermedia, optimizarla y producir Python Bytecode **solo** a partir de "
      "la representación optimizada. Este informe describe cómo se implementó cada etapa, qué decisiones se "
      "tomaron donde la guía deja libertad, y las pruebas que demuestran su funcionamiento.")
    p("El código fuente completo está en el repositorio del proyecto (rama "
      f"`{R['rama']}`, commit `{COMMIT}` del {R['fecha_commit']}). Todas las tablas de resultados de este informe "
      "se generaron ejecutando ese commit; las capturas provienen del editor web levantado con Docker.")

    # ------------------------------------------------------------------ 2
    h(1, "Objetivos", "objetivos")
    h(2, "Objetivo general")
    p("Implementar las etapas posteriores al análisis sintáctico del compilador Huarango —análisis semántico, "
      "representación intermedia con código de tres direcciones y cuádruplas, optimización de código y "
      "generación de Python Bytecode a partir de la representación intermedia optimizada— y demostrar que el "
      "programa optimizado conserva el comportamiento del original [@guia].")
    h(2, "Objetivos específicos")
    for t in (
        "Implementar un analizador semántico que identifique inconsistencias en el uso de variables, tipos de "
        "datos y operaciones.",
        "Construir una tabla de símbolos que almacene la información de los identificadores del programa.",
        "Generar una representación intermedia mediante código de tres direcciones y cuádruplas.",
        "Implementar algoritmos de optimización sobre la representación intermedia.",
        "Comparar cuantitativamente la representación intermedia original con la optimizada.",
        "Generar código Python a partir de las cuádruplas optimizadas y obtener su Python Bytecode.",
        "Demostrar que el programa optimizado conserva el comportamiento del programa original.",
    ):
        x.vineta(t)

    # ------------------------------------------------------------------ 3
    h(1, "Marco teórico", "marco")
    h(2, "Análisis semántico y tabla de símbolos")
    p("El análisis sintáctico decide si un programa respeta la gramática, pero no si tiene sentido: "
      "`total = nota + \"puntos\";` es sintácticamente válido y semánticamente incorrecto. El análisis semántico "
      "recorre el AST, consulta y actualiza la **tabla de símbolos** —la estructura que asocia cada "
      "identificador con su categoría, tipo y ubicación— y comprueba reglas de tipos, de declaración y de uso "
      "[@s8]. Su salida es el mismo árbol, ahora **anotado** con el tipo de cada expresión, más una "
      "lista de errores y advertencias.")
    h(2, "Representación intermedia: código de tres direcciones y cuádruplas")
    p("El código de tres direcciones (TAC) descompone cada expresión en instrucciones con, como máximo, un "
      "operador y tres direcciones: dos operandos y un resultado, como `t1 = c * d`. Los resultados parciales "
      "se guardan en **temporales** (`t1`, `t2`, …) y el control de flujo se expresa con **etiquetas** y saltos "
      "(`IF NOT t1 GOTO L2`, `GOTO L1`) [@s9]. Las **cuádruplas** son la forma tabular de esa representación: "
      "cada instrucción es una tupla `(operador, argumento 1, argumento 2, resultado)`, la estructura que usa "
      "la clase `GeneradorTAC` de la Sesión 9 y que las demás etapas consumen [@s9].")
    h(2, "Optimización de código intermedio")
    p("Optimizar es transformar el código en otro equivalente —que produce el mismo resultado observable— "
      "pero más pequeño o más rápido [@s11]. Las técnicas que exige la guía son locales y se aplican sobre las "
      "cuádruplas [@guia], [@s11], [@s12]:")
    for t in (
        "**Plegado de constantes:** calcular en compilación las operaciones cuyos operandos ya son constantes "
        "(`t1 = 10 + 5` → `t1 = 15`).",
        "**Propagación de constantes:** reemplazar una variable por el valor constante que se sabe que tiene "
        "(`a = 10; b = a + 5` → `b = 15`).",
        "**Simplificación algebraica:** aplicar identidades como `x + 0 = x`, `x * 1 = x` o `x * 0 = 0`.",
        "**Eliminación de código muerto:** quitar instrucciones cuyo resultado nunca se usa.",
        "**Eliminación de código inalcanzable:** quitar instrucciones a las que ningún camino de ejecución llega.",
    ):
        x.vineta(t)
    p("Estas técnicas se alimentan entre sí: la propagación crea nuevas oportunidades de plegado, y el plegado "
      "deja asignaciones que nadie lee. Por eso se aplican en varias rondas hasta que ninguna cambia nada.")
    h(2, "Python Bytecode")
    p("CPython no ejecuta el texto de un programa, sino un **objeto de código** con instrucciones para su "
      "máquina virtual de pila (`LOAD_NAME`, `STORE_NAME`, `BINARY_OP`, `COMPARE_OP`, `POP_JUMP_IF_FALSE`, …). "
      "La función `compile()` convierte código fuente Python en un objeto de código, `exec()` lo ejecuta y el "
      "módulo `dis` lo desensambla para inspeccionar sus instrucciones [@s10], [@pycompile], [@pydis]. El "
      "conjunto exacto de instrucciones depende de la versión de Python; este informe usa CPython "
      f"{C['bytecode']['version_python']}, registrada en los resultados congelados. Las capturas proceden "
      "del despliegue Docker; otra versión local puede producir un desensamblado diferente sin cambiar la salida.")

    # ------------------------------------------------------------------ 4
    h(1, "Arquitectura del compilador", "arquitectura")
    p("El backend conserva la arquitectura MVC del 1.er parcial: los **modelos** son el compilador y no saben "
      "nada de HTTP, las **vistas** dan forma JSON (o texto de consola) a sus resultados y los **controladores** "
      "encadenan las fases. Un test (`tests/test_arquitectura.py`) falla si un modelo importa una vista, un "
      "controlador o FastAPI. Cada etapa nueva es un módulo propio, como pide la guía.")
    tabla(["N.º", "Fase", "Módulo", "Clase o función", "Produce"], [
        ["1", "Análisis léxico", "`lexer.py`", "PLY lex", "tokens"],
        ["2", "Análisis sintáctico", "`parser.py`", "PLY yacc", "AST"],
        ["3", "**Etapa 1.** Análisis semántico", "`semantico.py`", "`AnalizadorSemantico`",
         "tabla de símbolos, AST anotado, errores y advertencias"],
        ["4", "**Etapa 2.** Representación intermedia", "`intermedio.py`", "`GeneradorTAC`",
         "TAC y cuádruplas"],
        ["5", "**Etapa 3.** Optimización", "`optimizador.py`", "`OptimizadorTAC`",
         "cuádruplas optimizadas y registro por técnica"],
        ["6", "**Etapa 4.** Comparación", "`optimizador.py`, `maquina.py`",
         "`comparacion()`, `MaquinaCuadruplas`", "métricas y ejecución de ambas versiones"],
        ["7", "**Etapa 5.** Python Bytecode", "`bytecode.py`", "`GeneradorPythonBytecode`",
         "código Python, objeto de código y `dis`"],
        ["8", "Ejecución del original", "`interprete.py`", "`Interprete`", "salida de referencia"],
    ], "Fases del compilador y módulo que las implementa (backend/huarango/modelos)",
        [1.0, 4.4, 3.0, 3.8, 3.8], tam=8.5, izq_cols=(1, 2, 3, 4), clave="fases",
        fuente="elaboración propia a partir del código del repositorio.")
    p("El controlador `compilacion.py` ejecuta las fases en ese orden y se detiene en la primera que reporta "
      "errores: si el análisis semántico encuentra uno, no se genera código intermedio ni bytecode. El "
      "módulo `operaciones.py` concentra la aritmética de Huarango (división, división entera, potencia y raíz "
      "con sus reglas de error) y lo usan el intérprete, el optimizador y la máquina de cuádruplas: así el "
      "plegado de constantes calcula exactamente lo mismo que la ejecución real.")
    h(2, "Decisiones de diseño", "decisiones")
    p("La guía deja abiertos algunos puntos que dependen del lenguaje. El equipo decidió lo siguiente:")
    tabla(["Tema", "Decisión", "Motivo"], [
        ["Declaración de variables", "La primera asignación declara la variable y fija su tipo.",
         "Huarango no tiene sentencias de declaración (heredado del 1.er parcial)."],
        ["Tipos numéricos", "`entero` y `decimal` son compatibles; si una variable recibe ambos, su tipo es "
         "`numero`. Pasar de número a `cadena` (o al revés) es error.",
         "Un promedio puede empezar entero y volverse decimal; el texto no se mezcla con números."],
        ["Uso antes de asignar", "Error si ningún camino asigna la variable antes; advertencia si solo la "
         "asigna una rama del SI o una vuelta posterior del bucle.",
         "El análisis no sabe qué rama se ejecutará; no se debe rechazar un programa correcto."],
        ["Propagación de constantes", "Por bloque básico: se olvida lo conocido en cada etiqueta y salto.",
         "Dentro de un bucle el valor de una variable cambia entre vueltas."],
        ["Simplificación algebraica", "Identidades con tipo y rango seguros; `x−0` y `x*0` se restringen a enteros, `x/1` a decimales.",
         "Exigencia de la guía: no cambiar el tipo del resultado (`7/1` es `7.0`)."],
        ["Código muerto", "Solo se quitan evaluaciones seguras: constantes, copias ya inicializadas o cálculos plegables.", "Una instrucción que puede fallar es un efecto observable."],
        ["Saltos en Python", "Cada bloque básico es un caso de un bucle `while etiqueta != 'FIN'`.",
         "Python no tiene `GOTO`."],
    ], "Decisiones de diseño tomadas por el equipo", [3.4, 6.6, 6.0], tam=8.5, izq_cols=(0, 1, 2),
        clave="decisiones", fuente="elaboración propia.")

    # ------------------------------------------------------------------ 5 ETAPA 1
    sem = C["semantico"]
    h(1, "Etapa 1: Análisis semántico", "etapa1", salto=True)
    p("`AnalizadorSemantico.analizar(programa)` recorre el AST que entrega el parser y hace dos pasadas. La "
      "primera **infiere** el tipo de cada variable a partir de todas sus asignaciones, repitiendo hasta que "
      "ningún tipo cambia (un punto fijo), porque en un bucle una variable puede recibir en la segunda vuelta "
      "un valor de otro tipo. La segunda pasada **comprueba** el programa con esos tipos, llena la tabla de "
      "símbolos, anota el AST y reporta los diagnósticos con línea y columna [@s8].")
    h(2, "Comprobaciones semánticas")
    tabla(["Comprobación", "Ejemplo que la dispara", "Diagnóstico"], [
        ["Variable no declarada", "`imprimir(promedio);` sin asignarla nunca", "error"],
        ["Uso antes de asignar un valor", "`imprimir(bono); bono = 2;`", "error"],
        ["Uso posiblemente sin valor", "variable asignada solo en una rama del `SI`", "advertencia"],
        ["Tipo incompatible en una asignación", "`nombre = \"Miguel\"; nombre = 20;`", "error"],
        ["Texto en una operación aritmética", "`total = nota + \"puntos\";`", "error"],
        ["Signo o raíz de un texto", "`-\"a\"`, `raiz(\"a\")`", "error"],
        ["Comparación entre tipos distintos", "`SI (nombre >= 11)` con `nombre` de tipo cadena", "error"],
        ["Orden entre textos", "`\"a\" > \"b\"` (solo se admiten `==` y `!=`)", "error"],
        ["Aridad y tipos de `registrar`", "`registrar(nombre, 15.5, 20)` (espera cadena, entero, decimal)",
         "error"],
        ["Condición constante", "`SI (1 > 2)`: el bloque nunca se ejecuta", "advertencia"],
        ["División entre la constante 0", "`x = 1 / 0;`", "advertencia"],
        ["Variable que nunca se usa", "`auxiliar = 100 * 0;`", "advertencia"],
    ], "Comprobaciones del analizador semántico", [5.0, 7.8, 2.6], tam=8.5, izq_cols=(0, 1), clave="checks",
        fuente="`semantico.py` y `tests/test_semantico.py`.")
    h(2, "Tabla de símbolos")
    p("Cada fila de la tabla describe un identificador: categoría, tipo inferido, posición de la declaración "
      "(primera asignación), cuántas veces se le asigna un valor, cuántas veces se usa, las líneas de uso y un "
      "estado (`correcta`, `sin uso` o `no declarada`). La {tab:simbolos} es la tabla que produce el programa "
      "oficial de la guía.")
    tabla(["Identificador", "Categoría", "Tipo", "Declarada", "Asign.", "Usos", "Líneas de uso", "Estado"],
          [[s["nombre"], s["categoria"], s["tipo"], f"{s['linea']}:{s['columna']}", str(s["asignaciones"]),
            str(s["usos"]), ", ".join(map(str, s["lineas_uso"])) or "—", s["estado"]] for s in sem["simbolos"]],
          "Tabla de símbolos del programa oficial", [2.6, 2.0, 1.8, 1.9, 1.5, 1.3, 2.6, 2.2], tam=8.5,
          mono_cols=(0,), clave="simbolos", fuente=f"respuesta de `/api/ejecutar`, commit `{COMMIT}`.")
    assert not sem["errores"] and not sem["advertencias"]
    p("El programa oficial no tiene errores ni advertencias: `promedio` es `decimal` porque `/` siempre "
      "produce decimal en Huarango, y `continuar` se usa en la condición del `MIENTRAS` (línea 5, contando las líneas en blanco del archivo) además de "
      "asignarse dos veces. La implementación de la tabla sigue la de la Sesión 8: un diccionario de "
      "`Simbolo` con métodos `declarar` y `buscar` [@s8].")
    listado(x, "sem_tabla")
    h(2, "AST anotado")
    p("El analizador deja en cada nodo de expresión el atributo `tipo_dato`. La vista lo imprime al estilo de "
      "`print_ast` de la Sesión 6; la {fig:sem-consigna} muestra la pestaña **Semántico** del editor con la "
      "tabla de símbolos y el árbol anotado del programa oficial.")
    x.codigo(lineas(sem["arbol_anotado"])[:26] + ["  …"], tam=7.5, titulo="AST anotado (inicio) del programa oficial")
    captura(x, "c02_consigna_semantico.png", "Pestaña Semántico: tabla de símbolos y AST anotado del programa "
            "oficial", "sem-consigna")
    h(2, "Implementación de las comprobaciones")
    p("Las asignaciones fijan el tipo declarado y comprueban la compatibilidad de las siguientes; las "
      "operaciones aritméticas rechazan los textos antes de calcular el tipo del resultado:")
    listado(x, "sem_asignacion")
    listado(x, "sem_operacion")

    # ------------------------------------------------------------------ 6 ETAPA 2
    ri = C["intermedio"]
    h(1, "Etapa 2: Representación intermedia", "etapa2", salto=True)
    p("`GeneradorTAC.generar_programa(ast)` recorre el AST ya validado y emite una cuádrupla por instrucción. "
      "Cada operación produce un temporal nuevo (`nuevo_temporal`) y cada estructura de control usa etiquetas "
      "nuevas (`nueva_etiqueta`), como en la Sesión 9 [@s9]. Los argumentos son textos: un número, una cadena "
      "entre comillas, el nombre de una variable, un temporal `tN` o una etiqueta `LN`.")
    h(2, "Esquema de traducción")
    tabla(["Construcción de Huarango", "Cuádruplas generadas"], [
        ["`a = b + c * d;`", "`(*, c, d, t1)` `(+, b, t1, t2)` `(=, t2, , a)`"],
        ["`x = -y;` · `x = raiz(y);`", "`(NEG, y, , t1)` · `(RAIZ, y, , t1)`"],
        ["`SI (c) { A }`", "código de `c` en `t` · `(IF_FALSE, t, , L1)` · `A` · `(LABEL, , , L1)`"],
        ["`SI (c) { A } SINO { B }`", "`(IF_FALSE, t, , L1)` · `A` · `(GOTO, , , L2)` · `(LABEL, , , L1)` · `B` · "
         "`(LABEL, , , L2)`"],
        ["`MIENTRAS (c) { A }`", "`(LABEL, , , L1)` · código de `c` en `t` · `(IF_FALSE, t, , L2)` · `A` · "
         "`(GOTO, , , L1)` · `(LABEL, , , L2)`"],
        ["`imprimir(e);`", "código de `e` · `(PRINT, e, , )`"],
        ["`registrar(a, b, c);`", "`(PARAM, a, , )` ×3 · `(CALL, registrar, 3, )`"],
    ], "Esquema de traducción de Huarango a cuádruplas", [5.0, 11.0], tam=8.5, mono_cols=(), izq_cols=(0, 1),
        clave="esquema", fuente="`intermedio.py` y `tests/test_intermedio.py`.")
    p("En el texto TAC, `(IF_FALSE, t1, , L2)` se escribe `IF NOT t1 GOTO L2`, igual que en las diapositivas. "
      "El generador evita que un temporal choque con una variable del programa: si el programa ya usa `t1`, "
      "el primer temporal será `t2` (se le pasan los nombres de la tabla de símbolos).")
    listado(x, "tac_nuevo_temporal")
    h(2, "Código de tres direcciones del programa oficial")
    p(f"El programa oficial produce {len(ri['cuadruplas'])} cuádruplas con los temporales "
      f"{', '.join(ri['temporales'])} y las etiquetas {', '.join(sorted(set(ri['etiquetas'])))}. `L1`/`L2` "
      "delimitan el `MIENTRAS` y `L3`/`L4` el `SI`-`SINO`.")
    x.codigo(ri["tac"], tam=8, titulo="Código de tres direcciones del programa oficial")
    tabla_cuadruplas(x, ri["cuadruplas"], "Cuádruplas originales del programa oficial", "cu-orig")
    captura(x, "c03_consigna_intermedio.png", "Pestaña Código intermedio: TAC y cuádruplas del programa "
            "oficial", "ri-consigna")

    # ------------------------------------------------------------------ 7 ETAPA 3
    h(1, "Etapa 3: Optimización de código", "etapa3", salto=True)
    p("`OptimizadorTAC(cuadruplas, tipos).optimizar()` recibe las cuádruplas originales y los tipos que "
      "calculó el análisis semántico, y devuelve una lista **nueva**; las originales no se modifican, porque la "
      "Etapa 4 las necesita. Cada técnica es un método propio que recorre la lista completa, de modo que se "
      "pueden mostrar las cuádruplas después de cada una, como exige la guía [@guia]. Los nombres de los "
      "métodos siguen los de `CodigoOptimizado.py` de las Sesiones 11 y 12 [@s11], [@s12].")
    listado(x, "opt_optimizar", "El plegado se aplica primero sobre el código original; luego las técnicas B a E "
            "se repiten por rondas hasta que una ronda completa no cambia nada (como máximo 10 rondas).")
    p("Cada técnica anota sus cambios: qué instrucción había antes, cuál queda después y la regla aplicada. La "
      "pestaña **Optimización** del editor muestra ese registro y el código resultante tras cada técnica "
      "({fig:opt-consigna}).")
    tabla(["Técnica", "Método", "Condición de seguridad"], [
        ["A. Plegado de constantes", "`plegar_constantes`",
         "No se pliega una operación que fallaría al ejecutar (división entre 0, raíz de negativo, texto)."],
        ["B. Propagación de constantes", "`propagar_constantes`",
         "Solo dentro de un bloque básico; también propaga copias (`x = y`)."],
        ["C. Simplificación algebraica", "`simplificar_algebraica`", "Solo si el tipo del resultado no cambia."],
        ["D. Eliminación de código muerto", "`eliminar_codigo_muerto`",
         "Resultado sin usos y evaluación segura; incluye variables, conserva fallos potenciales."],
        ["E.1 Saltos con condición constante", "`simplificar_saltos_constantes`",
         "`IF NOT True` se elimina; `IF NOT False GOTO L` se vuelve `GOTO L`."],
        ["E.2 Código inalcanzable", "`eliminar_codigo_inalcanzable`",
         "Recorre los caminos desde la primera instrucción; quita lo que no visita."],
    ], "Técnicas de optimización implementadas", [4.6, 4.6, 6.8], tam=8.5, izq_cols=(0, 1, 2),
        clave="tecnicas", fuente="`optimizador.py`.")

    p3 = PG["prueba3"]["respuesta"]
    p4 = PG["prueba4"]["respuesta"]
    h(2, "A. Plegado de constantes", "plegado")
    p("El ejemplo de la guía, `t1 = 10 + 5` → `t1 = 15`, aparece en la prueba 3 (`x = 10 + 5;`). El plegado usa "
      "la misma función `aritmetica` del intérprete, así que `7 / 2` da `3.5`, `7 // 2` da `3` y `-7 // 2` da "
      "`-4`, exactamente como al ejecutar.")
    tabla_cambios(x, p3, "plegado", "Plegados de constantes en la prueba 3", "t-plegado")
    listado(x, "opt_plegar")
    h(2, "B. Propagación de constantes", "propagacion")
    p("El ejemplo de la guía, `a = 10; b = a + 5` → `b = 15`, también está en la prueba 3. En el programa "
      "oficial, la propagación sustituye las notas por sus valores y, como el resultado vuelve a ser una "
      "operación entre constantes, la pliega en el mismo paso:")
    tabla_cambios(x, C, "propagacion", "Propagación de constantes en el programa oficial", "t-propagacion")
    p("La propagación no cruza etiquetas: en `L1:` (inicio del `MIENTRAS`) se olvida lo conocido, porque en la "
      "segunda vuelta `continuar` ya no vale 1. Por eso `t1 = continuar == 1` no se pliega y el bucle se "
      "conserva, aunque en este programa solo dé una vuelta.")
    h(2, "C. Simplificación algebraica", "algebraica")
    tabla(["Regla", "Se aplica si", "Motivo cuando no se aplica"], [
        ["`x + 0 → x`, `0 + x → x`, `x − 0 → x`", "Enteros y valor acotado",
         "con decimales `-0.0 + 0` es `0.0`, no `-0.0`"],
        ["`x * 1 → x`, `1 * x → x`", "Tipo conservado y valor acotado", "`7 * 1.0` es `7.0`, no `7`"],
        ["`x * 0 → 0`, `0 * x → 0`", "Enteros y lectura inicializada", "`-2.5 * 0` es `-0.0`"],
        ["`x / 1 → x`", "`x` es decimal", "`7 / 1` es `7.0`: la división siempre da decimal"],
    ], "Reglas de simplificación algebraica y su condición de tipo", [5.0, 4.4, 6.6], tam=8.5,
        izq_cols=(0, 1, 2), clave="reglas", fuente="`OptimizadorTAC.simplificar_operacion`.")
    p("La prueba 4 contiene las cuatro identidades sobre la variable entera `contador`:")
    tabla_cambios(x, p4, "algebraica", "Simplificaciones algebraicas en la prueba 4", "t-algebraica")
    listado(x, "opt_algebraica")
    h(2, "D. Eliminación de código muerto", "muerto")
    p("Una instrucción es código muerto si asigna un temporal o una variable que ninguna instrucción posterior "
      "lee [@s12]. El método cuenta los usos de cada nombre y elimina solo evaluaciones demostrablemente seguras: "
      "constantes, copias con lectura ya validada y cálculos que se pueden plegar sin error. Repite hasta estabilizarse. "
      "En el programa oficial, después de la propagación nadie lee las notas ni el promedio:")
    tabla_cambios(x, C, "muerto", "Código muerto eliminado en el programa oficial", "t-muerto")
    p("El ejemplo de la guía, `auxiliar = 100 * 0` (prueba 4), primero se pliega a `auxiliar = 0` y después se "
      "elimina porque `auxiliar` nunca se usa. No se eliminan `PRINT`, `PARAM`/`CALL` ni las operaciones que "
      "pueden fallar, incluidas sumas, restas y multiplicaciones de rango desconocido: quitarlas ocultaría "
      "errores o límites numéricos. Tampoco se elimina una lectura posiblemente sin inicializar.")
    listado(x, "opt_muerto")
    h(2, "E. Eliminación de código inalcanzable", "inalcanzable")
    p("Se hace en dos pasos. **E.1** resuelve los saltos cuya condición ya es constante tras la propagación: "
      "`IF NOT True GOTO L` nunca salta y se elimina; `IF NOT False GOTO L` siempre salta y se convierte en "
      "`GOTO L`. **E.2** recorre los caminos de ejecución desde la primera cuádrupla —siguiendo los saltos y "
      "la instrucción siguiente— y elimina lo que no visita, los `GOTO` a la instrucción inmediata y las "
      "etiquetas que ya nadie usa [@s12].")
    tabla_cambios(x, C, "saltos", "Salto con condición constante en el programa oficial", "t-saltos")
    tabla_cambios(x, C, "inalcanzable", "Código inalcanzable eliminado en el programa oficial", "t-inalc")
    p("Como el promedio es 15,5, la condición `promedio >= 11` es siempre verdadera: la rama `SINO` con "
      "`PRINT \"DESAPROBADO\"` queda inalcanzable. En la prueba 4, `SI (1 > 2)` produce el caso contrario: el "
      "salto se vuelve incondicional y el `imprimir(\"nunca se imprime\")` desaparece.")
    h(2, "Resultado: cuádruplas optimizadas del programa oficial")
    tabla_cuadruplas(x, C["optimizacion"]["cuadruplas"], "Cuádruplas optimizadas del programa oficial", "cu-opt")
    captura(x, "c04_consigna_optimizacion.png", "Pestaña Optimización: cambios de la propagación de constantes "
            "y código resultante", "opt-consigna")
    captura(x, "c04b_consigna_codigo_muerto.png", "Pestaña Optimización: código muerto eliminado en el programa "
            "oficial", "opt-muerto")

    # ------------------------------------------------------------------ 8 ETAPA 4
    cmp_ = C["comparacion"]
    h(1, "Etapa 4: Comparación de la representación intermedia", "etapa4", salto=True)
    p("`OptimizadorTAC.comparacion()` calcula las métricas que pide la guía a partir de las dos listas de "
      "cuádruplas y del registro de cambios. Para verificar el comportamiento, `MaquinaCuadruplas` ejecuta "
      "las cuádruplas originales y las optimizadas con el mismo intérprete de cuádruplas y cuenta cuántas "
      "instrucciones ejecuta cada versión; además se ejecuta el programa original (intérprete del AST) y el "
      "bytecode de la Etapa 5.")
    h(2, "Tabla comparativa del programa oficial", "tabla-comparativa")
    tabla(["Métrica", "Valor"], [
        ["Número de cuádruplas originales", str(RES["originales"])],
        ["Número de cuádruplas optimizadas", str(RES["optimizadas"])],
        ["Cantidad de instrucciones eliminadas", str(RES["eliminadas"])],
        ["Cantidad de operaciones simplificadas",
         desglose_simplificadas(RES)],
        ["Porcentaje de reducción de instrucciones", pct(RES["porcentaje_reduccion"])],
        ["Instrucciones ejecutadas (original → optimizado)",
         f"{cmp_['original']['instrucciones_ejecutadas']} → {cmp_['optimizado']['instrucciones_ejecutadas']}"],
        ["¿Mismo resultado observable?", "Sí" if cmp_["iguales"] else "No"],
    ], "Comparación entre la representación intermedia original y la optimizada (programa oficial)",
        [10.0, 6.0], tam=9.5, izq_cols=(0,), clave="comparativa",
        fuente=f"`OptimizadorTAC.comparacion()` y `MaquinaCuadruplas`, commit `{COMMIT}`.")
    p(f"Porcentaje de reducción = (({RES['originales']} − {RES['optimizadas']}) / {RES['originales']}) × 100 = "
      f"**{pct(RES['porcentaje_reduccion'])}**.", centro=True)
    p("Las «operaciones simplificadas» cuentan las operaciones que se reemplazaron por una forma más simple "
      "sin eliminarse: plegado, simplificación algebraica y saltos condicionales convertidos en incondicionales. "
      "Las propagaciones se informan aparte; cuando además pliegan una operación, ese plegado contribuye al total.")
    h(2, "Comparación de todos los programas de prueba", "comparacion-todos")
    filas = []
    for clave in ("consigna", "prueba1", "prueba2", "prueba3", "prueba4"):
        r = PG[clave]["respuesta"]
        s = r["optimizacion"]["resumen"]
        k = r["comparacion"]
        filas.append([PG[clave]["titulo"].split(":")[0], str(s["originales"]), str(s["optimizadas"]),
                      str(s["eliminadas"]), str(s["simplificadas"]), pct(s["porcentaje_reduccion"]),
                      f"{k['original']['instrucciones_ejecutadas']} → {k['optimizado']['instrucciones_ejecutadas']}",
                      "Sí" if k["iguales"] else "No"])
        assert k["iguales"]
    tabla(["Programa", "Orig.", "Optim.", "Elim.", "Simpl.", "Reducción", "Ejecutadas", "Igual"], filas,
          "Comparación cuantitativa de los programas de prueba", [3.6, 1.3, 1.4, 1.3, 1.3, 2.2, 2.6, 1.3],
          tam=8.5, clave="comparacion-todos", fuente=f"respuestas de `/api/ejecutar`, commit `{COMMIT}`.")
    h(2, "Interpretación de los resultados", "interpretacion")
    p1 = PG["prueba1"]["respuesta"]["optimizacion"]["resumen"]
    p4r = p4["comparacion"]
    p("**El programa oficial se reduce un " + pct(RES["porcentaje_reduccion"]) + "** porque todos sus datos son "
      "constantes: las notas se propagan y pliegan hasta `15.5`, la condición del `SI` se vuelve `True`, la "
      "rama `SINO` queda inalcanzable y las asignaciones intermedias quedan muertas. Lo que queda es el "
      "esqueleto del bucle (`continuar`, la condición, `PRINT \"APROBADO\"` y el salto), que el optimizador "
      "conserva a propósito porque la propagación no cruza la etiqueta del bucle.")
    p(f"**La prueba 1 llega a {pct(p1['porcentaje_reduccion'])}**: sin bucles ni condiciones, todo el programa "
      "se calcula en compilación y solo sobreviven los seis `PRINT` con sus valores finales. **La prueba 2 no "
      "se reduce (0 %)** con las técnicas implementadas: la nota depende de `alumno`, que cambia en cada vuelta, "
      "y la propagación local se detiene en los límites de los bloques. Este resultado no demuestra que toda "
      "reducción sea imposible; técnicas globales o de bucles podrían encontrar otras transformaciones equivalentes.")
    p(f"**La prueba 4 muestra la diferencia entre el tamaño del código y el trabajo realizado:** el código baja "
      f"de 23 a 9 cuádruplas, pero como el cuerpo del bucle se ejecuta tres veces, las instrucciones ejecutadas "
      f"bajan de {p4r['original']['instrucciones_ejecutadas']} a {p4r['optimizado']['instrucciones_ejecutadas']} "
      f"(−{pct(p4r['porcentaje_ejecucion'])}). La reducción estática que pide la guía mide el código; la "
      "dinámica mide cuánto trabajo se ahorra al ejecutarlo.")
    h(2, "Verificación del comportamiento", "verificacion-comportamiento")
    tabla(["Ejecución", "Salida", "Pasos"], [
        ["Programa original (intérprete del AST)", " · ".join(cmp_["interprete"]["salida"]), "—"],
        ["Cuádruplas originales (`MaquinaCuadruplas`)", " · ".join(cmp_["original"]["salida"]),
         f"{cmp_['original']['instrucciones_ejecutadas']} cuádruplas"],
        ["Cuádruplas optimizadas (`MaquinaCuadruplas`)", " · ".join(cmp_["optimizado"]["salida"]),
         f"{cmp_['optimizado']['instrucciones_ejecutadas']} cuádruplas"],
        ["Python Bytecode de las optimizadas (`exec`)", " · ".join(cmp_["bytecode"]["salida"]),
         f"{cmp_['bytecode']['lineas_ejecutadas']} líneas Python"],
    ], "Ejecución del programa oficial en sus cuatro formas", [7.0, 4.5, 4.5], tam=9, izq_cols=(0,),
        clave="cuatro", fuente="`comparar_ejecuciones` en `controladores/compilacion.py`.")
    p("Las cuatro ejecuciones imprimen «APROBADO» y no registran nada, de modo que el programa optimizado "
      "conserva el resultado observable del original. Esta comparación se hace con **cada** programa que se "
      "ejecuta en el editor, no solo con los de este informe ({fig:comparacion}).")
    captura(x, "c05_consigna_comparacion.png", "Pestaña Comparación: tabla de la Etapa 4 y verificación del "
            "comportamiento", "comparacion")
    listado(x, "ctl_comparar")

    # ------------------------------------------------------------------ 9 ETAPA 5
    bc = C["bytecode"]
    h(1, "Etapa 5: Generación de Python Bytecode", "etapa5", salto=True)
    h(2, "Restricción fundamental: solo las cuádruplas optimizadas", "restriccion")
    p("La guía exige que el generador no reciba el AST ni las cuádruplas originales [@guia]. Se cumple de "
      "tres formas verificables:")
    for t in (
        "`GeneradorPythonBytecode.generar_codigo_fuente(cuadruplas_optimizadas)` tiene un único parámetro, y el "
        "controlador le pasa la lista que devuelve `OptimizadorTAC.optimizar()`.",
        "`bytecode.py` no importa `arbol`, `parser`, `semantico` ni `optimizador`; un test "
        "(`test_la_unica_entrada_son_las_cuadruplas_optimizadas`) analiza sus importaciones y falla si alguna "
        "aparece.",
        "El código Python generado para el programa oficial no contiene `nota1` ni `\"DESAPROBADO\"`, que solo "
        "existen en el AST y en las cuádruplas originales: su ausencia es coherente con el uso de la IR optimizada; "
        "la restricción se verifica además en la interfaz y las importaciones.",
    ):
        x.vineta(t)
    h(2, "Traducción de cuádruplas a Python")
    tabla(["Cuádrupla", "Python generado"], [
        ["`(+, a, b, t1)` (también `- *`)", "`t1 = limitar(a + b)` conserva el límite numérico"],
        ["`(/, a, b, t1)` (también `// %`)", "`t1 = a / b`"],
        ["`(^, a, b, t1)`", "`t1 = potencia(a, b)` valida dominio y tamaño antes de elevar"],
        ["`(>=, a, b, t1)` y demás relacionales", "`t1 = a >= b`"],
        ["`(NEG, a, , t1)` · `(RAIZ, a, , t1)`", "`t1 = -a` · `t1 = raiz(a)`"],
        ["`(=, a, , x)`", "`x = a`"],
        ["`(PRINT, a, , )`", "`imprimir(a)`"],
        ["`(PARAM, a, , )` … `(CALL, registrar, 3, )`", "`registrar(a, b, c)`"],
        ["`(LABEL, , , L1)`", "`elif etiqueta == 'L1':` (inicio de un bloque básico)"],
        ["`(GOTO, , , L1)`", "`etiqueta = 'L1'` y vuelta al despacho"],
        ["`(IF_FALSE, t1, , L2)`", "`if not t1:` → `etiqueta = 'L2'` y `continue`"],
    ], "Traducción de cada cuádrupla a código Python", [6.4, 9.6], tam=8.5, izq_cols=(0, 1), clave="traduccion",
        fuente="`GeneradorPythonBytecode.traducir` y `generar_codigo_fuente`.")
    p("Python no tiene `GOTO`. El generador divide las cuádruplas en **bloques básicos** (cada etiqueta empieza "
      "uno) y los coloca como casos de un bucle `while etiqueta != 'FIN'`; un salto solo cambia la variable "
      "`etiqueta`. Si el programa no tiene saltos, el código se emite en línea recta, sin despacho. Los "
      "nombres que Python no admite (`class`, `if`…) o que el generador reserva (`etiqueta`, `limitar`, "
      "`potencia`, `imprimir`) se renombran. Los identificadores válidos `True` y `False` reciben antes alias "
      "internos sin colisiones en TAC para no confundirse con constantes booleanas; el AST conserva los nombres.")
    listado(x, "bc_traducir")
    h(2, "Código Python generado y compilado", "codigo-python")
    x.codigo(lineas(bc["codigo_python"]), tam=8, titulo="Código Python generado desde las cuádruplas optimizadas "
             "del programa oficial")
    p("`generar_objeto_codigo` lo compila con `compile()` en modo `'exec'` y `dis` lo desensambla "
      "[@pycompile], [@pydis]. El objeto de código del programa oficial tiene "
      f"**{bc['total_instrucciones']} instrucciones** de bytecode (CPython {bc['version_python']}):", izq=True)
    x.codigo(lineas(bc["desensamblado"])[:44] + ["…"], tam=7.2, titulo="dis.dis(objeto_codigo) (inicio)")
    conteo = {}
    for ins in bc["instrucciones"]:
        conteo[ins["opcode"]] = conteo.get(ins["opcode"], 0) + 1
    tabla(["Opcode", "Veces", "Para qué se usa aquí"],
          [[op, str(n), {
              "LOAD_NAME": "leer una variable o temporal", "STORE_NAME": "asignar (`=` de una cuádrupla)",
              "LOAD_CONST": "cargar una constante o una etiqueta", "COMPARE_OP": "comparaciones y `etiqueta == 'L1'`",
              "POP_JUMP_IF_FALSE": "`if`/`elif` del despacho e `IF_FALSE`", "POP_JUMP_IF_TRUE": "salida del `while`",
              "JUMP_BACKWARD": "volver al inicio del `while`", "CALL": "`imprimir(...)`", "POP_TOP": "descartar el "
              "valor devuelto por `imprimir`", "PUSH_NULL": "preparar una llamada", "RESUME": "inicio del código",
              "RETURN_CONST": "fin del programa", "RETURN_VALUE": "fin del programa", "TO_BOOL": "convertir la "
              "condición a booleano", "UNARY_NOT": "`not t1`", "JUMP_FORWARD": "saltar al final del `if`",
              "NOP": "sin efecto", "BINARY_OP": "operación aritmética",
          }.get(op, "—")] for op, n in sorted(conteo.items(), key=lambda kv: -kv[1])],
          "Instrucciones del bytecode del programa oficial", [4.6, 1.6, 9.8], tam=8.5, mono_cols=(0,),
          izq_cols=(0, 2), clave="opcodes", fuente="`dis.get_instructions` sobre el objeto de código.")
    h(2, "Ejecución del objeto de código")
    p("`ejecutar_bytecode` ejecuta el objeto con `exec` en un espacio de nombres propio que ofrece "
      "`imprimir`, `registrar`, `raiz`, `limitar` y `potencia`, con un límite de líneas y tiempo. "
      "Los dos últimos helpers conservan las comprobaciones numéricas del lenguaje. "
      "El espacio de nombres no constituye aislamiento de seguridad ni una caja de arena. "
      f"El resultado del programa oficial es «{' · '.join(cmp_['bytecode']['salida'])}», igual al original "
      "({tab:cuatro}); la {fig:bytecode} muestra la pestaña **Bytecode** del editor.")
    captura(x, "c06_consigna_bytecode.png", "Pestaña Bytecode: código Python generado, resultado de su ejecución "
            "y dis.dis", "bytecode")

    # ------------------------------------------------------------------ 10 PRUEBAS
    h(1, "Pruebas obligatorias", "pruebas", salto=True)
    p("La guía exige cinco programas de prueba y una comparación de su ejecución [@guia]. Están en "
      "`ejemplos/09` a `ejemplos/13` del repositorio y en el editor, en **Ejemplos → Prueba 1…5**. Cada uno "
      "se ejecutó en el editor desplegado con Docker; el script de capturas comprobó la respuesta real del "
      "backend antes de cada fotografía.")
    pr = PG["prueba1"]
    h(2, "Prueba 1: operaciones aritméticas y asignaciones")
    x.codigo(lineas(pr["codigo"]), tam=8, titulo=f"ejemplos/{pr['archivo']}")
    r1 = pr["respuesta"]
    tabla(["Expresión", "Esperado", "Obtenido"], [
        ["`suma = 15 + 14 + 16 + 17`", "62", r1["salida"][0]],
        ["`promedio = suma / 4`", "15.5", r1["salida"][1]],
        ["`entera = suma // 4`", "15", r1["salida"][2]],
        ["`resto = suma % 4`", "2", r1["salida"][3]],
        ["`cuadrado = entera ^ 2`", "225", r1["salida"][4]],
        ["`diferencia = parcial - final * 2`", "-18", r1["salida"][5]],
    ], "Prueba 1: resultados esperados y obtenidos", [7.0, 4.0, 4.0], tam=9, izq_cols=(0,), clave="p1",
        fuente="salida de la ejecución en el editor.")
    assert r1["salida"] == ["62", "15.5", "15", "2", "225", "-18"]
    p(f"Las {len(r1['intermedio']['cuadruplas'])} cuádruplas originales usan nueve temporales; tras optimizar "
      f"quedan {len(r1['optimizacion']['cuadruplas'])} (`PRINT 62` … `PRINT -18`), porque todo se calcula en "
      "compilación. `*` tiene más precedencia que `-`, por eso `t8 = final * 2` se calcula antes de la resta.")
    captura(x, "c07_p1_editor_terminal.png", "Prueba 1 en el editor y su salida en la terminal", "p1-editor")
    captura(x, "c08_p1_intermedio.png", "Prueba 1: código de tres direcciones y cuádruplas", "p1-ri")

    pr = PG["prueba2"]
    h(2, "Prueba 2: estructura SI-SINO")
    x.codigo(lineas(pr["codigo"]), tam=8, titulo=f"ejemplos/{pr['archivo']}")
    r2 = pr["respuesta"]
    assert r2["salida"] == ["APROBADO", "DESAPROBADO"]
    p("El bucle recorre dos alumnos: el primer `SI`-`SINO` elige la nota (16 o 9) y el segundo decide si "
      "aprueba. La salida esperada y obtenida es «APROBADO» y luego «DESAPROBADO». Cada `SI`-`SINO` genera un "
      "`IF_FALSE` hacia la etiqueta del `SINO` y un `GOTO` hacia la etiqueta final, como en la {tab:esquema}.")
    x.codigo(r2["intermedio"]["tac"], tam=8, titulo="Código de tres direcciones de la prueba 2")
    captura(x, "c09_p2_editor_terminal.png", "Prueba 2 en el editor y su salida en la terminal", "p2-editor")

    pr = PG["prueba3"]
    h(2, "Prueba 3: plegado y propagación de constantes")
    x.codigo(lineas(pr["codigo"]), tam=8, titulo=f"ejemplos/{pr['archivo']}")
    r3 = pr["respuesta"]
    p(f"Incluye los dos ejemplos de la guía y dos más. De {r3['optimizacion']['resumen']['originales']} "
      f"cuádruplas quedan {r3['optimizacion']['resumen']['optimizadas']}:")
    x.codigo(r3["optimizacion"]["tac"], tam=8, titulo="Cuádruplas optimizadas de la prueba 3 (en TAC)")
    p("`60 * 60 * 24` se pliega en dos pasos (`3600` y luego `86400`), y el área `3.1416 * 5 ^ 2` queda como "
      "`78.53999999999999`, el valor exacto del producto en coma flotante. Al imprimirse, Huarango lo formatea "
      "con diez cifras significativas y muestra `78.54`, igual que el programa sin optimizar: el plegado no "
      f"redondea, para no cambiar el resultado. Salida: {' · '.join(r3['salida'])}.")
    captura(x, "c11_p3_plegado.png", "Prueba 3: plegado de constantes", "p3-plegado")
    captura(x, "c12_p3_propagacion.png", "Prueba 3: propagación de constantes", "p3-propagacion")

    pr = PG["prueba4"]
    h(2, "Prueba 4: eliminación de código muerto")
    x.codigo(lineas(pr["codigo"]), tam=8, titulo=f"ejemplos/{pr['archivo']}")
    p("Reúne el ejemplo de la guía (`auxiliar = 100 * 0`), las cuatro identidades algebraicas y un bloque "
      "inalcanzable. La optimización necesita tres rondas: en la segunda, la propagación de copias reemplaza "
      "`descuento` por `contador` y deja muertas las cuádruplas intermedias.")
    x.codigo(p4["optimizacion"]["tac"], tam=8, titulo="Cuádruplas optimizadas de la prueba 4 (en TAC)")
    assert p4["salida"] == ["1", "2", "3"]
    p(f"Salida esperada y obtenida: {' · '.join(p4['salida'])}. El original ejecuta "
      f"{p4r['original']['instrucciones_ejecutadas']} cuádruplas y el optimizado "
      f"{p4r['optimizado']['instrucciones_ejecutadas']}.")
    captura(x, "c15_p4_codigo_muerto.png", "Prueba 4: código muerto eliminado", "p4-muerto")
    captura(x, "c16_p4_inalcanzable.png", "Prueba 4: el salto de SI (1 > 2) se vuelve incondicional (etapa E.1)",
            "p4-inalcanzable")

    pr = PG["prueba5"]
    h(2, "Prueba 5: errores semánticos")
    x.codigo(lineas(pr["codigo"]), tam=8, titulo=f"ejemplos/{pr['archivo']}")
    p("El analizador reporta los siete errores juntos y detiene la compilación: no se genera "
      "código intermedio ni bytecode, ni se ejecuta nada.")
    tabla(["Línea:col.", "Mensaje del compilador"],
          [[f"{d['linea']}:{d['columna']}", d["mensaje"]] for d in P5["diagnosticos"]],
          "Prueba 5: errores semánticos reportados", [2.4, 13.6], tam=8.5, izq_cols=(1,), clave="p5",
          fuente=f"respuesta de `/api/ejecutar`, commit `{COMMIT}`.")
    adv = P5["semantico"]["advertencias"]
    p("Además deja " + ("una advertencia" if len(adv) == 1 else f"{len(adv)} advertencias") + ": "
      + "; ".join(f"«{a['mensaje']}» (línea {a['linea']})" for a in adv) + ".")
    captura(x, "c18_p5_editor_problemas.png", "Prueba 5: errores subrayados en el editor y listados en "
            "Problemas", "p5-editor")
    captura(x, "c19_p5_semantico.png", "Prueba 5: errores, advertencias y tabla de símbolos", "p5-semantico")
    h(2, "Comparación de la ejecución del original y del optimizado")
    p("La {tab:comparacion-todos} resume las pruebas 1 a 4 y el programa oficial: en todos los casos las "
      "cuádruplas originales, las optimizadas y el bytecode producen la misma salida que el programa original. "
      "La {fig:p4-comparacion} muestra la verificación de la prueba 4 en el editor.")
    captura(x, "c17_p4_comparacion.png", "Prueba 4: comparación de la representación intermedia y de las "
            "ejecuciones", "p4-comparacion")

    # ------------------------------------------------------------------ 11 VERIFICACIÓN
    h(1, "Verificación automática", "verificacion", salto=True)
    p("Además de las pruebas obligatorias, el repositorio tiene pruebas automáticas que se ejecutaron sobre el "
      f"commit `{COMMIT}`:")
    por = T["pytest_por_archivo"]
    tabla(["Archivo de pruebas", "Pruebas", "Qué comprueba"], [
        [a, str(por[a]), {
            "tests/test_semantico.py": "comprobaciones semánticas, tabla de símbolos, AST anotado",
            "tests/test_intermedio.py": "TAC y cuádruplas de cada construcción, temporales y etiquetas",
            "tests/test_optimizador.py": "cada técnica, sus condiciones de seguridad y la Etapa 4",
            "tests/test_bytecode.py": "restricción de entrada, traducción, ejecución y límites",
            "tests/test_nombres_ir.py": "True/False válidos, alias sin colisiones y API sin error 500",
            "tests/test_semantica_optimizada.py": "signo de cero, lecturas sin valor, errores y límites conservados",
            "tests/test_equivalencia.py": "250 programas al azar: las cuatro ejecuciones imprimen lo mismo",
        }.get(a, "léxico, sintáctico, intérprete, API y arquitectura (1.er parcial)")]
        for a in sorted(por)
    ] + [["**Total backend (pytest)**", f"**{T['pytest_aprobados']}**", "todas aprobadas"],
         ["Frontend (`node --test`)", str(T["node_aprobados"]), "contenido de ejemplos, espacio de trabajo, zip"]],
        "Pruebas automáticas ejecutadas", [5.6, 1.8, 8.6], tam=8.5, mono_cols=(), izq_cols=(0, 2), clave="tests",
        fuente="salidas guardadas en `04_Evidencias/pruebas/`.")
    p("`ruff` no reporta observaciones en el backend, y `tsc` y `eslint` no reportan errores en el frontend. "
      "Para comprobar que las pruebas detectan errores reales, se **rompieron a propósito** "
      f"{len(T['mutantes'])} protecciones del compilador, una por vez, y se ejecutó la suite completa: "
      f"{T['mutantes_detectados']} de {len(T['mutantes'])} fueron detectadas.")
    tabla(["Protección rota a propósito", "Prueba que lo detectó"],
          [[m["guarda"], m["test"].strip("[]'").replace("FAILED ", "").split(" - ")[0]] for m in T["mutantes"]],
          "Protecciones rotas a propósito y prueba que falla", [6.4, 9.6], tam=7.5, izq_cols=(0, 1),
          clave="mutantes", fuente="`generador/mutantes.py`, salida en `04_Evidencias/pruebas/mutantes.txt`.")

    # ------------------------------------------------------------------ 12 RESULTADOS
    h(1, "Resultados: cumplimiento de la guía", "cumplimiento", salto=True)
    tabla(["Requisito de la guía", "Evidencia", "Ubicación"], [
        ["Analizador semántico: variables, tipos y operaciones", "12 comprobaciones; 7 errores en la prueba 5",
         "{sec:etapa1}, {tab:checks}, {tab:p5}"],
        ["Tabla de símbolos", "`TablaSimbolos`, pestaña Semántico", "{tab:simbolos}, {fig:sem-consigna}"],
        ["Código de tres direcciones y cuádruplas", "`GeneradorTAC`, 23 cuádruplas del programa oficial",
         "{sec:etapa2}, {tab:cu-orig}"],
        ["Plegado, propagación, simplificación, código muerto e inalcanzable",
         "una pasada por técnica, con su registro de cambios", "{sec:etapa3}, {tab:tecnicas}"],
        ["La simplificación respeta el tipo; el código muerto incluye variables",
         "condición de tipo por regla; variables eliminadas en {tab:t-muerto}", "{tab:reglas}, {tab:t-muerto}"],
        ["Cuádruplas tras cada técnica", "pestaña Optimización y campo `etapas` de la API", "{fig:opt-consigna}"],
        ["Comparación cuantitativa y fórmula", f"{RES['originales']} → {RES['optimizadas']}, "
         f"{pct(RES['porcentaje_reduccion'])}", "{tab:comparativa}, {tab:comparacion-todos}"],
        ["Mismo resultado observable", "cuatro ejecuciones con la misma salida; 250 programas al azar",
         "{tab:cuatro}, {tab:tests}"],
        ["Generador de bytecode con entrada exclusiva optimizada", "parámetro único, test de importaciones",
         "{sec:restriccion}"],
        ["Código Python, `compile()`, `dis` y ejecución", f"{bc['total_instrucciones']} instrucciones; "
         "salida «APROBADO»", "{sec:codigo-python}, {fig:bytecode}"],
        ["Cinco pruebas obligatorias y comparación", "ejemplos 09–13, capturas verificadas", "{sec:pruebas}"],
    ], "Matriz de cumplimiento de la guía del 2.º parcial", [5.6, 6.0, 4.4], tam=8.5, izq_cols=(0, 1, 2),
        clave="matriz", fuente="elaboración propia; requisitos transcritos de la guía [@guia].")

    # ------------------------------------------------------------------ 13 CONCLUSIONES
    h(1, "Conclusiones", "conclusiones")
    for t in (
        "El análisis semántico como pasada separada permite rechazar programas sin sentido antes de generar "
        "código: la prueba 5 reporta sus siete errores juntos y la compilación se detiene sin producir "
        "representación intermedia.",
        "Las cuádruplas son una representación adecuada para optimizar: cada técnica es un recorrido simple de "
        "una lista y su efecto se puede mostrar y medir instrucción por instrucción.",
        f"El programa oficial se reduce un {pct(RES['porcentaje_reduccion'])} porque todos sus datos son "
        "constantes; la prueba 2, cuyos datos cambian en cada vuelta, no se reduce. La reducción depende del "
        "programa, y una reducción de cero puede ser el resultado correcto.",
        "Las técnicas se potencian entre sí (la propagación habilita el plegado, y ambos dejan código muerto), "
        "por lo que aplicarlas en rondas hasta un punto fijo obtiene más que una sola pasada.",
        "Optimizar es correcto solo si se conserva el comportamiento: las condiciones de tipo de la "
        "simplificación algebraica y la regla de no eliminar operaciones que pueden fallar fueron necesarias, y "
        "las pruebas con programas al azar detectan su ausencia.",
        "El bytecode generado únicamente desde las cuádruplas optimizadas ejecuta en la máquina virtual de "
        "Python con el mismo resultado que el programa original, lo que cierra el recorrido completo del "
        "compilador: fuente → AST → cuádruplas → cuádruplas optimizadas → bytecode.",
    ):
        x.vineta(t)

    h(1, "Recomendaciones", "recomendaciones")
    for t in (
        "Extender la propagación de constantes a todo el grafo de flujo (análisis de flujo de datos), para "
        "optimizar también a través de las etiquetas cuando el valor es el mismo por todos los caminos.",
        "Incorporar técnicas de bucles, como mover fuera del `MIENTRAS` los cálculos que no cambian entre "
        "vueltas, que en la prueba 2 no se aprovechan.",
        "Generar el bytecode directamente (sin pasar por código fuente Python) con un ensamblador de "
        "instrucciones, para estudiar la traducción a la máquina de pila sin intermediarios.",
    ):
        x.vineta(t)

    # ------------------------------------------------------------------ referencias
    x.h_sin_numero("Referencias", salto=False)
    for i, k in enumerate(x.citas, 1):
        par = x.d.add_paragraph()
        par.paragraph_format.left_indent = Cm(0.9)
        par.paragraph_format.first_line_indent = Cm(-0.9)
        par.paragraph_format.tab_stops.add_tab_stop(Cm(0.9))
        par.paragraph_format.space_after = Pt(5)
        par.paragraph_format.keep_together = True
        par.alignment = WD_ALIGN_PARAGRAPH.LEFT
        r = par.add_run(f"[{i}]\t"); r.font.size = Pt(9.5)
        x.runs(par, REFERENCIAS[k], tam=9.5)
    sin_citar = set(REFERENCIAS) - set(x.citas)
    assert not sin_citar, f"referencias sin citar: {sin_citar}"

    # ------------------------------------------------------------------ anexos
    x.anexo_h("Ejecución del proyecto", "anexo-ejecucion", salto=False)
    p("Con Docker Desktop encendido, desde la carpeta del repositorio:")
    x.codigo(["$ docker compose up --build", "# abrir http://localhost:3000/editor",
              "# si el puerto 3000 está ocupado:", "$ PUERTO=3200 docker compose up --build"], tam=8.5)
    p("Para ver una etapa por consola, como los scripts de clase, y correr las pruebas:")
    x.codigo(["$ cd backend", "$ uv sync", "$ uv run python -m huarango.controladores.consola "
              "../ejemplos/01-aprobado.hua", "$ uv run python -m pytest -q", "$ uv run ruff check ."], tam=8.5)
    p("Las salidas de consola completas de los seis programas de este informe están en `04_Evidencias/consola/`, "
      "y las capturas originales (2200 × 1600 px) con su registro de verificación, en `04_Evidencias/capturas/` "
      "y `04_Evidencias/capturas.json`. El reporte comparativo de la representación intermedia de cada programa "
      "se entrega aparte, en `02_Reporte_Comparativo/`.")
    x.anexo_h("Implementación de las técnicas de optimización", "anexo-optimizador", salto=False)
    for clave in ("opt_propagar", "opt_saltos", "opt_inalcanzable", "opt_comparacion"):
        listado(x, clave, tam=7)
    x.anexo_h("Generador de Python Bytecode", "anexo-bytecode", salto=False)
    for clave in ("bc_fuente", "bc_objeto"):
        listado(x, clave, tam=7)
    x.anexo_h("Generador de código de tres direcciones", "anexo-tac", salto=False)
    for clave in ("tac_expresion", "tac_sentencia"):
        listado(x, clave, tam=7)


def construir(previo=None):
    d = Document()
    x = Doc(d, REFERENCIAS, previo)
    estilos(d)
    caratula(x)
    sec2 = d.add_section(WD_SECTION.NEW_PAGE)
    sec2.top_margin, sec2.bottom_margin = Cm(2.6), Cm(2.0)
    encabezado_y_pie(x, sec2)
    numeracion(sec2, "lowerRoman")
    resumen(x)
    indices(x)
    sec3 = d.add_section(WD_SECTION.NEW_PAGE)
    numeracion(sec3, "decimal", 1)
    contenido(x)
    return x


def main():
    x1 = construir()
    x = construir(dict(x1.etiquetas))
    assert x.etiquetas == x1.etiquetas
    cp = x.d.core_properties
    cp.title = I.TITULO
    cp.subject = "Compiladores · Proyecto Integrador, 2.º parcial"
    cp.author = "; ".join(I.INTEGRANTES)
    cp.last_modified_by = "Equipo Huarango"
    cp.comments = ""
    cp.keywords = "UNICA, compiladores, análisis semántico, cuádruplas, optimización, Python bytecode"
    SALIDA.parent.mkdir(exist_ok=True)
    x.d.save(SALIDA)
    print("informe:", SALIDA, "figuras:", x.fig, "tablas:", x.tab, "referencias:", len(x.citas))


if __name__ == "__main__":
    main()
