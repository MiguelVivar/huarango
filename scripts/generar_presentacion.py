"""Genera el PPTX editable de la entrega a partir de evidencias reales verificadas."""

import argparse
import json
from pathlib import Path

from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.util import Inches, Pt

RAIZ = Path(__file__).resolve().parents[1]
COLORES = {
    "tinta": "120E17",
    "panel": "1C1622",
    "papel": "FBFAF6",
    "humo": "B9AFC4",
    "amarillo": "FFE300",
    "celeste": "20C4FF",
    "naranja": "FF7A00",
    "verde": "2BF27A",
    "fucsia": "FF2D8F",
}
EQUIPO = [
    "Miguel Alonso Vivar Farfán",
    "Mario Jesús Muñoz Hernández",
    "Angielina Nelith Soto Capcha",
    "Cristian Gutierrez Navarro",
    "Juan Diego Pacahas Apumayta",
]
PREGUNTAS = [
    (
        "¿Qué función cumple el analizador léxico?",
        (
            "Convierte el texto fuente en tokens: palabras reservadas, "
            "identificadores, números, cadenas, operadores y delimitadores. Cada token "
            "conserva su posición; los lexemas inválidos producen diagnósticos."
        ),
        "nota1 = 15;\nIDENTIFICADOR · ASIGNACION · ENTERO · PUNTO_COMA",
        "lexer.py",
        "amarillo",
    ),
    (
        "¿Cuál es la diferencia entre lexema y token en su proyecto?",
        (
            "El lexema es la escritura concreta del fuente; el token es la categoría "
            "reconocida. promedio es un lexema de tipo IDENTIFICADOR; >= corresponde a "
            "MAYOR_IGUAL. El valor puede convertirse a número o decodificarse."
        ),
        (
            "Lexema: promedio       Token: IDENTIFICADOR\nLexema: >=             Token: "
            "MAYOR_IGUAL\nLexema: 08             Valor entero: 8"
        ),
        "lexer.py y respuesta.py",
        "amarillo",
    ),
    (
        "¿Cómo reconoce Lex las palabras reservadas?",
        (
            "La regla general t_IDENTIFICADOR reconoce el nombre y consulta el "
            "diccionario reserved. Si coincide, cambia el tipo del token. El lexema "
            "imprimir se escribe en minúsculas y produce IMPRIMIR."
        ),
        "if t.value in reserved:\n    t.type = reserved[t.value]\n    return t",
        "lexer.py / t_IDENTIFICADOR",
        "amarillo",
    ),
    (
        "¿Qué función cumplen las reglas de Yacc?",
        (
            "Definen qué combinaciones de tokens forman programas válidos. El parser "
            "LALR reduce las secuencias conforme a esas producciones y sus acciones "
            "construyen el AST. La precedencia resuelve la agrupación aritmética."
        ),
        "programa : INICIO sentencias FIN\nsentencia : asignacion | imprimir | registrar | si | mientras",
        "parser.py / p_programa y p_sentencia",
        "celeste",
    ),
    (
        "¿Cómo se representa una asignación en la gramática?",
        (
            "Una asignación tiene nombre, signo =, expresión y punto y coma. La acción "
            "construye un nodo Asignacion. Después, el intérprete evalúa la expresión "
            "y actualiza el entorno por nombre."
        ),
        "asignacion : IDENTIFICADOR ASIGNACION expresion PUNTO_COMA\nnota1 = 15;",
        "parser.py / p_asignacion; interprete.py",
        "celeste",
    ),
    (
        "¿Cómo se evalúa la condición promedio >= 11?",
        (
            "Yacc construye un nodo Comparacion. El intérprete obtiene promedio del "
            "entorno, evalúa el literal 11 y aplica >=. Ese resultado booleano decide "
            "qué bloque recorrer; no se ejecutan las dos ramas."
        ),
        "promedio = 15.5  →  15.5 >= 11  →  verdadero\npromedio = 8.5   →   8.5 >= 11  →  falso",
        "parser.py / p_condicion; interprete.py / comparar",
        "naranja",
    ),
    (
        "¿Dónde se almacenan los valores de nota1, nota2, parcial y final?",
        (
            "En Interprete.resultado.variables, un diccionario actualizado por las "
            "asignaciones. Variables muestra los valores y tipos finales. Símbolos es "
            "otra tabla: nombres, posiciones y ocurrencias léxicas, no el entorno de "
            "ejecución."
        ),
        "self.resultado.variables[nodo.nombre] = self.evaluar(nodo.expresion)",
        "interprete.py / ejecutar_asignacion; simbolos.py",
        "naranja",
    ),
    (
        "¿Cómo evita el programa que el MIENTRAS se ejecute indefinidamente?",
        (
            "En la consigna, continuar = 0 vuelve falsa la condición del ciclo. Si "
            "otro programa no termina, el intérprete limita pasos y tiempo; cuenta "
            "también las vueltas de un cuerpo vacío. El fallo es controlado y el "
            "servicio sigue disponible."
        ),
        "continuar = 0;\nLímites por defecto: 100 000 pasos y 2 segundos",
        "interprete.py / contar_paso y ejecutar_mientras",
        "fucsia",
    ),
    (
        "¿Qué ocurre si se escribe un símbolo no reconocido?",
        (
            "El lexer registra un diagnóstico léxico con carácter y posición y avanza "
            "para continuar el análisis. Si hay errores léxicos, el controlador "
            "detiene el proceso antes de ejecutar el programa."
        ),
        "nota = @;\nCarácter ilegal: @\nNo se ejecuta el programa.",
        "lexer.py / t_error; compilacion.py",
        "amarillo",
    ),
    (
        "¿Qué ocurre si se omite un punto y coma o una llave?",
        (
            "Se informa un error sintáctico con una pista para corregirlo. El parser "
            "puede insertar un token virtual o recuperarse para informar más errores, "
            "pero cualquier error impide ejecutar el AST reparado."
        ),
        "continuar = 1\nFalta ; al final de la instrucción.\nSin } → falta cerrar el bloque.",
        "parser.py / p_error y analizar; compilacion.py",
        "celeste",
    ),
    (
        "¿Por qué construir un AST en vez de ejecutar en las acciones de Yacc?",
        (
            "El parser reconoce toda la estructura antes de ejecutarla. El AST "
            "conserva condiciones y cuerpos: el intérprete puede reevaluar un MIENTRAS "
            "y recorrer solo la rama elegida de SI/SINO. También impide efectos cuando "
            "la sintaxis es inválida."
        ),
        "Tokens → AST válido → intérprete\nError sintáctico → no ejecución",
        "parser.py, arbol.py e interprete.py",
        "celeste",
    ),
    (
        "¿Monaco compila el lenguaje o lo hace PLY?",
        (
            "Monaco es el editor: colorea, permite escribir y muestra marcas de error. "
            "La validez y la ejecución las decide el backend Python con PLY. Un texto "
            "coloreado puede ser inválido; solo ejecutar obtiene el diagnóstico real."
        ),
        "Monaco → POST /api/ejecutar → FastAPI → PLY → intérprete",
        "editor-codigo.tsx; controladores/compilacion.py",
        "verde",
    ),
]


def rgb(nombre):
    return RGBColor.from_string(COLORES.get(nombre, nombre))


class Deck:
    def __init__(self, evidencias):
        self.prs = Presentation()
        self.prs.slide_width = Inches(13.333333)
        self.prs.slide_height = Inches(7.5)
        self.evidencias = evidencias
        self.indice = []

    def caja(self, slide, x, y, w, h, fondo):
        shape = slide.shapes.add_shape(
            MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h)
        )
        shape.fill.solid()
        shape.fill.fore_color.rgb = rgb(fondo)
        shape.line.fill.background()
        return shape

    def texto(
        self, slide, texto, x, y, w, h, size=22, color="papel", font="Aptos", bold=False
    ):
        box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
        tf = box.text_frame
        tf.clear()
        tf.word_wrap = True
        tf.margin_left = tf.margin_right = Inches(0)
        tf.margin_top = tf.margin_bottom = Inches(0.025)
        for i, linea in enumerate(texto.split("\n")):
            p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
            p.text = linea
            p.font.name = font
            p.font.size = Pt(size)
            p.font.bold = bold
            p.font.color.rgb = rgb(color)
            p.space_after = Pt(8 if font != "Consolas" else 2)
        return box

    def nueva(self, title, fase="fucsia", nota="", etiqueta="EXPOSICIÓN"):
        slide = self.prs.slides.add_slide(self.prs.slide_layouts[6])
        slide.background.fill.solid()
        slide.background.fill.fore_color.rgb = rgb("tinta")
        self.caja(slide, 0, 0, 13.333333, 0.09, fase)
        self.texto(slide, etiqueta, 0.55, 0.22, 11.9, 0.27, 11, fase, bold=True)
        self.texto(slide, title, 0.55, 0.68, 12.1, 0.78, 36, "papel", "Impact")
        n = len(self.prs.slides)
        self.texto(
            slide,
            "HUARANGO  /  COMPILADORES · PRIMER PARCIAL",
            0.55,
            7.1,
            11.4,
            0.2,
            10,
            "humo",
        )
        self.texto(slide, f"{n:02}", 12.2, 7.1, 0.6, 0.2, 10, fase)
        slide.notes_slide.notes_text_frame.text = nota + (
            "\n\nFuente: ProyectoIntegrador.docx; código del proyecto y evidencias de "
            "ejecución de la entrega. No son datos simulados."
        )
        self.indice.append({"slide": n, "title": title, "section": etiqueta})
        return slide

    def codigo(self, slide, code, x=0.7, y=1.8, w=11.8, h=4.6, size=20):
        self.caja(slide, x - 0.15, y - 0.15, w + 0.3, h + 0.3, "panel")
        return self.texto(slide, code, x, y, w, h, size, "papel", "Consolas")

    def imagen(
        self,
        slide,
        archivo,
        x=0.55,
        y=1.7,
        w=12.2,
        h=4.85,
        caption="Captura real del artefacto Docker",
    ):
        p = self.evidencias / "capturas" / archivo
        if not p.is_file():
            raise FileNotFoundError(f"Falta una captura real requerida: {p}")
        with Image.open(p) as img:
            ratio = img.width / img.height
        ancho = min(w, h * ratio)
        alto = ancho / ratio
        slide.shapes.add_picture(
            str(p),
            Inches(x + (w - ancho) / 2),
            Inches(y + (h - alto) / 2),
            width=Inches(ancho),
            height=Inches(alto),
        )
        self.texto(slide, caption, x, 6.68, w, 0.25, 11, "humo")

    def bullets(
        self, slide, lines, fase="papel", x=0.7, y=1.85, w=11.8, h=4.8, size=25
    ):
        self.texto(
            slide, "\n".join("• " + line for line in lines), x, y, w, h, size, fase
        )


def generar(args):
    evidence = Path(args.evidencias)
    v = json.loads((evidence / "verificacion.json").read_text(encoding="utf-8"))
    if not v["completo"]:
        raise ValueError(
            "La verificación de entrega no está completa; no se genera un PPTX con éxito ficticio"
        )
    d = Deck(evidence)
    s = d.nueva(
        "HUARANGO",
        nota=(
            "Presentar el miniintérprete de notas. Huarango interpreta un "
            "pseudolenguaje en español con Python y PLY; no genera código máquina."
        ),
    )
    d.texto(
        s,
        "Un programa en español.\nUn intérprete que lo ejecuta.",
        0.7,
        2.0,
        11.8,
        1.85,
        46,
        "amarillo",
        "Impact",
    )
    d.texto(s, "Sistema de notas · Python · PLY Lex & Yacc", 0.7, 4.5, 11.8, 0.6, 26)
    d.texto(
        s, "Proyecto Integrador / 1.er parcial / 2026", 0.7, 5.7, 11.8, 0.4, 20, "humo"
    )
    s = d.nueva(
        "EL EQUIPO",
        nota=(
            "Créditos según la fuente de la bóveda. No se atribuyen roles o aportes "
            "individuales que no estén confirmados."
        ),
    )
    d.bullets(s, EQUIPO, size=25)
    d.texto(
        s,
        "Compiladores · UNSLG · Sección B\nDocente: Ing. Freddy Gustavo Ventura Fernández",
        0.7,
        5.9,
        11.8,
        0.85,
        18,
        "humo",
    )
    s = d.nueva(
        "EL DESAFÍO",
        "naranja",
        nota=(
            "La fuente nueva es ProyectoIntegrador.docx. Explicar que la respuesta "
            "debe provenir de las estructuras del lenguaje fuente, no de notas fijadas "
            "en Python."
        ),
    )
    d.bullets(
        s,
        [
            "Reconocer el programa con PLY Lex y PLY Yacc.",
            "Calcular un promedio con variables y precedencia.",
            "Elegir APROBADO o DESAPROBADO con SI/SINO.",
            "Reevaluar MIENTRAS y terminar el ciclo.",
            "Mostrar tokens, valores y errores comprensibles.",
        ],
    )
    s = d.nueva(
        "ESCRIBIR, EJECUTAR, ENTENDER",
        "verde",
        nota=(
            "Captura de la interfaz real. El editor integra fuente, terminal, "
            "variables, tokens, trazas y vistas del compilador."
        ),
    )
    d.imagen(s, "editor.png")
    s = d.nueva(
        "DE LA ENTRADA AL RESULTADO",
        "celeste",
        nota=(
            "El frontend envía el fuente al proxy Next.js; FastAPI orquesta las "
            "etapas. El modelo no conoce HTTP. No se utiliza eval para ejecutar Python "
            "arbitrario."
        ),
    )
    for i, (nombre, detalle, color) in enumerate(
        [
            ("EDITOR", "Monaco + Next.js", "verde"),
            ("API", "FastAPI", "fucsia"),
            ("LÉXICO", "PLY Lex", "amarillo"),
            ("SINTAXIS", "PLY Yacc + AST", "celeste"),
            ("EJECUCIÓN", "Intérprete propio", "naranja"),
        ]
    ):
        x = 0.55 + i * 2.55
        d.caja(s, x, 2.4, 2.25, 1.4, color)
        d.texto(s, nombre, x + 0.1, 2.56, 2.05, 0.4, 22, "tinta", "Impact")
        d.texto(s, detalle, x + 0.1, 3.08, 2.05, 0.5, 16, "tinta")
        if i < 4:
            d.texto(s, "→", x + 2.28, 2.88, 0.24, 0.4, 22, "humo")
    d.texto(
        s,
        "Tokens → AST válido → entorno de variables → salida\nSi una etapa falla, no se ejecuta un programa inválido.",
        0.7,
        4.65,
        11.8,
        1.1,
        26,
    )
    s = d.nueva(
        "LÉXICO: DEL LEXEMA AL TOKEN",
        "amarillo",
        nota=(
            "Mostrar la tokenización obtenida por el backend. El valor puede estar "
            "tipado: un entero no es solo texto. La posición permite localizar errores."
        ),
    )
    d.imagen(s, "tokens-detalle.png", w=8.0, h=4.85)
    d.texto(
        s,
        "nota1 → IDENTIFICADOR\n15 → ENTERO\n>= → MAYOR_IGUAL\nimprimir → IMPRIMIR",
        9.0,
        2.3,
        3.7,
        3.5,
        22,
        "amarillo",
        "Consolas",
    )
    s = d.nueva(
        "SINTAXIS: REGLAS QUE FORMAN UN PROGRAMA",
        "celeste",
        nota=(
            "Resumen didáctico de las producciones implementadas. Los nombres largos "
            "de tokens se muestran abreviados en esta lámina; las producciones PLY "
            "exactas están en parser.py y los anexos."
        ),
    )
    d.codigo(
        s,
        (
            "programa   → INICIO sentencias FIN\nasignación → nombre = expresión "
            ";\nbloque     → { sentencias }\nsi         → SI (condición) bloque [SINO "
            "bloque]\nmientras   → MIENTRAS (condición) bloque\nimprimir   → imprimir "
            "(expresión) ;"
        ),
        size=23,
    )
    s = d.nueva(
        "UNA TRAZA QUE LLEGA A ACEPTAR",
        "celeste",
        nota=(
            "La traza real observa desplazamientos y reducciones de PLY. No es una "
            "tabla inventada. La última acción registrada es aceptar."
        ),
    )
    d.imagen(s, "traza-detalle.png", w=8.0, y=1.65, h=3.85, caption="")
    d.texto(
        s,
        "Desplazar tokens.\nReducir por reglas.\nAceptar el programa.",
        9.0,
        2.0,
        3.65,
        2.8,
        25,
        "celeste",
    )
    d.imagen(
        s,
        "traza-aceptar-detalle.png",
        x=0.55,
        y=5.6,
        w=12.2,
        h=0.95,
        caption="Detalle real: aceptación",
    )
    s = d.nueva(
        "EL AST CONSERVA LO QUE SE EJECUTA",
        "celeste",
        nota=(
            "El AST es distinto del árbol de derivación. Contiene asignaciones, "
            "expresiones y control; el intérprete recorre esos nodos. El diagrama "
            "proviene del AST real."
        ),
    )
    d.imagen(s, "ast-detalle.png")
    s = d.nueva(
        "VARIABLES: NOMBRES, TIPOS Y VALORES",
        "naranja",
        nota=(
            "En la consigna, continuar termina en 0 y promedio en 15.5. Símbolos "
            "describe ocurrencias léxicas; Variables muestra el entorno resultante. No "
            "confundirlos."
        ),
    )
    d.imagen(s, "variables-detalle.png", h=4.55)
    d.texto(
        s,
        "Variables guarda valores. Símbolos registra ocurrencias.",
        0.7,
        6.3,
        11.8,
        0.45,
        20,
        "naranja",
    )
    s = d.nueva(
        "PRECEDENCIA: EL ORDEN IMPORTA",
        "celeste",
        nota=(
            "Resultados de ejemplos/05-precedencia.hua ejecutado contra Docker. "
            "Explicar prioridad multiplicativa y agrupación con paréntesis."
        ),
    )
    d.codigo(
        s,
        "2 + 3 * 4      → 14\n(2 + 3) * 4    → 20\n7 / 2          → 3.5",
        y=2.05,
        h=2.7,
        size=32,
    )
    d.texto(
        s,
        "Primero * y /; después + y -.\nLos paréntesis cambian la agrupación.",
        0.7,
        5.4,
        11.8,
        1.2,
        27,
    )
    s = d.nueva(
        "SI / SINO: SOLO UNA RAMA",
        "naranja",
        nota=(
            "La condición se evalúa desde el AST. La rama no elegida no se interpreta. "
            "Las pruebas introducen división entre cero en una rama no elegida para "
            "demostrarlo."
        ),
    )
    d.codigo(
        s,
        'SI (promedio >= 11) {\n    imprimir("APROBADO");\n}\nSINO {\n    imprimir("DESAPROBADO");\n}',
        size=27,
    )
    s = d.nueva(
        "MIENTRAS: LA CONDICIÓN SE REEVALÚA",
        "verde",
        nota=(
            "Este ejemplo realiza tres vueltas, a diferencia de la consigna que solo "
            "realiza una. Sale con contador = 4. La actualización del contador vuelve "
            "falsa la condición."
        ),
    )
    d.imagen(s, "contador.png")
    s = d.nueva(
        "CASO 1: APROBADO",
        "verde",
        nota=(
            "Programa de la consigna: nota1=15, nota2=14, parcial=16 y final=17. "
            "Promedio 15.5; salida APROBADO; continuar 0. Evidencia real."
        ),
    )
    d.imagen(s, "aprobado.png", w=9.2, h=4.85)
    d.texto(s, "15.5", 10.1, 2.1, 2.65, 1.2, 64, "verde", "Impact")
    d.texto(s, "15 · 14 · 16 · 17\n\n>= 11\nAPROBADO", 10.1, 3.5, 2.65, 2.7, 24)
    s = d.nueva(
        "CASO 2: DESAPROBADO",
        "naranja",
        nota=(
            "Caso formal de la sección 8 del DOCX: 8,10,9,7. Se cambian las notas en "
            "el lenguaje fuente; no existe un resultado programado directamente en "
            "Python."
        ),
    )
    d.imagen(s, "desaprobado.png", w=9.2, h=4.85)
    d.texto(s, "8.5", 10.1, 2.1, 2.65, 1.2, 64, "naranja", "Impact")
    d.texto(s, "8 · 10 · 9 · 7\n\n< 11\nDESAPROBADO", 10.1, 3.5, 2.65, 2.7, 22)
    s = d.nueva(
        "OTRO EJEMPLO DEL WORD: 9.5",
        "naranja",
        nota=(
            "La sección 3 y la sección 8 contienen dos desaprobados diferentes. Ambos "
            "son válidos. 08 y 09 se conservan en el fuente y el lexer convierte sus "
            "valores a enteros."
        ),
    )
    d.codigo(
        s,
        "nota1 = 11;\nnota2 = 10;\nparcial = 08;\nfinal = 09;\npromedio = (nota1 + nota2 + parcial + final) / 4;",
        h=3.5,
        size=24,
    )
    d.texto(
        s,
        "9.5 → DESAPROBADO\nNo sustituye al caso 8.5 de la sección 8.",
        0.7,
        5.65,
        11.8,
        1.1,
        26,
        "naranja",
    )
    s = d.nueva(
        "ERROR LÉXICO: UN SÍMBOLO INVÁLIDO",
        "amarillo",
        nota=(
            "Ejemplo de entrega 06-error-lexico.hua. El lexer informa @ con posición. "
            "El backend no ejecuta el programa inválido."
        ),
    )
    d.codigo(s, "INICIO\nnota = @;\nFIN", x=0.7, y=1.9, w=4.8, h=2.4, size=30)
    d.imagen(s, "error-lexico-detalle.png", x=6.0, y=1.8, w=6.7, h=4.5)
    s = d.nueva(
        "ERROR SINTÁCTICO: FALTA UN ;",
        "celeste",
        nota=(
            "Ejemplo 07-error-sintactico.hua. Falta el punto y coma tras continuar=1. "
            "Recuperar el parseo permite informar más problemas, pero no ejecutar el "
            "AST reparado."
        ),
    )
    d.imagen(s, "error-sintactico-detalle.png")
    s = d.nueva(
        "UN BUCLE INFINITO NO BLOQUEA LA DEMO",
        "fucsia",
        nota=(
            "Ejemplo 08-bucle-infinito.hua: MIENTRAS con condición siempre verdadera y "
            "cuerpo vacío. Se detiene de forma controlada; luego la comprobación "
            "imprime sigo vivo."
        ),
    )
    d.imagen(s, "bucle-limite-detalle.png", w=8.3, h=4.85)
    d.texto(
        s,
        "100 000 pasos\n2 segundos\n\nError de límite\nServicio disponible",
        9.15,
        2.1,
        3.55,
        4.2,
        24,
        "fucsia",
    )
    s = d.nueva(
        "VERIFICADO, NO SIMULADO",
        "verde",
        nota=(
            "Estos números proceden de verificacion.json de la entrega. No equivalen a "
            "una nota docente ni certificación de seguridad. La sustentación humana "
            "debe ensayarse."
        ),
    )
    d.bullets(
        s,
        [
            f"{v['backend']['tests']} pruebas del backend aprobadas.",
            f"{v['frontend']['tests']} pruebas del frontend aprobadas.",
            f"{v['helper']['tests']} pruebas del helper de demo aprobadas.",
            f"{v['demo']['total']} comprobaciones HTTP de la demo correctas.",
            f"{v['browser']['scenarios']} escenarios de navegador verificados.",
            f"{len(v['mutaciones'])} mutaciones de guards detectadas por los tests.",
            "Docker real: arranque y reinicio sin reconstruir ni descargar.",
        ],
        size=22,
    )
    s = d.nueva(
        "DEMO REPRODUCIBLE EN LA LAPTOP",
        "verde",
        nota=(
            "Primera preparación requiere Docker Desktop y acceso para construir "
            "imágenes. El reinicio sin-build usa las imágenes ya preparadas. No "
            "prometer que la primera instalación funciona sin internet. No afecta "
            "otros proyectos Docker."
        ),
    )
    d.codigo(
        s,
        (
            "python scripts/demo.py iniciar\npython scripts/demo.py verificar\npython "
            "scripts/demo.py detener\n\nReinicio con imágenes preparadas:\npython "
            "scripts/demo.py iniciar --sin-build"
        ),
        size=24,
    )
    d.texto(
        s,
        "Abrir http://localhost:3210/editor\nSi falla la demo: usar el PPTX/PDF y declarar que son evidencias previas.",
        0.7,
        6.2,
        11.8,
        0.8,
        17,
        "humo",
    )
    s = d.nueva(
        "LO QUE SE ENTREGA",
        "fucsia",
        nota=(
            "El ZIP contiene fuente completo, consigna, ejemplos, evidencias y "
            "presentación. Excluye credenciales, node_modules, entornos virtuales y "
            "builds. El manifiesto permite verificar archivos."
        ),
    )
    d.bullets(
        s,
        [
            "Código Python completo del miniintérprete y frontend.",
            "Ejemplos .hua: aprobado, desaprobados, contador y errores.",
            "Guía de arranque y doce respuestas para la defensa.",
            "Capturas reales, resultados JSON y verificación.",
            "PPTX editable, PDF y manifiesto SHA-256.",
        ],
        size=25,
    )
    for i, (pregunta, respuesta, code, fuente, fase) in enumerate(PREGUNTAS, start=1):
        tipo = (
            "OFICIAL · SECCIÓN 12 DEL WORD"
            if i <= 10
            else "COMPLEMENTARIA · NO FIGURA EN EL WORD"
        )
        s = d.nueva(
            f"PREGUNTA {i:02}",
            fase,
            nota=pregunta + "\n\n" + respuesta + "\n\nReferencia de código: " + fuente,
            etiqueta=tipo,
        )
        d.texto(s, pregunta, 0.7, 1.65, 11.8, 1.0, 25, "papel", bold=True)
        d.texto(s, respuesta, 0.7, 2.9, 11.8, 1.95, 24)
        d.codigo(s, code, x=0.7, y=5.0, w=11.8, h=1.5, size=18)
        d.texto(s, "Referencia: " + fuente, 0.7, 6.75, 11.8, 0.3, 11, "humo")
    out = Path(args.salida)
    out.parent.mkdir(parents=True, exist_ok=True)
    d.prs.core_properties.title = "Huarango — Proyecto Integrador de Compiladores"
    d.prs.core_properties.subject = (
        "Miniintérprete de notas con Python y PLY; evidencias reales y sustentación"
    )
    d.prs.core_properties.author = "Equipo Huarango"
    d.prs.core_properties.keywords = (
        "Python, PLY, Lex, Yacc, notas, INICIO, SI, SINO, MIENTRAS"
    )
    d.prs.save(out)
    readback = Presentation(out)
    assert len(readback.slides) == len(d.indice)
    assert len(PREGUNTAS) == 12
    assert (
        sum(
            "PREGUNTA" in " ".join(sh.text for sh in sl.shapes if sh.has_text_frame)
            for sl in readback.slides
        )
        == 12
    )
    assert all(sl.notes_slide.notes_text_frame.text for sl in readback.slides)
    pictures = sum(sh.shape_type == 13 for sl in readback.slides for sh in sl.shapes)
    manifest = {
        "pptx": str(out),
        "slides": len(readback.slides),
        "questions": 12,
        "official_questions": 10,
        "complementary_questions": 2,
        "embedded_pictures": pictures,
        "outline": d.indice,
    }
    out.with_suffix(".json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(json.dumps(manifest, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--evidencias", required=True)
    parser.add_argument("--salida", required=True)
    generar(parser.parse_args())
