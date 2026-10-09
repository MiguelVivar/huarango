import logging
import time

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from pydantic_settings import BaseSettings, SettingsConfigDict

from compilador.compilar import MAX_CARACTERES, ejecutar_codigo
from compilador.gramatica import describir
from compilador.interprete import Limites


class Configuracion(BaseSettings):
    model_config = SettingsConfigDict(env_prefix='COMPILADOR_')

    origenes_permitidos: list[str] = ['http://localhost:3000', 'http://127.0.0.1:3000']
    max_pasos: int = 100_000
    max_segundos: float = 2.0


configuracion = Configuracion()
limites = Limites(max_pasos=configuracion.max_pasos, max_segundos=configuracion.max_segundos)

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')
registro = logging.getLogger('compilador')

app = FastAPI(title='Compilador Integrador', version='0.1.0')
app.add_middleware(
    CORSMiddleware,
    allow_origins=configuracion.origenes_permitidos,
    allow_methods=['POST', 'GET'],
    allow_headers=['Content-Type'],
)


class Solicitud(BaseModel):
    codigo: str = Field(max_length=MAX_CARACTERES * 5)
    # La traza LALR y el árbol de derivación pesan más que el resto: solo se calculan si se piden.
    traza: bool = False


@app.get('/api/salud')
def salud():
    return {'estado': 'ok'}


@app.get('/api/gramatica')
def gramatica():
    return describir()


@app.post('/api/ejecutar')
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
