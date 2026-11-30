"""Utilidades de python-docx compartidas por el informe (estilos, tablas, figuras, leyendas, campos)."""
import re
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

import identidad as I


def rgb(h):
    return RGBColor.from_string(h)


TINTA, GRIS, WIN, LNX, AMBAR_OSC = rgb(I.TINTA), rgb(I.GRIS), rgb(I.WIN), rgb(I.LNX), rgb(I.FUCSIA_OSC)
ACENTO = rgb(I.GRAFITO)


class Doc:
    """Envuelve un Document y lleva la numeración de secciones, figuras, tablas, citas y referencias cruzadas."""

    def __init__(self, document, referencias, previo=None):
        self.d = document
        self.refs = referencias
        self.previo = previo
        self.fig = self.tab = self.anexo = 0
        self.sec = [0, 0, 0]
        self.etiquetas = {}
        self.citas = []

    # ---------------------------------------------------------- texto
    def resolver(self, texto):
        def cita(m):
            nums = []
            for k in [x.strip() for x in m.group(1).split(",")]:
                if k not in self.refs:
                    raise KeyError(f"referencia desconocida: {k}")
                if k not in self.citas:
                    self.citas.append(k)
                nums.append(self.citas.index(k) + 1)
            return "[" + "], [".join(map(str, nums)) + "]"

        def cruz(m):
            clave = m.group(1) + ":" + m.group(2)
            if self.previo is None:
                return "00"
            if clave not in self.previo:
                raise KeyError(f"etiqueta sin definir: {clave}")
            v = self.previo[clave]
            return {"fig": "Figura ", "tab": "Tabla "}.get(m.group(1), "") + v

        texto = re.sub(r"\[@([^\]]+)\]", cita, texto)
        return re.sub(r"\{(fig|tab|sec):([\w-]+)\}", cruz, texto)

    def etiqueta(self, clave, valor):
        if clave in self.etiquetas:
            raise KeyError(f"etiqueta repetida: {clave}")
        self.etiquetas[clave] = str(valor)

    CURS = re.compile(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])")
    MONO = re.compile(r"`([^`]+)`")

    def runs(self, par, texto, negrita=False, tam=None, color=None, cursiva=False, fuente=None):
        texto = self.resolver(texto)
        enfasis = False
        for k, bloque in enumerate(self.MONO.split(texto)):
            for i, trozo in enumerate([bloque] if k % 2 else bloque.split("**")):
                if i:
                    enfasis = not enfasis
                for j, t in enumerate(self.CURS.split(trozo) if k % 2 == 0 else [trozo]):
                    if not t:
                        continue
                    r = par.add_run(t)
                    r.bold = negrita or enfasis
                    r.italic = cursiva or j % 2 == 1
                    if tam:
                        r.font.size = Pt(tam)
                    if color is not None:
                        r.font.color.rgb = color
                    if k % 2 == 1:
                        r.font.name = I.F_MONO
                        r.font.size = Pt((tam or 10.5) - 1)
                    elif fuente:
                        r.font.name = fuente
        return par

    def p(self, texto="", negrita=False, centro=False, tam=None, color=None, cursiva=False, despues=None, antes=None,
          sangria=None, fuente=None, izq=False):
        par = self.d.add_paragraph()
        par.alignment = (WD_ALIGN_PARAGRAPH.CENTER if centro else WD_ALIGN_PARAGRAPH.LEFT if izq
                         else WD_ALIGN_PARAGRAPH.JUSTIFY)
        f = par.paragraph_format
        if despues is not None:
            f.space_after = Pt(despues)
        if antes is not None:
            f.space_before = Pt(antes)
        if sangria:
            f.left_indent = Cm(sangria)
        self.runs(par, texto, negrita, tam, color, cursiva, fuente)
        return par

    def vineta(self, texto, numerada=False, numero=None):
        if numero is not None:
            par = self.d.add_paragraph()
            f = par.paragraph_format
            f.left_indent = Cm(0.75); f.first_line_indent = Cm(-0.6); f.space_after = Pt(3)
            f.tab_stops.add_tab_stop(Cm(0.75))
            par.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            par.add_run(f"{numero}.\t")
            self.runs(par, texto)
            return par
        par = self.d.add_paragraph(style="List Number" if numerada else "List Bullet")
        par.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        par.paragraph_format.space_after = Pt(3)
        self.runs(par, texto)
        return par

    def h(self, nivel, titulo, clave=None, salto=False):
        s = self.sec
        if nivel == 1:
            self.sec = s = [s[0] + 1, 0, 0]
            num = f"{s[0]}"
        elif nivel == 2:
            s[1] += 1; s[2] = 0
            num = f"{s[0]}.{s[1]}"
        else:
            s[2] += 1
            num = f"{s[0]}.{s[1]}.{s[2]}"
        if clave:
            self.etiqueta("sec:" + clave, num)
        par = self.d.add_heading(f"{num}. {titulo}" if nivel > 1 else f"{num}.  {titulo}", nivel)
        if nivel == 1:
            borde_parrafo(par, "bottom", I.AMBAR, 12, 4)
            par.paragraph_format.page_break_before = False
        return par

    def h_sin_numero(self, titulo, salto=True):
        par = self.d.add_heading(titulo, 1)
        borde_parrafo(par, "bottom", I.AMBAR, 12, 4)
        par.paragraph_format.page_break_before = salto
        return par

    def anexo_h(self, titulo, clave, salto=True):
        self.anexo += 1
        letra = "ABCDEFGH"[self.anexo - 1]
        self.etiqueta("sec:" + clave, f"Anexo {letra}")
        par = self.h_sin_numero(f"Anexo {letra}. {titulo}", salto)
        if not salto:
            par.paragraph_format.space_before = Pt(18)
        return par

    def titulo_preliminar(self, texto, salto_antes=False):
        par = self.d.add_paragraph()
        r = par.add_run(texto); r.bold = True; r.font.size = Pt(16); r.font.name = I.F_TITULO; r.font.color.rgb = TINTA
        par.paragraph_format.space_after = Pt(12)
        par.paragraph_format.page_break_before = salto_antes
        borde_parrafo(par, "bottom", I.AMBAR, 12, 4)
        return par

    # ---------------------------------------------------------- leyendas, tablas, figuras
    def leyenda(self, par, tipo, titulo):
        par.style = self.d.styles["Caption"]
        if tipo == "Figura":
            self.fig += 1; n = self.fig
        else:
            self.tab += 1; n = self.tab
        r = par.add_run(f"{tipo} "); r.bold = True; r.font.color.rgb = TINTA
        rr = campo(par, f" SEQ {tipo} \\* ARABIC ", str(n)); rr.bold = True; rr.font.color.rgb = TINTA
        r = par.add_run(". "); r.bold = True; r.font.color.rgb = TINTA
        self.runs(par, titulo)
        return n

    def fuente_nota(self, texto):
        par = self.d.add_paragraph()
        par.alignment = WD_ALIGN_PARAGRAPH.CENTER
        par.paragraph_format.space_after = Pt(10)
        r = par.add_run(self.resolver("Fuente: " + texto).replace("`", "")); r.italic = True; r.font.size = Pt(8); r.font.color.rgb = GRIS
        return par

    def tabla(self, cabecera, filas, titulo, anchos=None, tam=9.5, centrar=True, clave=None, fuente=None,
              partir=False, mono_cols=(), izq_cols=(), color=I.TINTA, resaltar=None):
        cap = self.d.add_paragraph(); cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
        n = self.leyenda(cap, "Tabla", titulo)
        cap.paragraph_format.keep_with_next = True
        cap.paragraph_format.space_after = Pt(4)
        if clave:
            self.etiqueta("tab:" + clave, n)
        t = self.d.add_table(rows=1, cols=len(cabecera))
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        bordes_tabla(t)
        for i, hd in enumerate(cabecera):
            c = t.rows[0].cells[i]
            par = c.paragraphs[0]
            self.runs(par, str(hd), negrita=True, tam=tam, color=rgb("FFFFFF"))
            par.alignment = WD_ALIGN_PARAGRAPH.CENTER
            par.paragraph_format.space_after = Pt(0)
            c.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            sombrear(c, color)
        trPr = t.rows[0]._tr.get_or_add_trPr()
        th = OxmlElement("w:tblHeader"); th.set(qn("w:val"), "true"); trPr.append(th)
        for k, fila in enumerate(filas):
            cells = t.add_row().cells
            for i, v in enumerate(fila):
                par = cells[i].paragraphs[0]
                self.runs(par, str(v), tam=tam, fuente=I.F_MONO if i in mono_cols else None)
                par.alignment = (WD_ALIGN_PARAGRAPH.LEFT if (not centrar or i in izq_cols)
                                 else WD_ALIGN_PARAGRAPH.CENTER)
                par.paragraph_format.space_after = Pt(0)
                par.paragraph_format.line_spacing = 1.05
                cells[i].vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
                if resaltar and resaltar(k, fila):
                    sombrear(cells[i], I.AMBAR_SUAVE)
                elif k % 2 == 1:
                    sombrear(cells[i], "F4F1F6")
        if anchos:
            for fila in t.rows:
                for i, w in enumerate(anchos):
                    fila.cells[i].width = Cm(w)
        for k, fila in enumerate(t.rows):
            fila._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
            if not partir:
                for celda in fila.cells:
                    for par in celda.paragraphs:
                        par.paragraph_format.keep_with_next = k < len(t.rows) - 1 or bool(fuente)
            elif fuente and k == len(t.rows) - 1:
                for celda in fila.cells:
                    celda.paragraphs[-1].paragraph_format.keep_with_next = True
        if fuente:
            self.fuente_nota(fuente)
        else:
            self.d.add_paragraph().paragraph_format.space_after = Pt(2)
        return t

    def figura(self, ruta, titulo, ancho=15.5, clave=None, fuente="elaboración propia."):
        par = self.d.add_paragraph(); par.alignment = WD_ALIGN_PARAGRAPH.CENTER
        par.paragraph_format.keep_with_next = True
        par.paragraph_format.space_after = Pt(0)
        par.add_run().add_picture(str(ruta), width=Cm(ancho))
        cap = self.d.add_paragraph(); cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
        n = self.leyenda(cap, "Figura", titulo)
        if fuente:
            cap.paragraph_format.keep_with_next = True; cap.paragraph_format.space_after = Pt(0)
            self.fuente_nota(fuente)
        if clave:
            self.etiqueta("fig:" + clave, n)
        return n

    def codigo(self, lineas, tam=8.5, titulo=None):
        """Párrafos sombreados: el código largo fluye sin una fila indivisible."""
        entradas = ([titulo] if titulo else []) + list(lineas)
        for i, linea in enumerate(entradas):
            par = self.d.add_paragraph()
            pf = par.paragraph_format
            pf.space_before = Pt(0); pf.space_after = Pt(0); pf.line_spacing = 1.0
            pf.keep_together = True
            pf.keep_with_next = i < len(entradas) - 1 and (len(lineas) <= 12 or i < 2 or i >= len(entradas) - 4)
            pf.left_indent = Cm(0.15); pf.right_indent = Cm(0.15)
            par.alignment = WD_ALIGN_PARAGRAPH.LEFT
            shd = OxmlElement("w:shd"); shd.set(qn("w:fill"), "1C1622")
            par._p.get_or_add_pPr().append(shd)
            borde_parrafo(par, "left", I.AMBAR, 18, 3)
            es_titulo = bool(titulo) and i == 0
            r = par.add_run(linea if linea else " ")
            r.font.name = I.F_TITULO if es_titulo else I.F_MONO
            r.font.size = Pt(8 if es_titulo else tam)
            r.bold = es_titulo
            r.font.color.rgb = rgb(I.AMBAR if es_titulo else "FFE300" if linea.startswith(("PS> ", "$ ", "> ")) else "EDE9F2")
        self.d.add_paragraph().paragraph_format.space_after = Pt(2)

    def recuadro(self, titulo, texto, color=I.AMBAR, fondo=I.AMBAR_SUAVE):
        t = self.d.add_table(rows=1, cols=1); t.alignment = WD_TABLE_ALIGNMENT.CENTER
        c = t.rows[0].cells[0]; c.width = Cm(16)
        sombrear(c, fondo)
        bordes_celda(c, left=(color, 24))
        p0 = c.paragraphs[0]
        r = p0.add_run(titulo.upper()); r.bold = True; r.font.size = Pt(8.5); r.font.color.rgb = AMBAR_OSC
        r.font.name = I.F_TITULO
        p0.paragraph_format.space_after = Pt(2); p0.paragraph_format.space_before = Pt(3)
        p0.paragraph_format.keep_with_next = True
        for linea in texto.split("\n"):
            pp = c.add_paragraph(); pp.paragraph_format.space_after = Pt(3)
            pp.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            self.runs(pp, linea, tam=10)
        t.rows[0]._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
        self.d.add_paragraph().paragraph_format.space_after = Pt(0)


# ---------------------------------------------------------------- XML de bajo nivel
def sombrear(celda, color):
    tcPr = celda._tc.get_or_add_tcPr()
    for viejo in tcPr.findall(qn("w:shd")):
        tcPr.remove(viejo)
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear"); shd.set(qn("w:color"), "auto"); shd.set(qn("w:fill"), color)
    tcPr.append(shd)


def bordes_celda(celda, **lados):
    tcPr = celda._tc.get_or_add_tcPr()
    for viejo in tcPr.findall(qn("w:tcBorders")):
        tcPr.remove(viejo)
    b = OxmlElement("w:tcBorders")
    for lado in ("top", "left", "bottom", "right"):
        e = OxmlElement(f"w:{lado}")
        v = lados.get(lado)
        if v:
            e.set(qn("w:val"), "single"); e.set(qn("w:sz"), str(v[1])); e.set(qn("w:color"), v[0])
        else:
            e.set(qn("w:val"), "nil")
        b.append(e)
    shd = tcPr.find(qn("w:shd"))
    if shd is not None:
        shd.addprevious(b)
    else:
        tcPr.append(b)


def bordes_tabla(t, color=I.LINEA, sz=4):
    b = OxmlElement("w:tblBorders")
    for lado in ("top", "left", "bottom", "right", "insideH", "insideV"):
        e = OxmlElement(f"w:{lado}")
        e.set(qn("w:val"), "single"); e.set(qn("w:sz"), str(sz)); e.set(qn("w:color"), color)
        b.append(e)
    t._tbl.tblPr.append(b)


def sin_bordes(t):
    b = OxmlElement("w:tblBorders")
    for lado in ("top", "left", "bottom", "right", "insideH", "insideV"):
        e = OxmlElement(f"w:{lado}"); e.set(qn("w:val"), "nil"); b.append(e)
    t._tbl.tblPr.append(b)


def campo(parrafo, instr, texto="1"):
    r = parrafo.add_run()
    a = OxmlElement("w:fldChar"); a.set(qn("w:fldCharType"), "begin"); r._r.append(a)
    t = OxmlElement("w:instrText"); t.set(qn("xml:space"), "preserve"); t.text = instr; r._r.append(t)
    b = OxmlElement("w:fldChar"); b.set(qn("w:fldCharType"), "separate"); r._r.append(b)
    r2 = parrafo.add_run(texto)
    c = OxmlElement("w:fldChar"); c.set(qn("w:fldCharType"), "end"); r2._r.append(c)
    return r2


def borde_parrafo(par, lado="bottom", color=I.AMBAR, sz=12, espacio=4):
    pPr = par._p.get_or_add_pPr()
    b = OxmlElement("w:pBdr")
    e = OxmlElement(f"w:{lado}")
    e.set(qn("w:val"), "single"); e.set(qn("w:sz"), str(sz)); e.set(qn("w:space"), str(espacio))
    e.set(qn("w:color"), color)
    b.append(e)
    pPr.append(b)


def fuente_estilo(estilo, nombre):
    rpr = estilo.element.get_or_add_rPr()
    rf = rpr.find(qn("w:rFonts"))
    if rf is None:
        rf = OxmlElement("w:rFonts"); rpr.insert(0, rf)
    for k in ("w:asciiTheme", "w:hAnsiTheme", "w:eastAsiaTheme", "w:cstheme"):
        if rf.get(qn(k)) is not None:
            del rf.attrib[qn(k)]
    for k in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rf.set(qn(k), nombre)


def numeracion(seccion, formato, inicio=1):
    sectPr = seccion._sectPr
    for viejo in sectPr.findall(qn("w:pgNumType")):
        sectPr.remove(viejo)
    pg = OxmlElement("w:pgNumType"); pg.set(qn("w:fmt"), formato); pg.set(qn("w:start"), str(inicio))
    cols = sectPr.find(qn("w:cols"))
    if cols is not None:
        cols.addprevious(pg)
    else:
        sectPr.append(pg)


def estilos(d):
    def estilo(nombre, tipo=1):
        try:
            return d.styles[nombre]
        except KeyError:
            return d.styles.add_style(nombre, tipo)

    n = d.styles["Normal"]
    fuente_estilo(n, I.F_CUERPO); n.font.size = Pt(10.5); n.font.color.rgb = TINTA
    n.paragraph_format.space_after = Pt(6); n.paragraph_format.line_spacing = 1.18
    for i, (tam, antes, despues) in enumerate([(16, 6, 12), (12.5, 14, 6), (11, 10, 4)], start=1):
        hd = d.styles[f"Heading {i}"]
        fuente_estilo(hd, I.F_TITULO)
        hd.font.size = Pt(tam); hd.font.bold = True; hd.font.italic = False
        hd.font.color.rgb = TINTA if i != 2 else rgb("2F3A4A")
        hd.paragraph_format.space_before = Pt(antes); hd.paragraph_format.space_after = Pt(despues)
        hd.paragraph_format.keep_with_next = True
    for nombre in ("List Bullet", "List Number"):
        fuente_estilo(d.styles[nombre], I.F_CUERPO); d.styles[nombre].font.size = Pt(10.5)
    cap = estilo("Caption")
    fuente_estilo(cap, I.F_CUERPO); cap.font.size = Pt(9); cap.font.bold = False; cap.font.italic = False
    cap.font.color.rgb = TINTA
    cap.paragraph_format.space_before = Pt(3); cap.paragraph_format.space_after = Pt(9)
    for k in (1, 2):
        toc = estilo(f"TOC {k}")
        fuente_estilo(toc, I.F_CUERPO); toc.font.size = Pt(10.5 if k == 1 else 10)
        toc.font.bold = k == 1
        toc.paragraph_format.space_after = Pt(3 if k == 1 else 1)
        toc.paragraph_format.space_before = Pt(6 if k == 1 else 0)
        if k == 2:
            toc.paragraph_format.left_indent = Cm(0.6)
    tf = estilo("Table of Figures")
    fuente_estilo(tf, I.F_CUERPO); tf.font.size = Pt(10); tf.paragraph_format.space_after = Pt(3)
