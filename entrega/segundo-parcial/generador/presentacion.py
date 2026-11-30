"""Presentación editable de Huarango 2P, construida desde resultados reales congelados.
No captura ni modifica el compilador. Exportar con PowerPoint y revisar render-report.json.
"""
import json
from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.xmlchemy import OxmlElement
from PIL import Image
import identidad as I

from rutas import ENTREGA as BASE, GENERADOR, RECURSOS
DATA = json.loads((GENERADOR/'datos/resultados.json').read_text(encoding='utf-8'))
TEST = json.loads((GENERADOR/'datos/pruebas.json').read_text(encoding='utf-8'))
P = DATA['programas']; C = P['consigna']['respuesta']; S = C['optimizacion']['resumen']
F = json.loads((GENERADOR/'datos/fragmentos.json').read_text(encoding='utf-8'))
OUT = BASE/'03_Presentacion/Presentacion_Huarango_2P.pptx'
prs = Presentation(); prs.slide_width=Inches(16); prs.slide_height=Inches(9)
DARK='120E17'; PANEL='241B2C'; LIGHT='FBFAF6'; PINK='FF2D8F'; YELLOW='FFE300'; MUTED='BCB0C8'; GREEN='2BF27A'


def box(s,x,y,w,h,color):
    z=s.shapes.add_shape(MSO_SHAPE.RECTANGLE,Inches(x),Inches(y),Inches(w),Inches(h))
    z.fill.solid(); z.fill.fore_color.rgb=RGBColor.from_string(color); z.line.fill.background()
    z._element.spPr.append(OxmlElement('a:effectLst'))
    return z


def text(s,t,x,y,w,h,size=23,color=LIGHT,bold=False,font='Segoe UI'):
    sh=s.shapes.add_textbox(Inches(x),Inches(y),Inches(w),Inches(h)); tf=sh.text_frame
    tf.clear(); tf.word_wrap=True; tf.margin_left=tf.margin_right=Inches(.03)
    tf.margin_top=tf.margin_bottom=Inches(.025)
    for n,line in enumerate(str(t).split('\n')):
        p=tf.paragraphs[0] if n==0 else tf.add_paragraph()
        p.text=line; p.font.name=font; p.font.size=Pt(size); p.font.bold=bold
        p.font.color.rgb=RGBColor.from_string(color); p.space_after=Pt(6)
    return sh


def picture(s,path,x,y,w,h):
    with Image.open(path) as im: iw,ih=im.size
    scale=min(w/iw,h/ih); nw,nh=iw*scale,ih*scale
    return s.shapes.add_picture(str(path),Inches(x+(w-nw)/2),Inches(y+(h-nh)/2),width=Inches(nw),height=Inches(nh))


def slide(title,section,notes):
    s=prs.slides.add_slide(prs.slide_layouts[6]); s.background.fill.solid(); s.background.fill.fore_color.rgb=RGBColor.from_string(DARK)
    box(s,.55,.5,.12,.52,PINK)
    text(s,section.upper(),.85,.45,11,.45,14,MUTED,True)
    text(s,title,.8,1.05,13.9,1.05,36,LIGHT,True,'Bahnschrift')
    box(s,13.85,.3,1.6,.7,LIGHT)
    picture(s,RECURSOS/'logo_unica.png',13.9,.33,.55,.62)
    picture(s,RECURSOS/'logo_fis.png',14.55,.33,.8,.62)
    box(s,.8,8.45,14.4,.018,'51435C')
    text(s,f'HUARANGO  /  COMPILADORES  /  2.º PARCIAL  ·  {DATA["commit"]}',.8,8.58,13,.3,10,MUTED)
    text(s,f'{len(prs.slides):02d}',14.6,8.52,.6,.4,14,YELLOW,True)
    s.notes_slide.notes_text_frame.text=notes
    return s


def code(s,lines,x=.8,y=2.25,w=8,h=5.7,size=19):
    box(s,x,y,w,h,PANEL)
    txt='\n'.join(lines) if isinstance(lines,list) else lines
    sh = text(s,txt,x+.22,y+.16,w-.44,h-.3,size,LIGHT,font='Cascadia Mono')
    for p in sh.text_frame.paragraphs:
        p.space_after=Pt(0); p.line_spacing=1.05
    return sh


def bullet(s,items,x=9.3,y=2.3,w=5.8,size=24):
    for k,t in enumerate(items):
        text(s,'—',x,y+k*1.35,.4,.6,size,PINK,True)
        text(s,t,x+.5,y+k*1.35,w-.5,1.2,size)


def table(s,heads,rows,x=.8,y=2.4,w=14.4,rowh=.62,widths=None,size=19):
    sh=s.shapes.add_table(len(rows)+1,len(heads),Inches(x),Inches(y),Inches(w),Inches(rowh*(len(rows)+1)))
    tb=sh.table
    if widths:
        for col,cw in zip(tb.columns,widths): col.width=Inches(cw)
    for r,vals in enumerate([heads]+rows):
        tb.rows[r].height=Inches(rowh)
        for c,v in enumerate(vals):
            cell=tb.cell(r,c); cell.text=str(v); cell.fill.solid()
            cell.fill.fore_color.rgb=RGBColor.from_string(PINK if r==0 else (PANEL if r%2 else '30253A'))
            cell.margin_top=Inches(.08); cell.margin_bottom=Inches(.04)
            for p in cell.text_frame.paragraphs:
                p.font.name='Segoe UI'; p.font.size=Pt(size); p.font.bold=r==0
                p.font.color.rgb=RGBColor.from_string(LIGHT); p.space_after=Pt(0)
    return sh


def changes(resp,key):
    return [c for e in resp['optimizacion']['etapas'] if e['clave']==key for c in e['cambios']]


# Portada
s=slide('Huarango','Proyecto integrador · Semanas 8–13','Continuación del primer parcial. El recorrido mantiene el lenguaje y el AST, y añade las cinco etapas de la guía. Los datos de esta exposición corresponden al commit registrado en el pie.')
box(s,0,0,16,1.05,LIGHT)
picture(s,RECURSOS/'logo_unica.png',.6,.1,.7,.85)
picture(s,RECURSOS/'logo_fis.png',14.4,.1,1,.85)
text(s,'UNIVERSIDAD NACIONAL «SAN LUIS GONZAGA»  ·  FACULTAD DE INGENIERÍA DE SISTEMAS',1.6,.32,12.5,.5,19,DARK,True)
text(s,'DEL LENGUAJE\nAL BYTECODE',.8,2.1,8,2.2,53,YELLOW,True,'Bahnschrift')
text(s,'Análisis semántico · Cuádruplas\nOptimización · Máquina virtual de Python',.8,4.55,7.7,1.35,25)
text(s,I.DOCENTE+'\n'+I.CICLO_SECCION+'\n'+I.LUGAR_FECHA,.8,6.35,7.7,1.5,18,MUTED)
text(s,'INTEGRANTES',9.2,2.2,6,.5,18,PINK,True)
text(s,'\n'.join(I.INTEGRANTES),9.2,3,6,3.5,22)

s=slide('Cinco etapas, una entrada optimizada','Recorrido','La guía exige que el generador final no reciba AST ni IR original. La comparación es una evidencia transversal: el sistema ejecuta el original y las versiones intermedias.')
for i,(n,d) in enumerate([('01 SEMÁNTICO','Tipos y símbolos'),('02 INTERMEDIO','TAC + cuádruplas'),('03 OPTIMIZACIÓN','Técnicas A–E'),('04 COMPARACIÓN','Métricas y salida'),('05 BYTECODE','compile + dis + exec')]):
    x=.8+i*2.91; box(s,x,2.7,2.65,2.5,PANEL); text(s,n,x+.14,3,2.35,.9,21,YELLOW,True); text(s,d,x+.14,4.1,2.35,.8,20)
text(s,'Restricción: bytecode.py recibe únicamente las cuádruplas optimizadas.',.9,6,14,1,29,GREEN,True)
text(s,'Base docente: Sesiones 8, 9, 10, 11 y 12; guía ProyectoIntegrador2doParcial.docx.',.9,7.3,14,.6,18,MUTED)

s=slide('La consigna sigue siendo el sistema de notas','Programa oficial','El promedio original vale 15.5. La salida observable es APROBADO. Las variables intermedias podrán desaparecer de la IR optimizada sin cambiar la salida.')
lines=[l for l in P['consigna']['codigo'].splitlines() if l.strip()]
code(s,lines,w=9,h=5.9,size=18)
text(s,'APROBADO',10.3,3,4.6,.9,38,GREEN,True)
bullet(s,['Promedio: 15.5','MIENTRAS + SI/SINO','Misma salida en 4 ejecuciones'],x=10,y=4.25,w=5,size=22)

s=slide('MVC: cada etapa tiene su módulo','Arquitectura','Controladores orquestan; vistas serializan; modelos no dependen de HTTP. operaciones.py comparte la semántica aritmética entre intérprete, optimizador y máquina de cuádruplas. El test de arquitectura protege el sentido de dependencias.')
table(s,['Módulo','Responsabilidad'],[['semantico.py','Validar variables, tipos y condiciones'],['intermedio.py','GeneradorTAC: temporales, etiquetas y cuádruplas'],['optimizador.py','OptimizadorTAC: pasadas y registro de cambios'],['maquina.py','Ejecutar IR original y optimizada; contar pasos'],['bytecode.py','GeneradorPythonBytecode: fuente Python → objeto ejecutable']],widths=[4.6,9.8],rowh=.83,size=23)

s=slide('La tabla de símbolos ya conoce los tipos','Etapa 1 · Semántico','La primera asignación declara la variable. Entero y decimal son compatibles; numero representa su unión. Cadena no se mezcla con números. El AST queda anotado con tipo_dato.')
table(s,['Nombre','Tipo','Asignaciones','Usos'],[[a['nombre'],a['tipo'],a['asignaciones'],a['usos']] for a in C['semantico']['simbolos']],rowh=.62,size=22)
text(s,'Sin errores ni advertencias en el programa oficial.',.9,7.35,14,.7,25,GREEN)

s=slide('Prueba 5: siete errores antes de ejecutar','Etapa 1 · Diagnósticos','Estos mensajes proceden de ejecutar 13-errores-semanticos.hua. El pipeline se detiene en semántico: intermedio y bytecode son null. Las advertencias no equivalen a errores.')
rows=[[f"{d['linea']}:{d['columna']}",d['mensaje']] for d in P['prueba5']['respuesta']['diagnosticos']]
table(s,['Línea:columna','Diagnóstico real'],rows,widths=[2.1,12.3],rowh=.68,size=18)

s=slide('Una expresión se descompone en temporales','Etapa 2 · Código de tres direcciones','Ejemplo didáctico de traducción, no resultado inventado de una ejecución. La multiplicación se evalúa antes de la suma; cada operación tiene como máximo dos operandos y un destino.')
code(s,'a = b + c * d;\n\n↓\n\nt1 = c * d\nt2 = b + t1\na = t2',w=6.1,size=30)
table(s,['Op.','Arg. 1','Arg. 2','Destino'],[['*','c','d','t1'],['+','b','t1','t2'],['=','t2','—','a']],x=7.5,w=7.7,y=3,rowh=.85,size=23)
text(s,'(operador, arg1, arg2, resultado)',7.5,6.9,7.5,.8,23,YELLOW)

s=slide('El programa oficial produce 23 cuádruplas','Etapa 2 · TAC real','Salida real de GeneradorTAC, mostrada en dos columnas consecutivas. L1/L2 delimitan el bucle; L3/L4 las ramas del condicional.')
code(s,C['intermedio']['tac'][:12],w=7,size=21)
code(s,C['intermedio']['tac'][12:],x=8.1,w=7.1,size=21)

s=slide('El optimizador registra cada transformación','Etapa 3 · Técnicas A–E','Las cuádruplas originales permanecen disponibles. Cada etapa almacena su lista y los cambios con antes, después y regla. Se repiten A–E hasta converger o alcanzar el máximo de rondas.')
table(s,['Técnica','Transformación'],[['A. Plegado','Operaciones entre constantes → resultado'],['B. Propagación','Sustituir valores o copias conocidos'],['C. Algebraica','Conservar tipo, errores y límites'],['D. Código muerto','Eliminar evaluaciones seguras sin usos'],['E. Inalcanzable','Resolver saltos constantes y recorrer caminos']],rowh=.82,widths=[4.3,10.1],size=23)

s=slide('A + B: calcular hoy lo que ya se conoce','Etapa 3 · Prueba 3','La prueba 3 contiene los ejemplos de la guía. El primer producto 60*60 se pliega; tras propagar t3 se calcula el siguiente. Los valores se guardan sin redondear; la salida se formatea como en el intérprete.')
a=changes(P['prueba3']['respuesta'],'plegado')+changes(P['prueba3']['respuesta'],'propagacion')[:4]
table(s,['Antes','Después'],[[c['antes'],c['despues']] for c in a],rowh=.72,size=22)
text(s,'Salida real: '+' · '.join(P['prueba3']['respuesta']['salida']),.9,7.6,14,.6,25,GREEN)

s=slide('C: conservar tipo, errores y límites','Etapa 3 · Simplificación algebraica','La implementación es conservadora. Las cuatro reglas de prueba 4 operan con enteros. No se transforma 7/1 en 7 porque se perdería el tipo decimal. Tampoco se ignora el signo de cero de coma flotante. x*1 exige un valor acotado; x*0 no debe borrar una lectura sin inicializar. True y False reciben alias internos en TAC para distinguirlos de constantes booleanas.')
table(s,['Prueba 4: antes','Después'],[[c['antes'],c['despues']] for c in changes(P['prueba4']['respuesta'],'algebraica')],rowh=.83,size=23)
text(s,'7 / 1 = 7.0, no 7.    −2.5 × 0 = −0.0, no 0.',.9,7,14,1,29,YELLOW,True)

s=slide('D y E no significan lo mismo','Etapa 3 · Eliminación','El código muerto puede ser alcanzable pero su resultado no se lee. El código inalcanzable no tiene camino desde la entrada. No se eliminan efectos observables como imprimir, registrar o una división que podría fallar.')
box(s,.8,2.4,7,4.8,PANEL); box(s,8.1,2.4,7.1,4.8,PANEL)
text(s,'MUERTO',1.1,2.7,6,.7,28,PINK,True)
text(s,'auxiliar = 100 * 0;\n\nSe pliega a 0.\nNadie lee auxiliar.\nSe elimina la asignación.',1.1,3.6,6.3,3.4,24)
text(s,'INALCANZABLE',8.4,2.7,6.2,.7,28,YELLOW,True)
text(s,'SI (1 > 2) { … }\n\nLa condición es falsa.\nEl salto evita el bloque.\nSe elimina ese camino.',8.4,3.6,6.3,3.4,24)

s=slide('23 → 8: el programa conserva APROBADO','Etapa 4 · Programa oficial','La IR se reduce 65.22 %. No equivale a una medida de tiempo. Las cuádruplas ejecutadas son 24 y 11 porque se vuelve a evaluar el bucle para salir. Se mantienen el contador y la condición.')
code(s,C['optimizacion']['tac'],w=8.3,size=24)
text(s,f'{S["porcentaje_reduccion"]} %',10,2.7,5,1.3,56,YELLOW,True)
text(s,'menos cuádruplas',10,4.05,5,.7,25)
text(s,f'{S["eliminadas"]} eliminadas\n24 → 11 ejecutadas\n4 salidas equivalentes',10,5.1,5,2.5,25,GREEN)

s=slide('Comparar también los casos sin reducción','Etapa 4 · Resultados medidos','Prueba 2 no se reduce con estas pasadas conservadoras. Eso no demuestra que ninguna otra optimización sea posible. La prueba 5 se excluye de estas métricas porque se detiene antes de generar IR.')
rows=[]
for k in ['consigna','prueba1','prueba2','prueba3','prueba4']:
    r=P[k]['respuesta']; z=r['optimizacion']['resumen']
    rows.append(['Oficial' if k=='consigna' else k.replace('prueba','Prueba '),z['originales'],z['optimizadas'],z['eliminadas'],f"{z['porcentaje_reduccion']} %",'Sí' if r['comparacion']['iguales'] else 'No'])
table(s,['Programa','Original','Optimizado','Eliminadas','Reducción','Igual salida'],rows,rowh=.82,size=22)
text(s,'Reducción = ((originales − optimizadas) / originales) × 100',.9,7.65,14,.5,21,MUTED)

s=slide('Bytecode: la única entrada es la IR optimizada','Etapa 5 · Contrato','No se traduce el AST otra vez. El controlador entrega el resultado de optimizar(). El módulo de bytecode no importa parser, semántico, AST ni optimizador; un test lo verifica.')
code(s,['optimizado = optimizador.optimizar()',
        'generador.generar_codigo_fuente(optimizado)', '', '# Contrato: una única lista de cuádruplas'],w=14.4,h=2.4,size=26)
text(s,'AST',1,5.5,3,1,31,PINK,True)
text(s,'IR original',5.2,5.5,4,1,31,PINK,True)
text(s,'IR optimizada ✓',10,5.5,5,1,31,GREEN,True)
text(s,'En el Python generado ya no existen nota1 ni la rama DESAPROBADO.',.9,7.3,14,.8,23)

s=slide('Python no tiene GOTO: se despachan bloques','Etapa 5 · Fuente generada','Código generado desde las ocho cuádruplas optimizadas. Un salto cambia etiqueta. IF_FALSE utiliza continue para no ejecutar lo que queda del bloque cuando debe saltar.')
code(s,C['bytecode']['codigo_python'].splitlines()[1:],w=10.1,size=17.8,h=5.9)
bullet(s,['INICIO: inicialización','L1: condición y cuerpo','L2: salida'],x=11.25,y=3,w=4,size=21)

s=slide('compile() crea un objeto; dis lo muestra','Etapa 5 · Bytecode real','El listado izquierdo es un fragmento del desensamblado real del objeto. Los opcodes son detalles de CPython y dependen de su versión. exec usa un entorno acotado y límites, no constituye por sí mismo una sandbox de seguridad.')
dislines=[l for l in C['bytecode']['desensamblado'].splitlines() if l.strip()][:18]
code(s,dislines,w=9.7,size=17,h=5.85)
text(s,f'CPython {C["bytecode"]["version_python"]}',11,2.6,4,.8,26,YELLOW,True)
text(s,f'{C["bytecode"]["total_instrucciones"]} instrucciones\n\nLOAD_NAME\nSTORE_NAME\nCOMPARE_OP\nCALL',11,3.75,4,3.5,23)

s=slide('Cinco pruebas, resultados observables','Pruebas obligatorias','Todos estos datos se extraen de las respuestas reales. La quinta prueba tiene siete errores semánticos y no llega a ejecutar.')
table(s,['Prueba','Qué demuestra','Resultado'],[['1','Aritmética y asignaciones','62 · 15.5 · 15 · 2 · 225 · −18'],['2','SI / SINO en un bucle','APROBADO · DESAPROBADO'],['3','Plegado y propagación','15 · 15 · 86400 · 78.54'],['4','Código muerto e inalcanzable','1 · 2 · 3'],['5','Errores semánticos','7 errores; no genera IR']],rowh=.84,widths=[1.4,6,7],size=22)

s=slide('Las fases se pueden inspeccionar en el IDE','Demostración','Captura genuina del editor conectado al Docker. La tabla completa sigue disponible en el panel desplazable. Para la demo, abrir Ejemplos → Proyecto integrador y ejecutar con Ctrl+Enter. Estas notas describen operación, no duración ni reparto de expositores.')
picture(s,BASE/'04_Evidencias/capturas/c05_consigna_comparacion.png',.8,2.1,9.1,6.1)
text(s,'Semántico\nCódigo intermedio\nOptimización\nComparación\nBytecode',10.5,2.8,4.8,4.5,28)

s=slide('Verificación: no basta con que se vea bien','Calidad','pytest incluye 250 casos aleatorios de equivalencia y un test de conteo de casos exitosos. Los programas que fallan en el original no prueban equivalencia completa de excepciones. Los mutantes se ejecutaron sobre copias, no sobre la versión entregada.')
for i,(v,l) in enumerate([(TEST['pytest_aprobados'],'tests backend'),(TEST['node_aprobados'],'tests frontend'),(f"{TEST['mutantes_detectados']}/{len(TEST['mutantes'])}",'guardas rotas detectadas')]):
    x=.8+i*4.9; box(s,x,2.65,4.55,2.65,PANEL); text(s,v,x+.25,2.95,4,1.4,60,YELLOW,True); text(s,l,x+.25,4.45,4, .7,22)
text(s,'250 programas aleatorios · ruff · TypeScript · ESLint',.9,6,14,.7,27,GREEN)
text(s,'Verificación Docker: respuesta API + ejecución real de las cinco pruebas en el navegador.',.9,7.2,14,.8,22)

s=slide('Qué demuestra y qué no promete','Conclusiones y límites','La reducción observada no es una promesa general de aceleración. La propagación es local por bloque básico. La equivalencia empírica no es una prueba formal universal. La configuración de exec no debe presentarse como sandbox segura para código hostil.')
bullet(s,['La IR conecta todas las fases sin volver al AST.','La optimización conserva las salidas de los casos probados.','Tipos, errores y límites deciden qué puede eliminarse.','Próximo paso: análisis global de flujo de datos.'],x=.9,y=2.5,w=14,size=28)

s=slide('Material que guía la implementación','Referencias y repositorio','Fuentes docentes proporcionadas en la carpeta de trabajo. Los scripts de referencia son AnalisisSemantico.py, AnalisisSemanticoTACyBytecode.py, CodigoOptimizado.py y Codigooptimizadoparte2.py. Esta diapositiva no atribuye consultas bibliográficas no realizadas.')
text(s,'Guía: ProyectoIntegrador2doParcial.docx\nSesión 8: Análisis semántico\nSesión 9: Representación intermedia y TAC\nSesión 10: Generación de código, de IR a Python bytecode\nSesión 11: Optimización en el proceso de compilación\nSesión 12: Código muerto e inalcanzable',.9,2.3,14.1,4.2,25)
text(s,I.REPOSITORIO,.9,7.05,14,.8,29,GREEN,True)

s=slide('¡Gracias!','Huarango · Compiladores','Cierre de la presentación. Proyecto grupal; los créditos no atribuyen contribuciones individuales ni certifican ensayo o calificación.')
text(s,'¿PREGUNTAS?',.9,2.6,8,1.5,58,YELLOW,True,'Bahnschrift')
text(s,'Fuente → AST → Cuádruplas\n→ Optimización → Python Bytecode',.9,4.7,8,1.8,28)
text(s,'\n'.join(I.INTEGRANTES),9.1,2.7,6.1,4,24)
text(s,'Universidad Nacional «San Luis Gonzaga» · Facultad de Ingeniería de Sistemas',.9,7.6,14.1,.5,17,MUTED)

assert S['originales']==23 and S['optimizadas']==8
assert all(P[k]['respuesta']['comparacion']['iguales'] for k in ('consigna','prueba1','prueba2','prueba3','prueba4'))
prs.core_properties.title=I.TITULO
prs.core_properties.author='; '.join(I.INTEGRANTES)
OUT.parent.mkdir(exist_ok=True); prs.save(OUT)
readback=Presentation(OUT)
assert len(readback.slides)==len(prs.slides)
assert all(sl.notes_slide.notes_text_frame.text for sl in readback.slides)
print(json.dumps({'path':str(OUT),'slides':len(readback.slides),'commit':DATA['commit']},ensure_ascii=False))
