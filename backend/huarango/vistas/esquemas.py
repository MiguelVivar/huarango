"""Vista: la forma de lo que el editor le envía al compilador."""
from pydantic import BaseModel, Field

from huarango.configuracion import MAX_CARACTERES


class Solicitud(BaseModel):
    # Margen sobre MAX_CARACTERES: un programa un poco más largo llega y recibe un error claro, en vez de un 422.
    codigo: str = Field(max_length=MAX_CARACTERES * 5)
    # La traza LALR y el árbol de derivación pesan más que el resto: solo se calculan si se piden.
    traza: bool = False
