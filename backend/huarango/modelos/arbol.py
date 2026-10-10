from dataclasses import dataclass


@dataclass
class Nodo:
    linea: int
    columna: int


@dataclass
class Programa(Nodo):
    sentencias: list


@dataclass
class Asignacion(Nodo):
    nombre: str
    expresion: Nodo


@dataclass
class Imprimir(Nodo):
    expresion: Nodo


@dataclass
class Registrar(Nodo):
    argumentos: list


@dataclass
class Si(Nodo):
    condicion: Nodo
    bloque_si: list
    bloque_sino: list | None


@dataclass
class Mientras(Nodo):
    condicion: Nodo
    bloque: list


@dataclass
class OperacionBinaria(Nodo):
    operador: str
    izquierda: Nodo
    derecha: Nodo


@dataclass
class Negativo(Nodo):
    expresion: Nodo


@dataclass
class Raiz(Nodo):
    expresion: Nodo


@dataclass
class Comparacion(Nodo):
    operador: str
    izquierda: Nodo
    derecha: Nodo


@dataclass
class Numero(Nodo):
    valor: int | float


@dataclass
class Texto(Nodo):
    valor: str


@dataclass
class Variable(Nodo):
    nombre: str
