from dataclasses import dataclass

LEXICO = "lexico"
SINTACTICO = "sintactico"
SEMANTICO = "semantico"
EJECUCION = "ejecucion"
LIMITE = "limite"


@dataclass(frozen=True)
class Diagnostico:
    categoria: str
    mensaje: str
    linea: int | None = None
    columna: int | None = None
    longitud: int = 1


class ErrorCompilador(Exception):
    def __init__(self, diagnostico: Diagnostico):
        super().__init__(diagnostico.mensaje)
        self.diagnostico = diagnostico


def calcular_columna(texto: str, lexpos: int) -> int:
    return lexpos - texto.rfind("\n", 0, lexpos)
