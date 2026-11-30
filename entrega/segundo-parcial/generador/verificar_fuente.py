"""Verifica la fuente distribuida sin importar el checkout original."""
import os,subprocess,json,sys
from pathlib import Path
from rutas import ENTREGA as B, REPO
SRC=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else B/'05_Codigo'
PY=REPO/'backend/.venv/Scripts/python.exe'
OUT=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else B/'04_Evidencias/pruebas'
OUT.mkdir(parents=True,exist_ok=True)
probe="import huarango,pathlib; p=pathlib.Path(huarango.__file__).resolve(); print(p); assert p.is_relative_to(pathlib.Path.cwd())"
commands=[('fuente_import', [str(PY),'-c',probe],SRC/'backend'),
          ('fuente_pytest',[str(PY),'-m','pytest','-q','-p','no:warnings','-p','no:cacheprovider'],SRC/'backend'),
          ('fuente_node',['node','--test','--disable-warning=MODULE_TYPELESS_PACKAGE_JSON',*[str(p) for p in sorted((SRC/'frontend/tests').glob('*.test.mjs'))]],SRC/'frontend')]
results=[]
env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'}
env.pop('PYTHONPATH',None)
for name,cmd,cwd in commands:
    r=subprocess.run(cmd,cwd=cwd,capture_output=True,text=True,encoding='utf-8',errors='replace',timeout=180,env=env)
    t=r.stdout+r.stderr
    # Las rutas de usuario se sustituyen en el registro de distribución.
    (OUT/f'{name}.txt').write_text(t.replace(str(B.parent),'<CARPETA_PROYECTO>').replace(str(SRC),'<FUENTE_EXTRAIDA>'),encoding='utf-8')
    assert r.returncode==0,(name,t[-2500:])
    results.append({'check':name,'exit_code':r.returncode})
    print(name, t[-600:])
(OUT/'fuente_verificacion.json').write_text(json.dumps(results,indent=2),encoding='utf-8')
