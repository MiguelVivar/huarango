"""Genera el PPTX editable de Huarango: el compilador explicado con capturas reales de su código y de su interfaz.

Requiere las capturas de scripts/capturas_codigo.py (código del commit y salidas reales del backend) y los
recortes de scripts/recortes_interfaz.py (capturas reales de la interfaz en la demo Docker):

    python scripts/generar_presentacion.py --capturas <carpeta>/codigo --interfaz <carpeta>/interfaz \
        --salida Huarango-Presentacion.pptx

El contenido está en presentacion_contenido.py. El generador falla si una diapositiva cita una línea que no
aparece en su captura, si falta una captura o si el código quedaría por debajo del tamaño mínimo legible.
"""

import argparse
import json
import re
from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt
from presentacion_contenido import ARCHIVOS, DIAPOSITIVAS, EQUIPO, EQUIVALENCIAS, PREGUNTAS, PROPIAS, REPOSITORIO

COLORES = {
    "tinta": "120E17",
    "panel": "1C1622",
    "papel": "FBFAF6",
    "humo": "B9AFC4",
    "gris": "7E7489",
    "amarillo": "FFE300",
    "celeste": "20C4FF",
    "naranja": "FF7A00",
    "verde": "2BF27A",
    "fucsia": "FF2D8F",
}
ANCHO, ALTO = 13.333333, 7.5
MARGEN = 0.55
ARRIBA = 1.62  # Debajo del título.
ABAJO = 6.92  # Encima del pie.
FUENTE_CODIGO_PX = 20  # Tamaño con el que capturas_codigo.py dibuja el código.
PT_MAXIMO = 22.0
PT_MINIMO = 11.5
OFICIALES = 10  # Preguntas literales de la sección 12 del Word; las demás son complementarias.


def rgb(nombre):
    return RGBColor.from_string(COLORES.get(nombre, nombre))


def puntos_codigo(escala):
    """Tamaño, en puntos, del código de una captura colocada a esa escala (1 px CSS = 1/96 de pulgada)."""
    return FUENTE_CODIGO_PX / 96 * 72 * escala


def rango(referencia):
    numeros = [int(n) for n in re.findall(r"\d+", referencia)]
    return numeros[0], numeros[-1]


class Deck:
    def __init__(self, capturas, interfaz):
        self.prs = Presentation()
        self.prs.slide_width = Inches(ANCHO)
        self.prs.slide_height = Inches(ALTO)
        manifiesto = json.loads((capturas / "capturas.json").read_text(encoding="utf-8"))
        self.capturas = {c["id"]: {**c, "archivo": capturas / c["imagen"]} for c in manifiesto["capturas"]}
        self.metricas = manifiesto["metricas"]
        self.commit_backend = manifiesto["commit_backend"]
        # Capturas reales de la interfaz (recortes_interfaz.py), tomadas en la verificación en navegador.
        self.interfaz = json.loads((interfaz / "interfaz.json").read_text(encoding="utf-8"))
        for c in self.interfaz["capturas"]:
            self.capturas[c["id"]] = {**c, "archivo": interfaz / c["imagen"]}
        self.indice = []
        self.tamanos = []

    # ---- piezas básicas -------------------------------------------------------------------------------
    def caja(self, s, x, y, w, h, fondo, borde=None):
        forma = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
        if fondo:
            forma.fill.solid()
            forma.fill.fore_color.rgb = rgb(fondo)
        else:
            forma.fill.background()
        if borde:
            forma.line.color.rgb = rgb(borde)
            forma.line.width = Pt(3)
        else:
            forma.line.fill.background()
        forma.shadow.inherit = False
        return forma

    def texto(
        self,
        s,
        contenido,
        x,
        y,
        w,
        h,
        size=20,
        color="papel",
        font="Aptos",
        bold=False,
        alinear=None,
        centrar_vertical=False,
        espacio=6,
    ):
        caja = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
        tf = caja.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_right = Inches(0)
        tf.margin_top = tf.margin_bottom = Inches(0.03)
        if centrar_vertical:
            tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        parrafos = contenido if isinstance(contenido, list) else [[(linea, {})] for linea in contenido.split("\n")]
        for i, runs in enumerate(parrafos):
            p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
            if alinear:
                p.alignment = alinear
            p.space_after = Pt(espacio)
            for valor, estilo in runs:
                r = p.add_run()
                r.text = valor
                r.font.name = estilo.get("font", font)
                r.font.size = Pt(estilo.get("size", size))
                r.font.bold = estilo.get("bold", bold)
                r.font.color.rgb = rgb(estilo.get("color", color))
                if estilo.get("link"):
                    # El enlace va en la forma: en un run, PowerPoint lo pintaría con el azul del tema.
                    caja.click_action.hyperlink.address = estilo["link"]
        return caja

    def nueva(self, titulo, fase, etiqueta, nota, fuentes="", tamano_titulo=34):
        s = self.prs.slides.add_slide(self.prs.slide_layouts[6])
        s.background.fill.solid()
        s.background.fill.fore_color.rgb = rgb("tinta")
        n = len(self.prs.slides)
        if titulo:
            self.caja(s, 0, 0, ANCHO, 0.09, fase)
            self.texto(s, etiqueta, MARGEN, 0.24, 12.2, 0.3, 12, fase, bold=True)
            self.texto(s, titulo, MARGEN, 0.6, 12.2, 0.85, tamano_titulo, "papel", "Impact")
        self.texto(s, "HUARANGO  ·  EL COMPILADOR POR DENTRO", MARGEN, 7.08, 9.0, 0.24, 10, "gris")
        self.texto(s, f"{n:02}", 12.18, 7.08, 0.6, 0.24, 10, fase, alinear=PP_ALIGN.RIGHT)
        s.notes_slide.notes_text_frame.text = nota + (f"\n\n{fuentes}" if fuentes else "")
        self.indice.append({"diapositiva": n, "titulo": titulo or etiqueta, "seccion": etiqueta})
        return s

    # ---- capturas ---------------------------------------------------------------------------------------
    def captura(self, ident):
        dato = self.capturas.get(ident)
        if dato is None or not dato["archivo"].is_file():
            raise FileNotFoundError(f"Falta la captura real {ident!r}; ver capturas_codigo.py y recortes_interfaz.py")
        return dato

    def colocar(self, s, ids, x, y, w, h, disposicion="horizontal", separacion=0.22):
        """Coloca las capturas con una sola escala (mismo tamaño de letra); devuelve ancho y alto usados."""
        datos = [self.captura(i) for i in ids]
        anchos = [d["ancho_css"] / 96 for d in datos]
        altos = [d["alto_css"] / 96 for d in datos]
        huecos = separacion * (len(datos) - 1)
        if disposicion == "horizontal":
            escala = min((w - huecos) / sum(anchos), h / max(altos))
        else:
            escala = min(w / max(anchos), (h - huecos) / sum(altos))
        escala = min(escala, PT_MAXIMO / puntos_codigo(1))
        if any(d["tipo"] != "interfaz" for d in datos):  # La letra mínima se exige al código y a las salidas.
            pt = puntos_codigo(escala)
            if pt < PT_MINIMO:
                raise ValueError(f"El código de {ids} quedaría a {pt:.1f} pt; dividir la captura")
            self.tamanos.append({"diapositiva": len(self.prs.slides), "capturas": ids, "pt_codigo": round(pt, 1)})
        else:
            self.tamanos.append({"diapositiva": len(self.prs.slides), "capturas": ids, "pt_codigo": None})
        cx, cy = x, y
        for dato, a, b in zip(datos, anchos, altos, strict=True):
            s.shapes.add_picture(
                str(dato["archivo"]),
                Inches(cx),
                Inches(cy),
                width=Inches(a * escala),
                height=Inches(b * escala),
            )
            if disposicion == "horizontal":
                cx += a * escala + separacion
            else:
                cy += b * escala + separacion
        if disposicion == "horizontal":
            return sum(anchos) * escala + huecos, max(altos) * escala
        return max(anchos) * escala, sum(altos) * escala + huecos

    def fuentes(self, ids):
        partes = []
        for i in ids:
            d = self.captura(i)
            if d["tipo"] == "codigo":
                partes.append(f"{d['ruta']}, líneas {d['desde']}–{d['hasta']} (commit {d['commit_archivo'][:7]})")
            elif d["tipo"] == "interfaz":
                recorte = f", recorte {d['rectangulo']}" if d["rectangulo"] else ""
                partes.append(f"interfaz real {d['original']}{recorte}")
            else:
                partes.append(f"salida de {d['comando']} (backend {d['commit_backend'][:7]})")
        texto = "Capturas reales: " + "; ".join(partes) + "."
        if any(self.captura(i)["tipo"] == "interfaz" for i in ids):
            i = self.interfaz
            texto += (
                f" La interfaz se capturó en la demo Docker ({i['base']}) durante una verificación en navegador "
                f"con {i['aprobados']}/{i['escenarios']} escenarios aprobados; los recortes no cambian píxeles."
            )
        return texto

    def comprobar_referencias(self, ids, texto, donde):
        codigo = [self.captura(i) for i in ids if self.captura(i)["tipo"] == "codigo"]
        for ref in re.findall(r"L\d+(?:–\d+)?", texto):
            a, b = rango(ref)
            if not any(c["desde"] <= a and b <= c["hasta"] for c in codigo):
                raise ValueError(f"{donde}: {ref} no aparece en las capturas {ids}")

    def resumen_pytest(self):
        return self.captura("salida-pytest")["texto"].strip().split("\n")[-1]

    def franjas(self, s):
        for i, fase in enumerate(("amarillo", "celeste", "naranja", "fucsia")):
            self.caja(s, i * ANCHO / 4, 0, ANCHO / 4, 0.14, fase)

    # ---- tipos de diapositiva ----------------------------------------------------------------------------
    def portada(self, _):
        s = self.nueva(
            "",
            "amarillo",
            "PORTADA",
            "Presentar el proyecto: Huarango es un intérprete de un lenguaje en español hecho con Python "
            "y PLY. Esta presentación recorre el compilador por dentro con capturas de su código real, con el AST "
            "construido con clases como en la Sesión 6.",
        )
        self.franjas(s)
        self.texto(s, "HUARANGO", MARGEN, 1.0, 12.2, 1.95, 110, "amarillo", "Impact")
        self.texto(s, "EL COMPILADOR POR DENTRO", MARGEN, 2.95, 12.2, 0.9, 44, "papel", "Impact")
        self.texto(s, "Análisis léxico  →  AST  →  intérprete", MARGEN, 4.1, 12.2, 0.5, 24, "humo")
        subtitulo = "Python 3 · PLY Lex & Yacc · AST con clases (Sesión 6) · FastAPI"
        self.texto(s, subtitulo, MARGEN, 4.65, 12.2, 0.5, 24, "humo")
        self.texto(s, "Proyecto Integrador · Compiladores · 1.er parcial · 2026", MARGEN, 6.15, 12.2, 0.4, 18, "gris")

    def equipo(self, _):
        s = self.nueva(
            "EL EQUIPO",
            "fucsia",
            "CRÉDITOS",
            "Integrantes del equipo. No se atribuyen roles individuales que no estén confirmados.",
        )
        self.texto(
            s, [[("▸  ", {"color": "fucsia"}), (n, {})] for n in EQUIPO], MARGEN, 1.85, 12.2, 3.7, 28, espacio=10
        )
        self.texto(
            s,
            "Compiladores · UNSLG · Sección B\nDocente: Ing. Freddy Gustavo Ventura Fernández",
            MARGEN,
            5.75,
            12.2,
            0.95,
            18,
            "humo",
        )

    def lista(self, d):
        s = self.nueva(d["titulo"], d["fase"], d["etiqueta"], d["nota"])
        for i, columna in enumerate(d["columnas"]):
            self.texto(
                s,
                [[("▸  ", {"color": d["fase"]}), (linea, {})] for linea in columna],
                MARGEN + i * 6.25,
                1.95,
                5.9,
                4.7,
                23,
                espacio=16,
            )

    def arquitectura(self, d):
        s = self.nueva("TRES FASES, UN CONTROLADOR", "verde", "ARQUITECTURA DEL BACKEND", d["nota"])
        etapas = [
            ("Código fuente", "texto .hua", "humo"),
            ("lexer.py", "PLY lex", "amarillo"),
            ("parser.py", "crea los nodos", "celeste"),
            ("interprete.py", "recorre el AST", "naranja"),
            ("Respuesta", "salida y variables", "humo"),
        ]
        flechas = ["texto", "tokens", "AST", "valores"]
        w, gap, y = 1.85, 0.74, 2.75
        for i, (nombre, detalle, color) in enumerate(etapas):
            x = MARGEN + i * (w + gap)
            self.caja(s, x, y, w, 1.3, "panel", color)
            self.texto(s, nombre, x + 0.05, y + 0.22, w - 0.1, 0.45, 16, color, "Consolas", True, PP_ALIGN.CENTER)
            self.texto(s, detalle, x + 0.08, y + 0.74, w - 0.16, 0.4, 15, "humo", alinear=PP_ALIGN.CENTER)
            if i < len(flechas):
                flecha = s.shapes.add_shape(
                    MSO_SHAPE.RIGHT_ARROW, Inches(x + w + 0.1), Inches(y + 0.62), Inches(gap - 0.2), Inches(0.28)
                )
                flecha.fill.solid()
                flecha.fill.fore_color.rgb = rgb("papel")
                flecha.line.fill.background()
                self.texto(s, flechas[i], x + w, y + 0.22, gap, 0.35, 13, "papel", alinear=PP_ALIGN.CENTER)
        x1 = MARGEN + w + gap
        x2 = MARGEN + 3 * (w + gap) + w
        self.caja(s, x1, 1.8, x2 - x1, 0.62, "verde")
        self.texto(
            s,
            "compilacion.py · ejecutar_codigo(): una fase tras otra",
            x1 + 0.1,
            1.83,
            x2 - x1 - 0.2,
            0.56,
            15,
            "tinta",
            "Consolas",
            True,
            PP_ALIGN.CENTER,
            True,
        )
        self.caja(s, x1, 4.4, x2 - x1, 0.62, "fucsia")
        self.texto(
            s,
            "errores.py · si una fase falla, responde con un Diagnostico",
            x1 + 0.1,
            4.43,
            x2 - x1 - 0.2,
            0.56,
            15,
            "tinta",
            "Consolas",
            True,
            PP_ALIGN.CENTER,
            True,
        )
        self.texto(
            s,
            [
                [
                    ("No generamos código máquina: ", {"bold": True, "color": "amarillo"}),
                    ("el intérprete ejecuta el AST directamente.", {}),
                ],
                [
                    ("api.py ", {"bold": True, "color": "verde", "font": "Consolas"}),
                    ("recibe el código por HTTP;  ", {}),
                    ("respuesta.py ", {"bold": True, "color": "verde", "font": "Consolas"}),
                    ("lo devuelve en JSON.", {}),
                ],
            ],
            MARGEN,
            5.45,
            12.2,
            1.25,
            20,
        )

    def archivos(self, d):
        s = self.nueva("UN ARCHIVO POR RESPONSABILIDAD", "verde", "ORGANIZACIÓN · backend/huarango/", d["nota"])
        lineas = self.metricas["lineas_por_archivo"]
        colores = {
            "lexer": "amarillo",
            "simbolos": "amarillo",
            "parser": "celeste",
            "arbol": "celeste",
            "interprete": "naranja",
            "errores": "fucsia",
        }
        y = 1.72
        for ruta, descripcion in ARCHIVOS:
            color = next((c for k, c in colores.items() if k in ruta), "verde")
            self.caja(s, MARGEN, y + 0.07, 0.08, 0.36, color)
            self.texto(s, ruta, MARGEN + 0.25, y, 4.4, 0.5, 18, color, "Consolas", True)
            self.texto(s, descripcion, 5.15, y, 6.3, 0.5, 18)
            self.texto(s, f"{lineas[ruta]} líneas", 11.45, y, 1.33, 0.5, 15, "humo", alinear=PP_ALIGN.RIGHT)
            y += 0.53
        total = self.metricas["lineas_backend"]
        self.texto(
            s,
            f"{total} líneas de Python en backend/huarango, incluidos configuracion.py, gramatica.py y esquemas.py.",
            MARGEN,
            y + 0.12,
            12.2,
            0.4,
            15,
            "humo",
        )

    def divisor(self, d):
        s = self.nueva("", d["fase"], d["titulo"], "Cambio de fase. " + d["texto"].replace("\n", " "))
        self.caja(s, 0, 0, 0.3, ALTO, d["fase"])
        self.texto(s, d["numero"], 1.0, 1.0, 3.0, 4.6, 250, d["fase"], "Impact")
        self.texto(s, d["titulo"], 4.3, 2.0, 8.6, 1.1, 58, "papel", "Impact")
        self.texto(s, d["archivo"], 4.3, 3.2, 8.6, 0.5, 24, d["fase"], "Consolas", True)
        self.texto(s, d["texto"], 4.3, 4.05, 8.6, 1.5, 24, "humo", espacio=10)

    def codigo(self, d):
        ids = d["capturas"]
        puntos = d.get("puntos", [])
        for ref, _ in puntos:
            self.comprobar_referencias(ids, ref, d["titulo"])
        s = self.nueva(
            d["titulo"],
            d["fase"],
            d["etiqueta"],
            d["nota"],
            self.fuentes(ids + [d["lateral"]] if d.get("lateral") else ids),
        )
        if d.get("lateral"):
            self.tamanos.append({"diapositiva": len(self.prs.slides), "capturas": [d["lateral"]], "pt_codigo": None})
        alto = ABAJO - ARRIBA - (0.5 if d.get("pie") else 0)
        disposicion = d.get("disposicion", "horizontal")
        if not puntos:
            _, alto_usado = self.colocar(s, ids, MARGEN, ARRIBA, ANCHO - 2 * MARGEN, alto, disposicion)
            if d.get("pie"):
                self.texto(s, d["pie"], MARGEN, ARRIBA + alto_usado + 0.15, 12.2, 0.35, 16, "humo")
            return
        usado, _ = self.colocar(s, ids, MARGEN, ARRIBA, 8.75, alto, disposicion)
        x = MARGEN + usado + 0.45
        parrafos = []
        for ref, texto in puntos:
            texto = texto.replace("PYTEST_RESUMEN", self.resumen_pytest())
            if ref:
                parrafos.append([(ref, {"font": "Consolas", "bold": True, "color": d["fase"], "size": 16})])
                parrafos.append([(texto, {})])
            else:
                parrafos.append([("▸ ", {"color": d["fase"]}), (texto, {})])
        self.caja(s, x - 0.22, ARRIBA + 0.05, 0.05, ABAJO - ARRIBA - 0.15, d["fase"])
        alto_texto = ABAJO - ARRIBA - 0.1
        if d.get("lateral"):  # Una captura de la interfaz al pie de la columna de explicación.
            dato = self.captura(d["lateral"])
            ancho = ANCHO - MARGEN - x
            alto_img = ancho * dato["alto_css"] / dato["ancho_css"]
            y_img = ABAJO - 0.1 - alto_img - 0.38
            s.shapes.add_picture(str(dato["archivo"]), Inches(x), Inches(y_img), Inches(ancho), Inches(alto_img))
            self.texto(s, dato["descripcion"], x, y_img + alto_img + 0.06, ancho, 0.3, 13, "humo")
            alto_texto = y_img - ARRIBA - 0.15
        self.texto(s, parrafos, x, ARRIBA, ANCHO - MARGEN - x, alto_texto, 19, espacio=6)

    def filas(self, d):
        """Varias filas de capturas a la misma altura, cada una con su rótulo a la izquierda."""
        ids = [i for _, fila in d["filas"] for i in fila]
        s = self.nueva(d["titulo"], d["fase"], d["etiqueta"], d["nota"], self.fuentes(ids))
        rotulo, hueco, sep = 2.3, 0.2, 0.3
        disponible = ANCHO - 2 * MARGEN - rotulo
        alto_libre = ABAJO - ARRIBA - (0.5 if d.get("pie") else 0) - sep * (len(d["filas"]) - 1)
        proporciones = [
            sum(self.captura(i)["ancho_css"] / self.captura(i)["alto_css"] for i in fila) for _, fila in d["filas"]
        ]
        alto = min(
            alto_libre / len(d["filas"]),
            min((disponible - hueco * (len(f) - 1)) / p for (_, f), p in zip(d["filas"], proporciones, strict=True)),
        )
        y = ARRIBA
        for (etiqueta, fila), _ in zip(d["filas"], proporciones, strict=True):
            self.caja(s, MARGEN, y, 0.07, alto, d["fase"])
            self.texto(
                s, etiqueta, MARGEN + 0.22, y, rotulo - 0.35, alto, 15, bold=True, centrar_vertical=True, espacio=0
            )
            x = MARGEN + rotulo
            for i in fila:
                dato = self.captura(i)
                ancho = alto * dato["ancho_css"] / dato["alto_css"]
                s.shapes.add_picture(
                    str(dato["archivo"]), Inches(x), Inches(y), width=Inches(ancho), height=Inches(alto)
                )
                x += ancho + hueco
            y += alto + sep
        self.tamanos.append({"diapositiva": len(self.prs.slides), "capturas": ids, "pt_codigo": None})
        if d.get("pie"):
            self.texto(s, d["pie"], MARGEN, y - sep + 0.15, 12.2, 0.35, 16, "humo")

    def mosaico(self, d):
        """Una captura grande a la izquierda y las demás apiladas a la derecha, todas con su rótulo."""
        principal, *resto = d["capturas"]
        s = self.nueva(d["titulo"], d["fase"], d["etiqueta"], d["nota"], self.fuentes(d["capturas"]))
        hueco, rotulo = 0.25, 0.42
        alto = ABAJO - ARRIBA - rotulo
        pequenas = [self.captura(i) for i in resto]
        alto_peq = (alto - (rotulo + hueco) * (len(resto) - 1)) / len(resto)
        ancho_peq = max(alto_peq * p["ancho_css"] / p["alto_css"] for p in pequenas)
        grande = self.captura(principal)
        ancho_gr = min(ANCHO - 2 * MARGEN - ancho_peq - hueco, alto * grande["ancho_css"] / grande["alto_css"])
        alto_gr = ancho_gr * grande["alto_css"] / grande["ancho_css"]
        s.shapes.add_picture(str(grande["archivo"]), Inches(MARGEN), Inches(ARRIBA), Inches(ancho_gr), Inches(alto_gr))
        self.texto(s, grande["descripcion"], MARGEN, ARRIBA + alto_gr + 0.08, ancho_gr, 0.32, 15, "humo")
        x, y = MARGEN + ancho_gr + hueco, ARRIBA
        for p in pequenas:
            ancho = alto_peq * p["ancho_css"] / p["alto_css"]
            s.shapes.add_picture(str(p["archivo"]), Inches(x), Inches(y), Inches(ancho), Inches(alto_peq))
            self.texto(s, p["descripcion"], x, y + alto_peq + 0.08, ancho_peq, 0.32, 15, "humo")
            y += alto_peq + rotulo + hueco
        self.tamanos.append({"diapositiva": len(self.prs.slides), "capturas": d["capturas"], "pt_codigo": None})

    def equivalencias(self, d):
        """Tabla Sesión 6 → arbol.py; cada firma se compara con las clases reales del commit."""
        firmas = set(self.metricas["firmas_ast"])
        nuestras = [h for _, h, _ in EQUIVALENCIAS] + PROPIAS
        faltan = [f for f in nuestras if f not in firmas]
        if faltan:
            raise ValueError(f"Estas firmas no coinciden con arbol.py: {faltan}")
        if set(nuestras) != firmas:
            raise ValueError(f"arbol.py tiene clases que la tabla no menciona: {sorted(firmas - set(nuestras))}")
        fuente = "Firmas tomadas de arbol.py en el commit presentado."
        s = self.nueva(d["titulo"], d["fase"], d["etiqueta"], d["nota"], fuente)
        izquierda, flecha, derecha = MARGEN, 5.95, 6.35
        self.texto(s, "SESIÓN 6 · clases del curso", izquierda, 1.62, 5.3, 0.3, 13, "gris", bold=True)
        self.texto(s, "HUARANGO · modelos/arbol.py", derecha, 1.62, 6.45, 0.3, 13, "gris", bold=True)
        y = 2.02
        for sesion, huarango, _ in EQUIVALENCIAS:
            self.caja(s, MARGEN, y - 0.04, ANCHO - 2 * MARGEN, 0.56, "panel")
            self.texto(s, sesion, izquierda + 0.15, y + 0.08, 5.25, 0.42, 14, "humo", "Consolas")
            self.texto(s, "→", flecha, y + 0.04, 0.4, 0.45, 18, d["fase"], bold=True)
            self.texto(s, huarango, derecha, y + 0.08, 6.45, 0.42, 14, d["fase"], "Consolas", True)
            y += 0.64
        self.texto(
            s,
            [
                [("Solo en Huarango:", {"bold": True, "color": "papel"})],
                [(" · ".join(PROPIAS), {"font": "Consolas", "color": "humo", "size": 15})],
            ],
            MARGEN,
            y + 0.12,
            12.2,
            1.0,
            17,
            espacio=4,
        )

    def pareja(self, d):
        """Dos capturas lado a lado, cada una con su escala y su rótulo (la letra mínima se exige al código)."""
        izquierda, derecha = d["capturas"]
        s = self.nueva(d["titulo"], d["fase"], d["etiqueta"], d["nota"], self.fuentes(d["capturas"]))
        hueco, rotulo = 0.4, 0.42
        disponible = ANCHO - 2 * MARGEN - hueco
        ancho_izq = disponible * d.get("proporcion", 0.5)
        alto = ABAJO - ARRIBA - rotulo
        x = MARGEN
        anchos = (ancho_izq, disponible - ancho_izq)
        for ident, ancho, texto in zip((izquierda, derecha), anchos, d["rotulos"], strict=True):
            _, usado_alto = self.colocar(s, [ident], x, ARRIBA, ancho, alto)
            self.texto(s, texto, x, ARRIBA + usado_alto + 0.08, ancho, 0.32, 14, "humo")
            x += ancho + hueco

    def metricas_(self, _):
        m = self.metricas
        pruebas = re.search(r"(\d+) passed", self.resumen_pytest()).group(1)
        conflictos = sum(m["conflictos"].values())
        s = self.nueva(
            "EN NÚMEROS",
            "verde",
            "MEDIDO EN EL BACKEND",
            "Datos calculados por scripts/capturas_codigo.py: la gramática sale de describir() de PLY, las clases "
            "del AST de arbol.py y las pruebas, de pytest en el mismo commit. Los escenarios de la interfaz salen de "
            "capturar_interfaz.mjs. No son cifras escritas a mano.",
            f"Backend en el commit {self.commit_backend[:7]}.",
        )
        datos = [
            (m["metodo"], "analizador sintáctico generado por PLY yacc", "celeste"),
            (str(m["estados"]), "estados en la tabla LALR", "celeste"),
            (
                str(conflictos),
                f"conflictos sin resolver; la precedencia resuelve {m['conflictos_resueltos_por_precedencia']}",
                "celeste",
            ),
            (
                str(m["producciones"]),
                f"producciones · {m['terminales']} terminales · {m['no_terminales']} no terminales",
                "celeste",
            ),
            (str(len(m["firmas_ast"])), "clases de nodo en arbol.py, como en la Sesión 6", "celeste"),
            (pruebas, "pruebas del backend aprobadas (pytest)", "verde"),
            (
                f"{self.interfaz['aprobados']}/{self.interfaz['escenarios']}",
                "escenarios de la interfaz verificados en el navegador",
                "verde",
            ),
            (str(m["lineas_backend"]), "líneas de Python en backend/huarango", "amarillo"),
        ]
        ancho, paso = 2.88, 3.07
        for i, (valor, texto, color) in enumerate(datos):
            x = MARGEN + (i % 4) * paso
            y = 1.85 + (i // 4) * 2.45
            self.caja(s, x, y, ancho, 2.2, "panel")
            self.caja(s, x, y, ancho, 0.07, color)
            self.texto(s, valor, x + 0.22, y + 0.22, ancho - 0.4, 1.05, 50, color, "Impact")
            self.texto(s, texto, x + 0.22, y + 1.32, ancho - 0.4, 0.8, 15, "humo")

    def cierre(self, _):
        s = self.nueva(
            "",
            "amarillo",
            "CIERRE",
            "Resumir el recorrido: el texto se convierte en tokens, los tokens en un AST y el AST se "
            "ejecuta. Cada error se detiene en su fase con una posición. Abrir la ronda de preguntas; las "
            "respuestas preparadas vienen a continuación y, al final, el repositorio y el agradecimiento.",
        )
        self.franjas(s)
        self.texto(
            s,
            [
                [
                    ("texto ", {"color": "humo"}),
                    ("→ ", {"color": "gris"}),
                    ("tokens ", {"color": "amarillo"}),
                    ("→ ", {"color": "gris"}),
                    ("AST ", {"color": "celeste"}),
                    ("→ ", {"color": "gris"}),
                    ("ejecución", {"color": "naranja"}),
                ]
            ],
            MARGEN,
            1.6,
            12.2,
            1.0,
            46,
            font="Impact",
        )
        self.texto(s, "¿PREGUNTAS?", MARGEN, 2.6, 12.2, 1.95, 110, "papel", "Impact")
        self.texto(
            s,
            "Las respuestas preparadas están en las diapositivas siguientes.",
            MARGEN,
            4.7,
            12.2,
            0.5,
            22,
            "humo",
        )
        self.texto(s, "\n".join(EQUIPO), MARGEN, 5.4, 12.2, 1.55, 13, "gris", espacio=0)

    def repositorio(self, pruebas):
        url = REPOSITORIO
        s = self.nueva(
            "EL CÓDIGO COMPLETO, EN GITHUB",
            "verde",
            "REPOSITORIO",
            "Todo lo que mostramos está en el repositorio: el compilador, la interfaz, los ejemplos del Word y "
            "el script que genera esta presentación con capturas reales. Para probarlo basta Docker: "
            f"docker compose up --build y abrir localhost:3000. Repositorio: {url}",
            f"Backend presentado en el commit {self.commit_backend[:7]}.",
        )
        self.caja(s, MARGEN, 1.8, ANCHO - 2 * MARGEN, 1.3, "panel")
        self.caja(s, MARGEN, 1.8, 0.09, 1.3, "verde")
        self.texto(s, "REPOSITORIO", MARGEN + 0.35, 1.93, 6.0, 0.3, 13, "gris", bold=True)
        visible = url.removeprefix("https://")
        self.texto(s, [[(visible, {"link": url})]], MARGEN + 0.35, 2.25, 11.6, 0.7, 38, "amarillo", "Consolas", True)
        columna, ancho = 3.4, 5.95
        self.caja(s, MARGEN, columna, ancho, 2.75, "panel")
        self.caja(s, MARGEN, columna, ancho, 0.07, "celeste")
        self.texto(
            s,
            [
                [("EJECUTARLO CON DOCKER", {"bold": True, "color": "celeste", "size": 14})],
                [("docker compose up --build", {"font": "Consolas", "bold": True})],
                [("→ http://localhost:3000", {"color": "humo", "size": 17})],
                [("python scripts/demo.py iniciar", {"font": "Consolas", "bold": True})],
                [("→ http://localhost:3210/editor", {"color": "humo", "size": 17})],
            ],
            MARGEN + 0.3,
            columna + 0.25,
            ancho - 0.5,
            2.4,
            19,
            espacio=8,
        )
        derecha = MARGEN + ancho + 0.3
        self.caja(s, derecha, columna, ancho, 2.75, "panel")
        self.caja(s, derecha, columna, ancho, 0.07, "naranja")
        contenido = [
            ("backend/", "el compilador: PLY y FastAPI"),
            ("frontend/", "el editor: Next.js y Monaco"),
            ("ejemplos/", "los programas .hua del Word"),
            ("docs/", "guía de entrega y defensa"),
            ("scripts/", "esta presentación y sus capturas"),
        ]
        carpeta = {"font": "Consolas", "bold": True, "color": "naranja"}
        self.texto(
            s,
            [[("QUÉ CONTIENE", {"bold": True, "color": "naranja", "size": 14})]]
            + [[(ruta.ljust(11), carpeta), (texto, {})] for ruta, texto in contenido],
            derecha + 0.3,
            columna + 0.25,
            ancho - 0.5,
            2.4,
            17,
            espacio=6,
        )
        pie = f"Backend presentado: commit {self.commit_backend[:7]} · {pruebas} pruebas aprobadas con pytest."
        self.texto(s, pie, MARGEN, 6.38, 12.2, 0.4, 15, "humo")

    def gracias(self):
        s = self.nueva(
            "",
            "fucsia",
            "GRACIAS",
            "Agradecer al docente y al público en nombre del equipo. Dejar esta diapositiva en pantalla al final.",
        )
        self.franjas(s)
        self.texto(s, "GRACIAS", MARGEN, 0.95, 12.2, 2.4, 130, "papel", "Impact")
        lema = "El lenguaje para aprender a programar en español"
        self.texto(s, lema, MARGEN, 3.5, 12.2, 0.6, 30, "amarillo", "Impact")
        mitad = (len(EQUIPO) + 1) // 2
        for i, grupo in enumerate((EQUIPO[:mitad], EQUIPO[mitad:])):
            nombres = [[("▸  ", {"color": "fucsia"}), (n, {})] for n in grupo]
            self.texto(s, nombres, MARGEN + i * 6.25, 4.4, 5.95, 1.3, 19, espacio=6)
        curso = "Compiladores · UNSLG · Sección B · Docente: Ing. Freddy Gustavo Ventura Fernández"
        self.texto(s, curso, MARGEN, 5.85, 12.2, 0.35, 15, "humo")
        enlace = [[(REPOSITORIO.removeprefix("https://"), {"link": REPOSITORIO})]]
        self.texto(s, enlace, MARGEN, 6.3, 12.2, 0.35, 15, "celeste", "Consolas")

    def pregunta(self, numero, pregunta, respuesta, ident, fase):
        self.comprobar_referencias([ident], respuesta, f"pregunta {numero}")
        etiqueta = (
            f"PREGUNTA {numero:02} · OFICIAL · SECCIÓN 12 DEL WORD"
            if numero <= OFICIALES
            else f"PREGUNTA {numero:02} · COMPLEMENTARIA"
        )
        s = self.nueva(
            pregunta,
            fase,
            etiqueta,
            pregunta + "\n\n" + respuesta,
            self.fuentes([ident]),
            30 if len(pregunta) <= 60 else 26,
        )
        self.texto(s, respuesta, MARGEN, ARRIBA + 0.1, 3.6, ABAJO - ARRIBA - 0.1, 19, espacio=0)
        self.caja(s, MARGEN + 3.78, ARRIBA + 0.12, 0.05, ABAJO - ARRIBA - 0.22, fase)
        self.colocar(s, [ident], MARGEN + 4.05, ARRIBA + 0.1, ANCHO - 2 * MARGEN - 4.05, ABAJO - ARRIBA - 0.1)


def generar(args):
    d = Deck(Path(args.capturas), Path(args.interfaz))
    tipos = {
        "portada": d.portada,
        "equipo": d.equipo,
        "lista": d.lista,
        "arquitectura": d.arquitectura,
        "archivos": d.archivos,
        "divisor": d.divisor,
        "codigo": d.codigo,
        "filas": d.filas,
        "mosaico": d.mosaico,
        "equivalencias": d.equivalencias,
        "pareja": d.pareja,
        "metricas": d.metricas_,
        "cierre": d.cierre,
    }
    for diapositiva in DIAPOSITIVAS:
        tipos[diapositiva["tipo"]](diapositiva)
    exposicion = len(d.prs.slides)
    if len(PREGUNTAS) <= OFICIALES:
        raise ValueError(f"Faltan preguntas: las {OFICIALES} oficiales del Word y al menos una complementaria")
    for numero, (pregunta, respuesta, ident, fase) in enumerate(PREGUNTAS, start=1):
        d.pregunta(numero, pregunta, respuesta, ident, fase)
    # Después de las preguntas: el repositorio y, como última diapositiva, el agradecimiento.
    pruebas = re.search(r"(\d+) passed", d.resumen_pytest()).group(1)
    d.repositorio(pruebas)
    d.gracias()

    salida = Path(args.salida)
    salida.parent.mkdir(parents=True, exist_ok=True)
    propiedades = d.prs.core_properties
    propiedades.title = "Huarango — el compilador por dentro"
    propiedades.subject = "Análisis léxico, sintáctico e intérprete con Python y PLY, explicados con su código real"
    propiedades.author = "Equipo Huarango"
    propiedades.keywords = "Python, PLY, Lex, Yacc, LALR, AST, intérprete"
    d.prs.save(salida)

    lectura = Presentation(salida)
    textos = [" ".join(f.text for f in s.shapes if f.has_text_frame) for s in lectura.slides]
    complementarias = len(PREGUNTAS) - OFICIALES
    rotuladas = sum("PREGUNTA " in t for t in textos)
    if rotuladas != len(PREGUNTAS) or sum("COMPLEMENTARIA" in t for t in textos) != complementarias:
        raise ValueError("Las preguntas no quedaron rotuladas en el PPTX")
    if not all(s.notes_slide.notes_text_frame.text for s in lectura.slides):
        raise ValueError("Todas las diapositivas necesitan notas para exponer")
    if "GRACIAS" not in textos[-1] or REPOSITORIO.removeprefix("https://") not in textos[-2]:
        raise ValueError("Las dos últimas diapositivas deben ser el repositorio y el agradecimiento")
    usadas = {i for t in d.tamanos for i in t["capturas"]}
    manifiesto = {
        "pptx": str(salida),
        "diapositivas": len(lectura.slides),
        "exposicion": exposicion,
        "preguntas": len(PREGUNTAS),
        "oficiales": OFICIALES,
        "complementarias": complementarias,
        "finales": ["repositorio", "gracias"],
        "imagenes_embebidas": sum(f.shape_type == 13 for s in lectura.slides for f in s.shapes),
        "capturas_usadas": sorted(usadas),
        "capturas_sin_usar": sorted(set(d.capturas) - usadas),
        "commit_backend": d.commit_backend,
        "pt_codigo_minimo": min(t["pt_codigo"] for t in d.tamanos if t["pt_codigo"]),
        "capturas_interfaz": sum(d.capturas[i]["tipo"] == "interfaz" for i in usadas),
        "tamanos_codigo": d.tamanos,
        "indice": d.indice,
    }
    salida.with_suffix(".json").write_text(json.dumps(manifiesto, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        json.dumps(
            {k: v for k, v in manifiesto.items() if k not in ("indice", "tamanos_codigo")}, ensure_ascii=False, indent=2
        )
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--capturas", required=True, help="Carpeta generada por capturas_codigo.py")
    parser.add_argument("--interfaz", required=True, help="Carpeta generada por recortes_interfaz.py")
    parser.add_argument("--salida", required=True, help="Ruta del PPTX")
    generar(parser.parse_args())
