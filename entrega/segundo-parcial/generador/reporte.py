"""Genera el «Reporte comparativo de la representación intermedia» (entregable de la guía, Etapa 4).

Para cada programa: tabla comparativa con la fórmula, cuádruplas originales y optimizadas lado a lado,
cambios por técnica y verificación de la ejecución. Usa los mismos datos congelados que el informe.
"""
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Cm, Pt

import identidad as I
import informe as INF
from docx_util import AMBAR_OSC, GRIS, TINTA, Doc, bordes_celda, campo, estilos, numeracion, sin_bordes

SALIDA = INF.RAIZ / "02_Reporte_Comparativo" / "Reporte_Comparativo_IR_Huarango.docx"
ORDEN = ("consigna", "prueba1", "prueba2", "prueba3", "prueba4")
REFS = {k: INF.REFERENCIAS[k] for k in ("guia", "s11", "s12")}


def portada(x):
    d = x.d
    sec = d.sections[0]
    sec.page_height, sec.page_width = Cm(29.7), Cm(21.0)
    sec.left_margin = sec.right_margin = Cm(2.5)
    sec.top_margin, sec.bottom_margin = Cm(2.0), Cm(1.8)
    t = d.add_table(rows=1, cols=3)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    sin_bordes(t)
    c = t.rows[0].cells
    c[0].paragraphs[0].add_run().add_picture(str(INF.REC / "logo_unica.png"), height=Cm(3.0))
    par = c[1].paragraphs[0]
    par.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = par.add_run("UNIVERSIDAD NACIONAL\n«SAN LUIS GONZAGA»")
    r.bold = True; r.font.size = Pt(15); r.font.color.rgb = TINTA; r.font.name = I.F_TITULO
    par2 = c[1].add_paragraph()
    par2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = par2.add_run("FACULTAD DE INGENIERÍA DE SISTEMAS")
    r.bold = True; r.font.size = Pt(10.5); r.font.color.rgb = AMBAR_OSC; r.font.name = I.F_TITULO
    c[2].paragraphs[0].add_run().add_picture(str(INF.REC / "logo_fis.png"), height=Cm(3.1))
    c[2].paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.RIGHT
    for k, w in enumerate((3.4, 9.2, 3.4)):
        c[k].width = Cm(w)
        c[k].vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
    x.p("", despues=40)
    x.p(I.CURSO, True, True, 12, AMBAR_OSC, despues=2, fuente=I.F_TITULO)
    x.p(I.SUBTITULO, False, True, 11, GRIS, despues=30)
    par = x.p("", centro=True, despues=10)
    r = par.add_run("Reporte comparativo de la representación intermedia")
    r.bold = True; r.font.size = Pt(22); r.font.color.rgb = TINTA; r.font.name = I.F_TITULO
    x.p("Huarango · cuádruplas originales frente a cuádruplas optimizadas (Etapa 4)", False, True, 11.5, GRIS,
        despues=40)
    info = d.add_table(rows=0, cols=2)
    info.alignment = WD_TABLE_ALIGNMENT.CENTER
    sin_bordes(info)
    for etq, valor in (("DOCENTE", I.DOCENTE), ("INTEGRANTES", "\n".join(I.INTEGRANTES)),
                       ("CICLO Y SECCIÓN", I.CICLO_SECCION),
                       ("CÓDIGO EVALUADO", f"rama {INF.R['rama']}, commit {INF.COMMIT}")):
        fila = info.add_row().cells
        fila[0].width, fila[1].width = Cm(4.4), Cm(9.6)
        a = fila[0].paragraphs[0]
        a.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        r = a.add_run(etq); r.bold = True; r.font.size = Pt(9); r.font.color.rgb = AMBAR_OSC; r.font.name = I.F_TITULO
        b = fila[1].paragraphs[0]
        r = b.add_run(valor); r.font.size = Pt(11)
        b.paragraph_format.left_indent = Cm(0.3)
        for celda in fila:
            celda.paragraphs[0].paragraph_format.space_after = Pt(10)
        bordes_celda(fila[1], left=(I.AMBAR, 12))
    x.p("", despues=40)
    x.p(I.LUGAR_FECHA, True, True, 11.5, TINTA, fuente=I.F_TITULO)


def lado_a_lado(x, original, optimizado, titulo):
    filas = []
    for i in range(max(len(original), len(optimizado))):
        a = original[i] if i < len(original) else ""
        b = optimizado[i] if i < len(optimizado) else ""
        filas.append([a.split(". ", 1)[0] if a else "", a.split(". ", 1)[1] if a else "",
                      b.split(". ", 1)[0] if b else "", b.split(". ", 1)[1] if b else ""])
    x.tabla(["N.º", "Código original (TAC)", "N.º", "Código optimizado (TAC)"], filas, titulo,
            [1.0, 7.0, 1.0, 7.0], tam=8, mono_cols=(1, 3), izq_cols=(1, 3), partir=len(filas) > 26,
            fuente=f"respuesta de `/api/ejecutar`, commit `{INF.COMMIT}`.")


def programa(x, clave, primero=False):
    datos = INF.PG[clave]
    r = datos["respuesta"]
    s = r["optimizacion"]["resumen"]
    k = r["comparacion"]
    assert k["iguales"]
    x.h(1, datos["titulo"], clave, salto=not primero)
    x.codigo(INF.lineas(datos["codigo"]), tam=8, titulo=f"ejemplos/{datos['archivo']}")
    x.tabla(["Métrica", "Valor"], [
        ["Número de cuádruplas originales", str(s["originales"])],
        ["Número de cuádruplas optimizadas", str(s["optimizadas"])],
        ["Cantidad de instrucciones eliminadas", str(s["eliminadas"])],
        ["Cantidad de operaciones simplificadas",
         INF.desglose_simplificadas(s)],
        ["Propagaciones de constantes y copias", str(s["propagaciones"])],
        ["Porcentaje de reducción de instrucciones", INF.pct(s["porcentaje_reduccion"])],
        ["Rondas hasta que ninguna técnica cambia nada", str(s["rondas"])],
        ["Instrucciones ejecutadas (original → optimizado)",
         f"{k['original']['instrucciones_ejecutadas']} → {k['optimizado']['instrucciones_ejecutadas']} "
         f"(−{INF.pct(k['porcentaje_ejecucion'])})"],
        ["Mismo resultado observable", "Sí"],
    ], f"{datos['titulo'].split(':')[0]}: comparación cuantitativa", [10.0, 6.0], tam=9, izq_cols=(0,))
    x.p(f"Porcentaje de reducción = (({s['originales']} − {s['optimizadas']}) / {s['originales']}) × 100 = "
        f"**{INF.pct(s['porcentaje_reduccion'])}**", centro=True)
    x.tabla(["Técnica", "Cambios", "Instrucciones eliminadas"],
            [[t["tecnica"], str(t["cambios"]), str(t["eliminadas"])] for t in s["por_tecnica"]],
            f"{datos['titulo'].split(':')[0]}: cambios por técnica", [9.0, 3.0, 4.0], tam=9, izq_cols=(0,))
    lado_a_lado(x, r["intermedio"]["tac"], r["optimizacion"]["tac"],
                f"{datos['titulo'].split(':')[0]}: representación intermedia original y optimizada")
    x.tabla(["Ejecución", "Salida", "Pasos"], [
        ["Programa original (AST)", " · ".join(k["interprete"]["salida"]), "—"],
        ["Cuádruplas originales", " · ".join(k["original"]["salida"]), str(k["original"]["instrucciones_ejecutadas"])],
        ["Cuádruplas optimizadas", " · ".join(k["optimizado"]["salida"]),
         str(k["optimizado"]["instrucciones_ejecutadas"])],
        ["Python Bytecode", " · ".join(k["bytecode"]["salida"]), f"{k['bytecode']['lineas_ejecutadas']} líneas"],
    ], f"{datos['titulo'].split(':')[0]}: verificación del resultado observable", [5.0, 7.5, 3.5], tam=8.5,
        izq_cols=(0, 1))


def construir(previo=None):
    d = Document()
    x = Doc(d, REFS, previo)
    estilos(d)
    portada(x)
    sec = d.add_section(WD_SECTION.NEW_PAGE)
    sec.top_margin, sec.bottom_margin = Cm(2.6), Cm(2.0)
    INF.encabezado_y_pie(x, sec)
    numeracion(sec, "decimal", 1)
    x.titulo_preliminar("Resumen comparativo")
    x.p("La guía del 2.º parcial pide comparar la representación intermedia original con la optimizada: número de "
        "cuádruplas antes y después, instrucciones eliminadas, operaciones simplificadas, porcentaje de reducción "
        "y verificación de que ambos programas producen el mismo resultado observable [@guia]. Las técnicas "
        "aplicadas son las de las Sesiones 11 y 12 [@s11], [@s12]. Este reporte presenta esa comparación para el "
        "programa oficial y las cuatro pruebas que se ejecutan; la quinta prueba se detiene en el análisis "
        "semántico y no genera representación intermedia.")
    filas = []
    tot_o = tot_p = 0
    for clave in ORDEN:
        r = INF.PG[clave]["respuesta"]
        s = r["optimizacion"]["resumen"]
        k = r["comparacion"]
        tot_o += s["originales"]
        tot_p += s["optimizadas"]
        filas.append([INF.PG[clave]["titulo"].split(":")[0], str(s["originales"]), str(s["optimizadas"]),
                      str(s["eliminadas"]), str(s["simplificadas"]), INF.pct(s["porcentaje_reduccion"]),
                      f"{k['original']['instrucciones_ejecutadas']} → {k['optimizado']['instrucciones_ejecutadas']}",
                      "Sí" if k["iguales"] else "No"])
    filas.append(["**Total**", f"**{tot_o}**", f"**{tot_p}**", f"**{tot_o - tot_p}**", "", 
                  f"**{INF.pct(round((tot_o - tot_p) / tot_o * 100, 2))}**", "", ""])
    x.tabla(["Programa", "Orig.", "Optim.", "Elim.", "Simpl.", "Reducción", "Ejecutadas", "Igual"], filas,
            "Comparación de la representación intermedia de todos los programas",
            [3.6, 1.3, 1.4, 1.3, 1.3, 2.2, 2.6, 1.3], tam=8.5, fuente=f"respuestas de `/api/ejecutar`, commit "
            f"`{INF.COMMIT}`.")
    x.p("**Interpretación.** La reducción depende de cuánto del programa se puede conocer en compilación. El "
        "programa oficial y las pruebas 1 y 3 trabajan con constantes, por eso pierden entre el 65 % y el 76 % de "
        "sus cuádruplas. La prueba 2 no se reduce porque sus valores dependen del contador del bucle: no hay nada "
        "que las técnicas locales implementadas logren simplificar; esto no descarta otras optimizaciones "
        "equivalentes de alcance global o sobre bucles. En la prueba 4, el código "
        "baja de 23 a 9 cuádruplas y el trabajo ejecutado baja aún más (de 65 a 26 instrucciones), porque lo "
        "eliminado estaba dentro de un bucle de tres vueltas. En los cinco programas, las cuádruplas originales, "
        "las optimizadas y el bytecode producen exactamente la misma salida.")
    for i, clave in enumerate(ORDEN):
        programa(x, clave)
    x.h_sin_numero("Referencias", salto=False)
    for i, k in enumerate(x.citas, 1):
        par = x.d.add_paragraph()
        par.paragraph_format.left_indent = Cm(0.9)
        par.paragraph_format.first_line_indent = Cm(-0.9)
        par.paragraph_format.tab_stops.add_tab_stop(Cm(0.9))
        par.paragraph_format.space_after = Pt(5)
        r = par.add_run(f"[{i}]\t"); r.font.size = Pt(9.5)
        x.runs(par, REFS[k], tam=9.5)
    assert set(REFS) == set(x.citas)
    return x


def main():
    x1 = construir()
    x = construir(dict(x1.etiquetas))
    cp = x.d.core_properties
    cp.title = "Reporte comparativo de la representación intermedia · Huarango"
    cp.author = "; ".join(I.INTEGRANTES)
    cp.last_modified_by = "Equipo Huarango"
    cp.comments = ""
    SALIDA.parent.mkdir(exist_ok=True)
    x.d.save(SALIDA)
    print("reporte:", SALIDA, "tablas:", x.tab)


if __name__ == "__main__":
    main()
