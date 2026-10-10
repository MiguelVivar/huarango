"""Configuración del servicio, leída de variables de entorno con el prefijo COMPILADOR_."""
from pydantic_settings import BaseSettings, SettingsConfigDict

from huarango.modelos.interprete import Limites

MAX_CARACTERES = 20_000


class Configuracion(BaseSettings):
    model_config = SettingsConfigDict(env_prefix='COMPILADOR_')

    origenes_permitidos: list[str] = ['http://localhost:3000', 'http://127.0.0.1:3000']
    max_pasos: int = 100_000
    max_segundos: float = 2.0


configuracion = Configuracion()
limites = Limites(max_pasos=configuracion.max_pasos, max_segundos=configuracion.max_segundos)
