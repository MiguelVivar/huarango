# ruff: noqa: E501  (textos de las diapositivas)
"""Presentación de avance de Huarango (no forma parte de los entregables).

Construye un PPTX con capturas reales del IDE (avance/capturar.mjs) y cifras que se
calculan al generar: ejecuta los ejemplos con el compilador del repositorio, corre
pytest y los tests del frontend y lee las versiones de git.

    node avance/capturar.mjs http://127.0.0.1:3200 <AVANCE>/capturas
    uv run --no-project --with python-pptx --with pillow python avance/generar.py

La salida va a HUARANGO_AVANCE (por defecto ../Avance-Huarango, al lado del repo).
"""
import datetime
import json
import os
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.xmlchemy import OxmlElement
from pptx.util import Inches, Pt

AQUI = Path(__file__).resolve().parent
REPO = AQUI.parent
sys.path.insert(0, str(REPO / 'entrega/segundo-parcial/generador'))
sys.path.insert(0, str(REPO / 'backend'))
import identidad as I  # noqa: E402

from huarango.controladores.compilacion import ejecutar_codigo  # noqa: E402

RECURSOS = REPO / 'entrega/segundo-parcial/recursos'
SALIDA = Path(os.environ.get('HUARANGO_AVANCE', REPO.parent / 'Avance-Huarango')).resolve()
CAP = SALIDA / 'capturas'
RECORTES = SALIDA / 'recortes'
OUT = SALIDA / 'Avance_Huarango.pptx'
EJ = REPO / 'ejemplos'
MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre',
         'noviembre', 'diciembre']


def git(*a):
    return subprocess.run(['git', '-C', str(REPO), *a], capture_output=True, text=True, encoding='utf-8',
                          check=True).stdout.strip()


# ---------- datos reales ----------
COMMIT = git('rev-parse', '--short', 'HEAD')
assert not git('status', '--porcelain', '--', 'backend', 'frontend', 'ejemplos'), 'código con cambios sin confirmar'
HOY = datetime.date.today()
FECHA = f'{HOY.day} de {MESES[HOY.month - 1]} de {HOY.year}'


def correr(archivo):
    return ejecutar_codigo((EJ / archivo).read_text(encoding='utf-8'))


def reduccion(archivo):
    r = correr(archivo)['optimizacion']['resumen']
    return r['originales'], r['optimizadas']


def corregir(codigo, antes, despues):
    lineas = codigo.split('\n')
    if antes.lstrip().startswith('//'):
        idx = [i for i, linea in enumerate(lineas) if linea.strip() == antes.strip()]
    else:
        idx = [i for i, linea in enumerate(lineas) if antes in linea and not linea.lstrip().startswith('//')]
    assert len(idx) == 1, antes
    lineas[idx[0]] = lineas[idx[0]].replace(antes, despues)
    return '\n'.join(lineas)


ESCALERA = []
codigo = (EJ / '14-todos-los-errores.hua').read_text(encoding='utf-8')
for antes, despues in [('precio = 3.;', 'precio = 3.5;'), ('cantidad = 4', 'cantidad = 4;'),
                       ('precio * "4";', 'precio * cantidad;'), ('divisor = 0;', 'divisor = 2;'),
                       ('    // i = i + 1;', '    i = i + 1;')]:
    r = ejecutar_codigo(codigo)
    d = r['diagnosticos'][0]
    ESCALERA.append([d['categoria'].capitalize(), f"L{d['linea']}", d['mensaje'], despues.strip()])
    codigo = corregir(codigo, antes, despues)
FINAL_ESC = ejecutar_codigo(codigo)
assert FINAL_ESC['exito'] and [e[0] for e in ESCALERA] == ['Lexico', 'Sintactico', 'Semantico', 'Ejecucion', 'Limite']
NOMBRE_FASE = {'Lexico': 'Léxico', 'Sintactico': 'Sintáctico', 'Semantico': 'Semántico', 'Ejecucion': 'Ejecución',
               'Limite': 'Límite'}

MVC = correr('20-proyecto-mvc-notas.hua')
assert MVC['exito'] and MVC['comparacion']['iguales']
REG = [(f['cadena'], f['decimal']) for f in MVC['registros']]
SAL = MVC['salida']
MEDIA = SAL[SAL.index('Promedio del aula:') + 1]
RED = [(n, a, *reduccion(a)) for n, a in [('Integrador oficial', '01-aprobado.hua'),
                                          ('Temporales y cuádruplas', '16-temporales-cuadruplas.hua'),
                                          ('Código muerto en cadena', '17-codigo-muerto-cadena.hua'),
                                          ('Python Bytecode (factorial)', '18-python-bytecode.hua'),
                                          ('Integrador: todo junto', '19-integrador-completo.hua'),
                                          ('Proyecto MVC', '20-proyecto-mvc-notas.hua')]]
BC = correr('18-python-bytecode.hua')
INT = correr('19-integrador-completo.hua')
assert BC['comparacion']['iguales'] and INT['comparacion']['iguales']


def pruebas():
    py = REPO / 'backend/.venv/Scripts/python.exe'
    if not py.exists():
        py = REPO / 'backend/.venv/bin/python'
    e = {k: v for k, v in os.environ.items() if k not in ('VIRTUAL_ENV', 'PYTHONPATH', 'PYTHONHOME')}
    a = subprocess.run([str(py), '-m', 'pytest', '-q', '-p', 'no:cacheprovider'], cwd=REPO / 'backend',
                       capture_output=True, text=True, encoding='utf-8', env=e)
    b = subprocess.run(['node', '--test', '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', 'tests/'],
                       cwd=REPO / 'frontend', capture_output=True, text=True, encoding='utf-8')
    assert a.returncode == 0 and b.returncode == 0, (a.stdout[-500:], b.stdout[-500:])
    return int(re.search(r'(\d+) passed', a.stdout).group(1)), int(re.search(r'ℹ pass (\d+)', b.stdout).group(1))


PYTEST, NODE = pruebas()
MUT = json.loads((REPO / 'entrega/segundo-parcial/generador/datos/pruebas.json').read_text(encoding='utf-8'))
TAGS = {t: (git('rev-list', '-n1', '--abbrev-commit', t), git('log', '-1', '--format=%ad', '--date=short', t))
        for t in ('v1.0.0', 'v2.0.0', 'v2.1.0')}


def prs(desde, hasta):
    rango = f'{desde}..{hasta}' if desde else hasta
    return [int(n) for n in re.findall(r'\(#(\d+)\)', git('log', '--format=%s', rango))]


PR_V1, PR_V2, PR_V21, PR_HOY = prs(None, 'v1.0.0'), prs('v1.0.0', 'v2.0.0'), prs('v2.0.0', 'v2.1.0'), prs('v2.1.0', 'HEAD')
CAPS = json.loads((CAP / 'capturas.json').read_text(encoding='utf-8'))
assert all(c[1] for c in CAPS['comprobaciones']), 'capturas con comprobaciones fallidas'
FOTOS = {f['archivo']: f for f in CAPS['fotos']}

# ---------- recortes (se conservan las capturas completas) ----------
RECORTES.mkdir(parents=True, exist_ok=True)
REGISTRO = []


def recorte(archivo, nombre, x, y, w, h):
    """Recorta en px CSS (la captura está a escala 1.5) y anota el rectángulo."""
    esc = FOTOS[archivo]['escala']
    caja = tuple(round(v * esc) for v in (x, y, x + w, y + h))
    with Image.open(CAP / archivo) as im:
        assert caja[2] <= im.width and caja[3] <= im.height, (archivo, caja, im.size)
        im.crop(caja).save(RECORTES / nombre)
    REGISTRO.append({'origen': archivo, 'recorte': nombre, 'px': caja})
    return RECORTES / nombre


def rect(archivo, clave):
    r = FOTOS[archivo]['recortes'][clave]
    return r['x'], r['y'], r['w'], r['h']


px, py_, pw, ph = rect('a01-mvc-terminal.png', 'panel')
cx, cy, cw, ch = rect('a01-mvc-terminal.png', 'centro')
R_MVC_COD = recorte('a01-mvc-terminal.png', 'mvc-codigo.png', cx, cy, cw, py_ - cy)
R_MVC_TERM = recorte('a01-mvc-terminal.png', 'mvc-terminal.png', px, py_, pw, ph)
R_MVC_REG = recorte('a02-mvc-registros.png', 'mvc-registros.png', *rect('a02-mvc-registros.png', 'panel'))
R_ERR_PAN = recorte('a03-errores-problemas.png', 'errores-panel.png', *rect('a03-errores-problemas.png', 'panel'))
ox, oy, ow, oh = rect('a04-muerto-optimizacion.png', 'panel')
R_OPT = recorte('a04-muerto-optimizacion.png', 'optimizacion.png', ox, oy, ow, 560)
R_BC = recorte('a05-bytecode.png', 'bytecode.png', ox, oy, ow, 600)
R_CMP = recorte('a06-integrador-comparacion.png', 'comparacion-metricas.png', ox, oy, ow, 345)
R_CMP2 = recorte('a06-integrador-comparacion.png', 'comparacion-salidas.png', ox, oy + 655, ow, oh - 655)
b = FOTOS['a07-flechas.png']['barra']
R_BARRA = recorte('a07-flechas.png', 'barra-flechas.png', b['x'], b['y'] - 4, b['w'], b['h'] + 60)
(SALIDA / 'recortes.json').write_text(json.dumps(REGISTRO, ensure_ascii=False, indent=1), encoding='utf-8')

# ---------- estilo (el mismo de la presentación del 2.º parcial) ----------
prs_ = Presentation()
prs_.slide_width = Inches(16)
prs_.slide_height = Inches(9)
DARK, PANEL, LIGHT, PINK, YELLOW, MUTED, GREEN, CYAN = ('120E17', '241B2C', 'FBFAF6', 'FF2D8F', 'FFE300', 'BCB0C8',
                                                        '2BF27A', '35C8FF')


def box(s, x, y, w, h, color, forma=MSO_SHAPE.RECTANGLE):
    z = s.shapes.add_shape(forma, Inches(x), Inches(y), Inches(w), Inches(h))
    z.fill.solid()
    z.fill.fore_color.rgb = RGBColor.from_string(color)
    z.line.fill.background()
    z._element.spPr.append(OxmlElement('a:effectLst'))
    return z


def text(s, t, x, y, w, h, size=22, color=LIGHT, bold=False, font='Segoe UI'):
    z = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = z.text_frame
    tf.clear()
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = Inches(.03)
    tf.margin_top = tf.margin_bottom = Inches(.025)
    for n, linea in enumerate(str(t).split('\n')):
        p = tf.paragraphs[0] if n == 0 else tf.add_paragraph()
        p.text = linea
        p.font.name = font
        p.font.size = Pt(size)
        p.font.bold = bold
        p.font.color.rgb = RGBColor.from_string(color)
        p.space_after = Pt(5)
    return z


def picture(s, path, x, y, w, h, marco=True):
    with Image.open(path) as im:
        iw, ih = im.size
    k = min(w / iw, h / ih)
    nw, nh = iw * k, ih * k
    x0, y0 = x + (w - nw) / 2, y + (h - nh) / 2
    if marco:
        box(s, x0 - .04, y0 - .04, nw + .08, nh + .08, '51435C')
    return s.shapes.add_picture(str(path), Inches(x0), Inches(y0), width=Inches(nw), height=Inches(nh))


def slide(titulo, seccion, notas):
    s = prs_.slides.add_slide(prs_.slide_layouts[6])
    s.background.fill.solid()
    s.background.fill.fore_color.rgb = RGBColor.from_string(DARK)
    box(s, .55, .5, .12, .52, PINK)
    text(s, seccion.upper(), .85, .45, 11, .45, 14, MUTED, True)
    text(s, titulo, .8, 1.0, 12.9, 1.0, 34, LIGHT, True, 'Bahnschrift')
    box(s, 13.85, .3, 1.6, .7, LIGHT)
    picture(s, RECURSOS / 'logo_unica.png', 13.9, .33, .55, .62, False)
    picture(s, RECURSOS / 'logo_fis.png', 14.55, .33, .8, .62, False)
    box(s, .8, 8.45, 14.4, .018, '51435C')
    text(s, f'HUARANGO  /  AVANCE DEL PROYECTO  ·  {FECHA}  ·  commit {COMMIT}', .8, 8.58, 13, .3, 10, MUTED)
    text(s, f'{len(prs_.slides):02d}', 14.6, 8.52, .6, .4, 14, YELLOW, True)
    s.notes_slide.notes_text_frame.text = notas
    return s


def puntos(s, items, x, y, w, size=20, paso=1.05, color=PINK):
    for k, t in enumerate(items):
        text(s, '—', x, y + k * paso, .4, .5, size, color, True)
        text(s, t, x + .45, y + k * paso, w - .45, paso, size)


def tabla(s, cab, filas, x, y, w, alto=.5, anchos=None, size=16):
    z = s.shapes.add_table(len(filas) + 1, len(cab), Inches(x), Inches(y), Inches(w), Inches(alto * (len(filas) + 1)))
    tb = z.table
    if anchos:
        for col, a in zip(tb.columns, anchos, strict=True):
            col.width = Inches(a)
    for r, vals in enumerate([cab] + filas):
        tb.rows[r].height = Inches(alto)
        for c, v in enumerate(vals):
            cel = tb.cell(r, c)
            cel.text = str(v)
            cel.fill.solid()
            cel.fill.fore_color.rgb = RGBColor.from_string(PINK if r == 0 else (PANEL if r % 2 else '30253A'))
            cel.margin_top = Inches(.06)
            cel.margin_bottom = Inches(.03)
            for p in cel.text_frame.paragraphs:
                p.font.name = 'Segoe UI'
                p.font.size = Pt(size)
                p.font.bold = r == 0
                p.font.color.rgb = RGBColor.from_string(LIGHT)
    return z


def etiqueta(s, t, x, y, w, color=GREEN):
    box(s, x, y, w, .42, color)
    text(s, t, x + .1, y + .03, w - .2, .38, 14, DARK, True)


# 1. Portada
s = slide('', 'Compiladores · avance del proyecto',
          'Presentamos el estado actual del proyecto integrador. Las cifras de esta presentación se calcularon hoy '
          f'ejecutando el compilador del repositorio (commit {COMMIT}); las imágenes son capturas reales del IDE en Docker.')
box(s, 0, 0, 16, 1.05, LIGHT)
picture(s, RECURSOS / 'logo_unica.png', .6, .1, .7, .85, False)
picture(s, RECURSOS / 'logo_fis.png', 14.4, .1, 1, .85, False)
text(s, 'UNIVERSIDAD NACIONAL «SAN LUIS GONZAGA»  ·  FACULTAD DE INGENIERÍA DE SISTEMAS', 1.6, .32, 12.5, .5, 19, DARK, True)
text(s, 'AVANCE DEL\nPROYECTO', .8, 2.1, 8, 2.2, 54, YELLOW, True, 'Bahnschrift')
text(s, 'Huarango: del pseudocódigo en español\nal Python Bytecode', .8, 4.5, 7.7, 1.3, 25)
text(s, I.DOCENTE + '\n' + I.CICLO_SECCION + '\nIca – Perú, ' + FECHA, .8, 6.3, 7.7, 1.5, 18, MUTED)
text(s, 'INTEGRANTES', 9.2, 2.2, 6, .5, 18, PINK, True)
text(s, '\n'.join(I.INTEGRANTES), 9.2, 3, 6, 3.5, 22)

# 2. Dónde estamos
s = slide('Las cinco etapas del 2.º parcial están funcionando', 'Estado del proyecto',
          'Las cinco etapas que pide la guía ya están implementadas, probadas e integradas en el IDE. Lo que '
          'mostramos hoy '
          'es lo que agregamos después: ejemplos nuevos, un proyecto completo en MVC y mejoras del IDE.')
for i, (n, d) in enumerate([('01 SEMÁNTICO', 'Tabla de símbolos,\ntipos y errores'), ('02 INTERMEDIO', 'TAC, cuádruplas,\ntemporales'),
                            ('03 OPTIMIZACIÓN', 'Plegado, propagación,\ncódigo muerto'), ('04 COMPARACIÓN', 'Original frente\na optimizado'),
                            ('05 BYTECODE', 'compile · dis · exec\ndesde la IR optimizada')]):
    x = .8 + i * 2.91
    box(s, x, 2.5, 2.65, 2.75, PANEL)
    text(s, n, x + .15, 2.72, 2.4, .5, 19, YELLOW, True)
    text(s, d, x + .15, 3.35, 2.4, 1.1, 17)
    etiqueta(s, '✓ TERMINADA', x + .15, 4.6, 1.75)
text(s, f'Antes: lenguaje, análisis léxico y sintáctico (1er parcial, v1.0.0).\n'
        f'Ahora: {PYTEST} pruebas del backend y {NODE} del frontend pasan sobre el código de hoy.',
     .9, 5.8, 14.2, 1.3, 22, LIGHT)
text(s, 'bytecode.py recibe solo las cuádruplas optimizadas, como exige la guía.', .9, 7.3, 14, .6, 20, GREEN, True)

# 3. Línea de tiempo
s = slide('Cómo avanzamos', 'Línea de tiempo · git',
          'Cada cambio entra por una rama, un pull request con revisión y CI, y se integra en main. Las versiones '
          'están '
          'publicadas como releases en GitHub.')
filas = [['v1.0.0', TAGS['v1.0.0'][1], f'#1 – #{max(PR_V1)}', 'Lenguaje, léxico y sintáctico (PLY/LALR), AST, intérprete e IDE web'],
         ['v2.0.0', TAGS['v2.0.0'][1], ', '.join(f'#{n}' for n in PR_V2), 'Semántico, cuádruplas, optimización y Python Bytecode (entregado)'],
         ['v2.1.0', TAGS['v2.1.0'][1], f'#{min(PR_V21)} – #{max(PR_V21)}', 'Flechas del IDE, ejemplos 14–20, integrantes, licencia MIT']]
if PR_HOY:
    filas.append(['main', HOY.isoformat(), ', '.join(f'#{n}' for n in sorted(PR_HOY)), 'Generador de la entrega y esta presentación en el repositorio'])
tabla(s, ['Versión', 'Fecha', 'Pull requests', 'Contenido'], filas, .8, 2.4, 14.4, .72, [1.6, 2.2, 2.4, 8.2], 17)
text(s, 'Una sola rama: main  ·  CI con backend, frontend y GitGuardian en cada PR', .9, 6.4, 14, .6, 20, MUTED)

# 4. Lo nuevo
s = slide('Lo nuevo desde la entrega', 'Avance de hoy',
          'Cuatro bloques de trabajo desde la entrega del 24 de noviembre. Los mostramos en las siguientes diapositivas.')
for i, (t_, d, c) in enumerate([('7 EJEMPLOS NUEVOS', 'Todos los errores, advertencias, temporales, código muerto, bytecode, integrador y proyecto MVC', PINK),
                                ('PROYECTO MVC', 'Sistema de notas en capas Modelo, Controlador y Vista', CYAN),
                                ('LOS INTEGRANTES', 'Los alumnos de los ejemplos somos los cinco del grupo', YELLOW),
                                ('IDE Y GITHUB', 'Flechas en las vistas del panel; licencia MIT y versiones publicadas', GREEN)]):
    x = .8 + (i % 2) * 7.3
    y = 2.35 + (i // 2) * 2.85
    box(s, x, y, 7.0, 2.55, PANEL)
    box(s, x, y, .12, 2.55, c)
    text(s, t_, x + .4, y + .3, 6.4, .6, 24, c, True, 'Bahnschrift')
    text(s, d, x + .4, y + 1.05, 6.3, 1.3, 19)

# 5. MVC código
s = slide('Proyecto MVC: un sistema de notas en capas', 'Ejemplo 20',
          'Huarango no tiene funciones ni módulos, así que las capas son secciones del mismo programa. El MODELO '
          'guarda '
          'las reglas y los datos de cada alumno; el CONTROLADOR calcula y decide; la VISTA solo imprime y registra. '
          'Una prueba automática falla si alguien pone un imprimir fuera de la Vista.')
picture(s, R_MVC_COD, .8, 2.2, 9.0, 6.0)
puntos(s, ['MODELO: reglas del curso y datos de cada alumno; no imprime',
           'CONTROLADOR: promedio ponderado, estado y estadísticas; no imprime',
           'VISTA: solo imprimir y registrar',
           'Una vuelta del MIENTRAS por alumno'], 10.2, 2.4, 5.0, 18, 1.35)

# 6. MVC ejecución
s = slide('El reporte de los cinco integrantes', 'Ejemplo 20 · ejecución',
          f'Promedio del aula {MEDIA}. Hay aprobados, uno a sustitutorio y uno desaprobado para que se ejecuten todas las '
          'decisiones del controlador. Las notas son ilustrativas.')
picture(s, R_MVC_TERM, .8, 2.15, 8.6, 2.95)
picture(s, R_MVC_REG, .8, 5.3, 8.6, 2.95)
tabla(s, ['Integrante', 'Promedio'], [[n, f'{p}'] for n, p in REG], 9.9, 2.2, 5.3, .55, [3.6, 1.7], 16)
text(s, f'Promedio del aula: {MEDIA}', 9.9, 5.95, 5.3, .5, 20, YELLOW, True)
text(s, 'Terminal (arriba) y panel Registros (abajo)', 9.9, 6.6, 5.3, .8, 16, MUTED)

# 7. Errores
s = slide('Todos los errores, fase por fase', 'Ejemplo 14',
          'El compilador se detiene en la primera fase que falla. Corrigiendo solo la línea marcada aparece el error '
          'de '
          'la fase siguiente. La tabla se obtuvo hoy aplicando cada corrección y volviendo a compilar.')
tabla(s, ['Fase', 'Línea', 'Mensaje del compilador', 'Corrección'],
      [[NOMBRE_FASE[f], ln, m, c] for f, ln, m, c in ESCALERA], .8, 2.1, 14.4, .6, [1.9, 1.0, 8.4, 3.1], 15)
picture(s, R_ERR_PAN, .8, 5.95, 8.0, 2.3)
text(s, 'Primera ejecución: el panel Problemas marca el error léxico.', 9.2, 6.05, 6.0, .9, 17, MUTED)
text(s, f'Con las cinco correcciones imprime {" · ".join(FINAL_ESC["salida"])}', 9.2, 7.0, 6.0, .9, 18, GREEN, True)

# 8. Optimización
s = slide('Optimización por técnica', 'Ejemplos 16–20',
          'La vista Optimización muestra cada técnica con su lista de cuádruplas. La tabla se calcula con el '
          'optimizador '
          'del repositorio. El factorial no se reduce porque el bucle no tiene constantes; el MVC casi no se reduce '
          'porque la propagación es local al bloque básico.')
picture(s, R_OPT, .8, 2.15, 7.2, 6.1)
tabla(s, ['Programa', 'Antes', 'Después'], [[n, a, d] for n, _, a, d in RED], 8.4, 2.2, 6.8, .62, [4.2, 1.3, 1.3], 16)
text(s, 'Código muerto en cadena: al quitar «triple» también muere «doble»; tres bloques nunca se alcanzan.',
     8.4, 6.75, 6.8, 1.2, 17, MUTED)

# 9. Bytecode
s = slide('Python Bytecode paso a paso', 'Ejemplo 18',
          'Cada etiqueta de las cuádruplas optimizadas se convierte en un bloque de un despachador while etiqueta != '
          'FIN. '
          'compile() produce el objeto de código, dis muestra las instrucciones y exec lo ejecuta: imprime 120.')
picture(s, R_BC, .8, 2.15, 8.6, 6.1)
puntos(s, ['Entrada: solo cuádruplas optimizadas',
           'Etiquetas Ln → bloques del despachador',
           'compile() + dis: instrucciones reales',
           f'Salida: {" · ".join(BC["salida"])}, igual que el intérprete'], 9.9, 2.4, 5.3, 18, 1.3)

# 10. Comparación
s = slide('Mismo resultado en las cuatro ejecuciones', 'Ejemplo 19 · comparación',
          'El integrador completo se ejecuta cuatro veces: intérprete del AST, cuádruplas originales, optimizadas y '
          'bytecode. Las cuatro imprimen lo mismo; la vista también resume cuántas cuádruplas se eliminaron por técnica.')
picture(s, R_CMP, .8, 2.15, 8.6, 3.45)
picture(s, R_CMP2, .8, 5.85, 8.6, 2.4)
res = INT['optimizacion']['resumen']
puntos(s, [f'{res["originales"]} → {res["optimizadas"]} cuádruplas',
           'Plegado, propagación, simplificación, código muerto e inalcanzable',
           'Cinco integrantes, SI anidados, MIENTRAS, registrar y las ocho operaciones',
           'Intérprete = IR original = IR optimizada = bytecode'], 9.9, 2.4, 5.3, 18, 1.45)

# 11. IDE
s = slide('IDE: todas las vistas al alcance', 'Mejoras del IDE',
          'Antes, con el explorador abierto, se veían de 3 a 7 de las 12 vistas del panel y no había forma visible '
          'de llegar '
          'al resto. Ahora hay flechas, un desvanecido en el borde, teclado y rueda. La galería de ejemplos tiene '
          'vista '
          'previa con la salida real.')
picture(s, R_BARRA, .8, 2.2, 14.4, 1.2)
picture(s, CAP / 'a08-galeria.png', .8, 3.75, 8.3, 4.5)
puntos(s, ['Flechas ‹ › solo cuando faltan vistas',
           'Teclado ← → y rueda del mouse',
           f'Galería: {FOTOS["a08-galeria.png"]["tarjetas"]} programas con vista previa'], 9.5, 4.0, 5.7, 18, 1.2)

# 12. Calidad
s = slide('Cómo sabemos que funciona', 'Verificación',
          'Las pruebas se corrieron al generar esta presentación. Los mutantes son del paquete entregado (v2.0.0): '
          'cambios deliberados al compilador que las pruebas deben detectar.')
for i, (num, lab) in enumerate([(str(PYTEST), 'pruebas del backend\n(pytest)'), (str(NODE), 'pruebas del\nfrontend'),
                                (f"{MUT['mutantes_detectados']}/{len(MUT['mutantes'])}",
                                 'mutantes detectados\n(v2.0.0)'),
                                (str(len(CAPS['comprobaciones'])), 'comprobaciones de\nlas capturas de hoy')]):
    x = .8 + i * 3.6
    box(s, x, 2.4, 3.35, 2.9, PANEL)
    text(s, num, x + .25, 2.6, 2.9, 1.2, 52, YELLOW, True, 'Bahnschrift')
    text(s, lab, x + .25, 3.95, 2.9, 1.1, 18)
puntos(s, ['CI en cada pull request: backend, frontend y GitGuardian',
           '250 programas aleatorios: intérprete, IR original, optimizada y bytecode deben imprimir lo mismo',
           'Docker: backend y frontend con healthcheck'], .9, 5.75, 14.2, 18, .8)

# 13. Próximos pasos
s = slide('Lo que sigue', 'Próximos pasos',
          'Para la exposición final usaremos Docker con la versión de main. Si el docente lo pide, regeneramos el '
          'paquete '
          'con la v2.1.0: el generador ya está en el repositorio.')
puntos(s, ['Demostración en vivo con Docker: editor, vistas y ejemplos 14–20',
           'Paquete final con la v2.1.0 si se solicita (informe, reporte, presentación y ZIP)',
           'Ensayo de la exposición con los cinco integrantes'], .9, 2.5, 14.2, 24, 1.3)

# 14. Gracias
s = slide('Gracias', '¿Preguntas?', 'Cierre y ronda de preguntas.')
text(s, I.REPOSITORIO, .9, 3.3, 14, .8, 30, GREEN, True)
text(s, 'Rama main  ·  releases v1.0.0, v2.0.0 y v2.1.0  ·  licencia MIT', .9, 4.3, 14, .6, 20, MUTED)

OUT.parent.mkdir(parents=True, exist_ok=True)
prs_.save(OUT)
print(json.dumps({'pptx': str(OUT), 'diapositivas': len(prs_.slides), 'commit': COMMIT, 'pytest': PYTEST, 'node': NODE,
                  'recortes': len(REGISTRO)}, ensure_ascii=False))
