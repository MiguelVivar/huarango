"""Rutas de la entrega del 2.º parcial.

El código del generador vive en el repositorio (entrega/segundo-parcial/generador);
los documentos, evidencias y el ZIP se escriben fuera de él, en la carpeta de la
entrega. Por defecto es «Huarango-Entrega-2P», al lado del repositorio; se cambia
con la variable de entorno HUARANGO_ENTREGA.
"""
import os
import tempfile
from pathlib import Path

GENERADOR = Path(__file__).resolve().parent          # scripts y datos/*.json
PROYECTO = GENERADOR.parent                          # recursos/ y LEEME.txt
REPO = PROYECTO.parent.parent                        # raíz de compilador-integrador
ENTREGA = Path(os.environ.get('HUARANGO_ENTREGA', REPO.parent / 'Huarango-Entrega-2P')).resolve()
RECURSOS = PROYECTO / 'recursos'
LEEME = PROYECTO / 'LEEME.txt'
# Carpeta temporal propia (ZIP extraído, copia para mutantes); nunca dentro del repo.
TEMPORAL = Path(os.environ.get('HUARANGO_TEMPORAL', Path(tempfile.gettempdir()) / 'huarango-entrega-2p')).resolve()
