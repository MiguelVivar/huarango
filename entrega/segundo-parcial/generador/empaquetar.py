"""Empaqueta una allowlist de entregables y verifica todos sus hashes tras extraer."""
import hashlib, json, re, shutil, sys, zipfile
from pathlib import Path
import os
from rutas import ENTREGA, LEEME, REPO, TEMPORAL
B=ENTREGA
OUT=B.parent/(B.name+'.zip')
SCRATCH=TEMPORAL; SCRATCH.mkdir(parents=True,exist_ok=True)
EXTRACT=SCRATCH/'entrega_extraida'
files={}

def add(path):
    assert path.is_file(),str(path)
    rel=path.relative_to(B).as_posix()
    assert rel not in files
    data=path.read_bytes()
    # No distribuir rutas personales en registros de prueba.
    if rel.startswith('04_Evidencias/') and path.suffix in {'.json','.txt'}:
        t=data.decode('utf-8-sig')
        # Rutas que no deben salir en el ZIP: la carpeta del proyecto, la temporal y las
        # que se indiquen en HUARANGO_RUTAS_PRIVADAS (separadas por os.pathsep).
        privadas=[str(B.parent),str(REPO.parent),str(SCRATCH)]+[r for r in os.environ.get('HUARANGO_RUTAS_PRIVADAS','').split(os.pathsep) if r]
        for root in [v for r in privadas for v in dict.fromkeys((r,r.replace('\\','/'),r.replace('/','\\')))]:
            t=t.replace(root,'<RUTA_LOCAL>')
            t=t.replace(root.replace('\\','\\\\'),'<RUTA_LOCAL>')
        assert not re.search(r'[A-Za-z]:[\\\\/]+Users[\\\\/]',t),('ruta personal sin ocultar en '+rel)
        data=t.encode('utf-8')
    files[rel]=data

for folder in ['01_Informe','02_Reporte_Comparativo','03_Presentacion']:
    paths=sorted(p for p in (B/folder).iterdir() if p.suffix in {'.docx','.pdf','.pptx'} and not p.name.startswith('~'))
    assert len(paths)==2,(folder,paths)
    for p in paths: add(p)
for folder,pattern in [('capturas','*.png'),('consola','*.txt'),('pruebas','*.txt'),('pruebas','*.json'),('docker','*.json')]:
    for p in sorted((B/'04_Evidencias'/folder).glob(pattern)): add(p)
for name in ['capturas.json','fuente_exportada.json','presentacion_revision.json','documentos_revision.json','integracion.json']:
    add(B/'04_Evidencias'/name)
revision=json.loads((B/'04_Evidencias/documentos_revision.json').read_text(encoding='utf-8'))
assert revision['revision_visual_completa'] and not revision['bloqueadores']
for documento in revision['documentos']:
    assert hashlib.sha256((B/documento['archivo']).read_bytes()).hexdigest()==documento['sha256']
source=json.loads((B/'04_Evidencias/fuente_exportada.json').read_text(encoding='utf-8'))
integracion=json.loads((B/'04_Evidencias/integracion.json').read_text(encoding='utf-8'))
assert integracion['state']=='MERGED' and integracion['headRefOid']==source['commit']
presentacion=json.loads((B/'04_Evidencias/presentacion_revision.json').read_text(encoding='utf-8'))
assert presentacion['revision_visual_todas'] and presentacion['desbordamientos']==0
for nombre,hash_esperado in presentacion['sha256'].items():
    assert hashlib.sha256((B/'03_Presentacion'/nombre).read_bytes()).hexdigest()==hash_esperado
for entry in source['archivos']:
    p=B/'05_Codigo'/entry['archivo']
    assert hashlib.sha256(p.read_bytes()).hexdigest()==entry['sha256'],entry['archivo']
    add(p)
files['LEEME.txt']=LEEME.read_bytes()
for key in files:
    assert not any(part in {'.git','.venv','node_modules','.next','__pycache__'} for part in Path(key).parts)
    assert not re.search(r'(^|/)\.env($|\.(local|production|development)$)',key)
assert len([k for k in files if k.startswith('04_Evidencias/capturas/')])==20
manifest={'commit_fuente':source['commit'],'archivos':[{ 'ruta':k,'bytes':len(v),'sha256':hashlib.sha256(v).hexdigest()} for k,v in sorted(files.items())]}
manifest_data=json.dumps(manifest,ensure_ascii=False,indent=1).encode('utf-8')
(B/'MANIFIESTO_SHA256.json').write_bytes(manifest_data)
files['MANIFIESTO_SHA256.json']=manifest_data
with zipfile.ZipFile(OUT,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for k,v in sorted(files.items()): z.writestr('Huarango-Entrega-2P/'+k,v)
if EXTRACT.exists():
    # Solo carpeta temporal propia que este empaquetador creó.
    assert EXTRACT.parent==SCRATCH and EXTRACT.name=='entrega_extraida'
    shutil.rmtree(EXTRACT)
with zipfile.ZipFile(OUT) as z:
    assert z.testzip() is None
    assert len(z.namelist())==len(files)
    z.extractall(EXTRACT)
root=EXTRACT/'Huarango-Entrega-2P'
for entry in manifest['archivos']:
    f=root/entry['ruta']; assert f.stat().st_size==entry['bytes']
    assert hashlib.sha256(f.read_bytes()).hexdigest()==entry['sha256'],str(f)
result={'zip':str(OUT),'sha256':hashlib.sha256(OUT.read_bytes()).hexdigest(),'archivos':len(files),'bytes':OUT.stat().st_size,'extraido':str(root),'todos_hashes_coinciden':True}
(SCRATCH/'paquete_verificado.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(result,ensure_ascii=False))
