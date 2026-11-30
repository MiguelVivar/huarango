# Entrega del 2.º parcial

Código que produce el paquete `Huarango-Entrega-2P` (informe, reporte comparativo, presentación, evidencias y ZIP). Aquí solo vive el código; lo que genera se escribe fuera del repositorio, en la carpeta indicada por `HUARANGO_ENTREGA` (por defecto `../Huarango-Entrega-2P`, al lado de `compilador-integrador`).

| Carpeta | Contenido |
|---|---|
| `generador/` | Scripts del paquete. `rutas.py` define dónde leer y escribir. |
| `generador/datos/` | Resultados reales de las ejecuciones que citan los documentos (`resultados.json`, `pruebas.json`, `fragmentos.json`). |
| `recursos/` | Logos UNICA y FIS con su procedencia. |
| `verificacion/` | Pruebas de la interfaz en Edge headless contra Docker. |
| `LEEME.txt` | Texto que acompaña al ZIP. |

## Orden de generación

Con el backend instalado (`backend/.venv`) y desde `entrega/segundo-parcial`:

```bash
python generador/resultados.py          # ejecuta los ejemplos → datos/resultados.json y evidencias de consola
python generador/pruebas.py             # pytest, tests frontend y mutantes → datos/pruebas.json
node generador/capturar.mjs ../.. <ENTREGA>/04_Evidencias/capturas http://127.0.0.1:3200
python generador/informe.py             # 01_Informe/*.docx
python generador/reporte.py             # 02_Reporte_Comparativo/*.docx
python generador/presentacion.py        # 03_Presentacion/*.pptx
pwsh generador/exportar_pdf.ps1 -Docx <docx> -Pdf <pdf>   # PDF con Word
python generador/exportar_fuente.py     # 05_Codigo desde el commit actual
python generador/empaquetar.py          # ZIP y MANIFIESTO_SHA256.json, verificado tras extraer
```

## Verificación de la interfaz

Con Docker levantado (`PUERTO=3200 docker compose -p huarango2p up --build -d`):

```bash
node verificacion/pestanas_panel.mjs http://127.0.0.1:3200 <carpeta-capturas>
node verificacion/ejemplos_ide.mjs http://127.0.0.1:3200 <carpeta-capturas>
```

Ambas imprimen un JSON con `total`, `ok` y `fallas`. Requieren Microsoft Edge en su ruta por defecto de Windows.

## Rutas privadas

`empaquetar.py` reemplaza por `<RUTA_LOCAL>` las rutas de la carpeta del proyecto y de `HUARANGO_TEMPORAL` dentro de las evidencias, y se detiene si queda alguna ruta `C:\Users\…`. Si las evidencias se generaron en otra carpeta, se agrega con `HUARANGO_RUTAS_PRIVADAS` (varias, separadas por `;` en Windows). Con las evidencias de la entrega original, el empaquetador de este repositorio reproduce exactamente el mismo `MANIFIESTO_SHA256.json` (207 archivos).

El paquete entregado corresponde a la etiqueta `v2.0.0`.
