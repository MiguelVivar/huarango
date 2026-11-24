"""Máquina de cuádruplas: ejecuta la representación intermedia instrucción por instrucción.

Sirve para la Etapa 4: correr las cuádruplas originales y las optimizadas con la misma máquina,
comparar su salida y contar cuántas instrucciones ejecutó cada una.
"""
import json

from huarango.modelos import operaciones
from huarango.modelos.intermedio import ARITMETICOS, RELACIONALES
from huarango.modelos.operaciones import ErrorOperacion, formatear


class ErrorMaquina(Exception):
    pass


class MaquinaCuadruplas:
    def __init__(self, cuadruplas, max_instrucciones=2_000_000, max_digitos=100):
        self.cuadruplas = list(cuadruplas)
        self.max_instrucciones = max_instrucciones
        self.max_digitos = max_digitos
        self.memoria = {}
        self.salida = []
        self.registros = []
        self.parametros = []
        self.ejecutadas = 0
        self.etiquetas = {destino: indice for indice, (op, _a, _b, destino) in enumerate(self.cuadruplas)
                          if op == 'LABEL'}

    def valor(self, operando):
        if operando in ('True', 'False'):
            return operando == 'True'
        if operando.startswith('"'):
            return json.loads(operando)
        if operando[0].isdigit() or (operando[0] == '-' and len(operando) > 1):
            return float(operando) if any(c in operando for c in '.e') else int(operando)
        if operando not in self.memoria:
            raise ErrorMaquina(f"'{operando}' se usa sin valor")
        return self.memoria[operando]

    def ejecutar(self):
        indice = 0
        try:
            while indice < len(self.cuadruplas):
                self.ejecutadas += 1
                if self.ejecutadas > self.max_instrucciones:
                    raise ErrorMaquina(f"Se superaron {self.max_instrucciones} instrucciones")
                indice = self.paso(indice)
        except ErrorOperacion as error:
            raise ErrorMaquina(error.mensaje) from None
        return self

    def paso(self, indice):
        op, arg1, arg2, destino = self.cuadruplas[indice]
        if op == 'LABEL':
            return indice + 1
        if op == 'GOTO':
            return self.etiquetas[destino]
        if op == 'IF_FALSE':
            return indice + 1 if self.valor(arg1) else self.etiquetas[destino]
        if op == '=':
            self.memoria[destino] = self.valor(arg1)
        elif op in ARITMETICOS:
            self.memoria[destino] = operaciones.aritmetica(op, self.valor(arg1), self.valor(arg2), self.max_digitos)
        elif op in RELACIONALES:
            self.memoria[destino] = operaciones.comparar(op, self.valor(arg1), self.valor(arg2))
        elif op == 'NEG':
            self.memoria[destino] = operaciones.negativo(self.valor(arg1))
        elif op == 'RAIZ':
            self.memoria[destino] = operaciones.raiz(self.valor(arg1))
        elif op == 'PRINT':
            self.salida.append(formatear(self.valor(arg1)))
        elif op == 'PARAM':
            self.parametros.append(self.valor(arg1))
        elif op == 'CALL':
            cantidad = int(arg2)
            corte = len(self.parametros) - cantidad
            argumentos, self.parametros = self.parametros[corte:], self.parametros[:corte]
            self.registros.append(operaciones.validar_registro(argumentos))
        return indice + 1
