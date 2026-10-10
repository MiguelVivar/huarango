"""Punto de entrada: arma la aplicación FastAPI y registra el controlador de la API.

    uv run uvicorn main:app --reload --port 8000

Estructura (MVC):
    huarango/modelos/        el compilador: lexer.py (PLY lex), parser.py (PLY yacc), arbol.py (AST),
                             interprete.py, errores.py, simbolos.py, gramatica.py
    huarango/vistas/         la forma JSON de entrada (esquemas.py) y de salida (respuesta.py)
    huarango/controladores/  compilacion.py (léxico → sintáctico → ejecución) y api.py (rutas /api)
"""
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from huarango.configuracion import configuracion
from huarango.controladores.api import rutas

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')

app = FastAPI(title='Compilador Integrador', version='0.1.0')
app.add_middleware(
    CORSMiddleware,
    allow_origins=configuracion.origenes_permitidos,
    allow_methods=['POST', 'GET'],
    allow_headers=['Content-Type'],
)
app.include_router(rutas)
