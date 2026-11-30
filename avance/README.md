# Presentación de avance

Presentación para mostrar el avance del proyecto en clase. **No forma parte de los entregables**: no entra en `Huarango-Entrega-2P` ni en su ZIP.

Las capturas son reales (IDE en Docker) y las cifras se calculan al generar: se ejecutan los ejemplos con el compilador del repositorio, se corren pytest y los tests del frontend y se leen las versiones de git. El generador se niega a trabajar si `backend/`, `frontend/` o `ejemplos/` tienen cambios sin confirmar.

```bash
PUERTO=3200 docker compose -p huarango2p up --build -d
node avance/capturar.mjs http://127.0.0.1:3200 ../Avance-Huarango/capturas
uv run --project backend --with python-pptx --with pillow python avance/generar.py
```

La salida va a `HUARANGO_AVANCE` (por defecto `../Avance-Huarango`, al lado del repositorio): `Avance_Huarango.pptx`, las capturas completas, los recortes usados y `recortes.json` con cada rectángulo. Para el PDF, exportar con PowerPoint.

`capturar.mjs` requiere Microsoft Edge en su ruta por defecto de Windows y deja en `capturas.json` lo que comprobó en cada captura; `generar.py` no continúa si alguna comprobación falló.
