"""Identidad visual del informe y la presentación de Huarango (2.º parcial).

Toma la paleta «cartel chicha» del IDE (frontend/src/app/globals.css) y la adapta a papel:
tinta oscura para texto y bloques de código, fucsia como acento, amarillo solo sobre fondo oscuro.
Los nombres AMBAR/WIN/LNX se conservan porque docx_util.py (plantilla de la Semana 8) los usa.
"""
TINTA = "1C1622"        # texto principal (tinta-2 del IDE)
GRAFITO = "2E2638"      # tinta-3
PAPEL = "FBFAF6"
LINEA = "D9D3CF"
GRIS = "5E5668"         # humo del IDE, legible en papel
FUCSIA = "D81B78"       # fucsia del IDE oscurecido para texto sobre blanco
FUCSIA_OSC = "A3175C"
FUCSIA_SUAVE = "FBE3EF"
AMARILLO = "FFE300"     # solo sobre fondo oscuro
CELESTE = "0E8FC2"
CELESTE_SUAVE = "DDF1FA"
VERDE = "1F8A4C"
VERDE_SUAVE = "DFF3E7"
ROJO = "C2412D"
ROJO_SUAVE = "F8DEDA"
NARANJA = "D96400"

# alias que espera docx_util.py
AMBAR = FUCSIA
AMBAR_SUAVE = FUCSIA_SUAVE
WIN = CELESTE
LNX = VERDE

F_TITULO = "Bahnschrift"
F_CUERPO = "Segoe UI"
F_MONO = "Cascadia Mono"

CURSO = "COMPILADORES (1P35075)"
TITULO = "Huarango: análisis semántico, cuádruplas, optimización y Python Bytecode"
SUBTITULO = "Proyecto Integrador · 2.º parcial · Semanas 8 a 13"
DOCENTE = "Mag. Freddy Gustavo Ventura Fernández"
INTEGRANTES = [
    "Gutierrez Navarro, Cristian",
    "Muñoz Hernández, Mario Jesús",
    "Pachas Apumayta, Juan Diego",
    "Soto Capcha, Angielina Nelith",
    "Vivar Farfán, Miguel Alonso",
]
CICLO_SECCION = "VII ciclo · sección B"
LUGAR_FECHA = "Ica – Perú, noviembre de 2026"
REPOSITORIO = "github.com/MiguelVivar/huarango"


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
