"""Exporta código confirmado sin tocar las eliminaciones ajenas del checkout."""
import io,json,subprocess,zipfile,hashlib
from pathlib import Path
from rutas import ENTREGA as B, REPO as R
data=json.loads((B/'generador/datos/resultados.json').read_text(encoding='utf-8'))
sha=subprocess.check_output(['git','-C',str(R),'rev-parse',data['commit']],text=True).strip()
archive=subprocess.check_output(['git','-C',str(R),'archive','--format=zip',sha])
out=B/'05_Codigo'; out.mkdir(exist_ok=True)
entries=[]
with zipfile.ZipFile(io.BytesIO(archive)) as z:
    assert z.testzip() is None
    for name in z.namelist():
        if name.endswith('/'): continue
        parts=Path(name).parts
        assert '..' not in parts
        assert not any(p in {'.venv','node_modules','.next','.git','__pycache__'} for p in parts)
        assert not Path(name).name.startswith('.env') or Path(name).name in {'.env.example','.env.sample'}
        target=out/name; payload=z.read(name)
        if target.exists() and target.read_bytes()!=payload:
            raise RuntimeError('No sobrescribir fuente distinta: '+str(target))
        target.parent.mkdir(parents=True,exist_ok=True); target.write_bytes(payload)
        entries.append({'archivo':name,'sha256':hashlib.sha256(payload).hexdigest()})
(B/'04_Evidencias/fuente_exportada.json').write_text(json.dumps({'commit':sha,'archivos':entries},ensure_ascii=False,indent=1),encoding='utf-8')
print(json.dumps({'commit':sha,'archivos':len(entries),'destino':str(out)},ensure_ascii=False))
