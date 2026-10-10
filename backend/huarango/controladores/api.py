"""Controlador HTTP: las rutas /api que usa el editor."""
import logging
import time

from fastapi import APIRouter

from huarango.configuracion import limites
from huarango.controladores.compilacion import ejecutar_codigo
from huarango.modelos.gramatica import describir
from huarango.vistas.esquemas import Solicitud

registro = logging.getLogger('compilador')

rutas = APIRouter(prefix='/api')


@rutas.get('/salud')
def salud():
    return {'estado': 'ok'}


@rutas.get('/gramatica')
def gramatica():
    return describir()


@rutas.post('/ejecutar')
def ejecutar(solicitud: Solicitud):
    inicio = time.perf_counter()
    respuesta = ejecutar_codigo(solicitud.codigo, limites, trazar=solicitud.traza)
    duracion = round((time.perf_counter() - inicio) * 1000, 2)
    # Nunca se registra el código ni la salida del alumno, solo categoría, posición y duración.
    if respuesta['diagnosticos']:
        error = respuesta['diagnosticos'][0]
        registro.info('ejecucion error=%s linea=%s columna=%s duracion_ms=%s',
                      error['categoria'], error['linea'], error['columna'], duracion)
    else:
        registro.info('ejecucion exito duracion_ms=%s', duracion)
    return respuesta
