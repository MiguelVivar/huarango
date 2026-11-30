"""Pruebas externas del Docker; guarda respuestas sin inventar resultados."""
import json, urllib.request, subprocess, hashlib, datetime
from pathlib import Path
from rutas import ENTREGA as BASE, REPO
OUT=BASE/'04_Evidencias/docker'
OUT.mkdir(exist_ok=True)
checks=[]
expected={
 '01-aprobado.hua':['APROBADO'],
 '09-aritmetica-asignaciones.hua':['62','15.5','15','2','225','-18'],
 '10-si-sino.hua':['APROBADO','DESAPROBADO'],
 '11-plegado-propagacion.hua':['15','15','86400','78.54'],
 '12-codigo-muerto.hua':['1','2','3'],
 '13-errores-semanticos.hua':[],
}
for name,salida in expected.items():
    codigo=(REPO/'ejemplos'/name).read_text(encoding='utf-8')
    req=urllib.request.Request('http://127.0.0.1:3200/api/ejecutar',data=json.dumps({'codigo':codigo,'traza':False}).encode('utf-8'),headers={'Content-Type':'application/json'})
    with urllib.request.urlopen(req,timeout=30) as response:
        r=json.load(response)
    assert r['salida']==salida,(name,r)
    if name.startswith('13-'):
        assert not r['exito'] and r['etapa']=='semantico' and len(r['diagnosticos'])==7
        assert r['intermedio'] is None and r['bytecode'] is None
    else:
        assert r['exito'] and r['comparacion']['iguales']
        for modo in ['original','optimizado','bytecode']:
            assert r['comparacion'][modo]['salida']==salida
            assert r['comparacion'][modo]['error'] is None
    (OUT/(name+'.json')).write_text(json.dumps(r,ensure_ascii=False,indent=1),encoding='utf-8')
    checks.append({'archivo':name,'sha256_fuente':hashlib.sha256(codigo.encode()).hexdigest(),'salida':salida,'exito':r['exito'],'etapa':r['etapa'],'iguales':r['comparacion']['iguales'] if r['comparacion'] else None})
state=json.loads(subprocess.check_output(['docker','inspect','huarango2p-backend-1','huarango2p-frontend-1'],text=True))
safe=[{'nombre':a['Name'],'imagen':a['Image'],'inicio':a['State']['StartedAt'],'estado':a['State']['Status'],'salud':a['State'].get('Health',{}).get('Status')} for a in state]
summary={'fecha':datetime.datetime.now().astimezone().isoformat(),'checks':checks,'contenedores':safe}
(OUT/'verificacion.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(summary,ensure_ascii=False))
