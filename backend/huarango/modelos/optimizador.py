"""Optimización de código intermedio (Sesiones 11 y 12): recibe las cuádruplas y devuelve otras nuevas.

Es la clase OptimizadorTAC de clase con tres cambios que exige la guía del 2.º parcial:
cada técnica es una pasada propia (para mostrar las cuádruplas después de cada una), la
simplificación algebraica respeta el tipo del resultado y el código muerto incluye variables.
"""
import json
import math
import re

from huarango.modelos import operaciones
from huarango.modelos.intermedio import ARITMETICOS, RELACIONALES, UNARIOS, constante, instruccion_tac

CALCULOS = ARITMETICOS + RELACIONALES
SALTOS = ('GOTO', 'IF_FALSE')
MAX_RONDAS = 10

# Una operación sin salida todavía puede fallar: DCE exige demostrar que es segura.
# Las asignaciones constantes se pueden borrar; las lecturas deben estar inicializadas.

TECNICAS = {
    'plegado': 'A. Plegado de constantes',
    'propagacion': 'B. Propagación de constantes',
    'algebraica': 'C. Simplificación algebraica',
    'muerto': 'D. Eliminación de código muerto',
    'saltos': 'E.1 Código inalcanzable: saltos con condición constante',
    'inalcanzable': 'E.2 Eliminación de código inalcanzable',
}


class OptimizadorTAC:

    def __init__(self, cuadruplas, tipos=None):
        # Copia independiente de la representacion intermedia
        self.codigo_original = list(cuadruplas)
        self.codigo_optimizado = []

        # Tabla de constantes conocidas y de copias (x = y) dentro del bloque basico
        self.constantes = {}
        self.copias = {}

        # Tipo de cada variable y temporal (del análisis semántico), para no cambiar 7.0 por 7
        self.tipos = dict(tipos or {})

        # Evidencia: las cuádruplas después de cada técnica y lo que cambió en ella
        self.etapas = []
        self.cambios = []
        self.acotados = self.inferir_acotados()

    def valor_acotado(self, operando, nombres):
        es_constante, valor = self.obtener_constante(operando)
        if not es_constante:
            return operando in nombres
        if isinstance(valor, (bool, str)):
            return False
        try:
            operaciones.validar_tamano(valor)
        except operaciones.ErrorOperacion:
            return False
        return not isinstance(valor, float) or math.isfinite(valor)

    def inferir_acotados(self):
        """Descarta nombres con alguna definición que no garantice el límite numérico."""
        definiciones = [c for c in self.codigo_original if c[0] in CALCULOS + UNARIOS + ('=',)]
        candidatos = {c[3] for c in definiciones}
        while True:
            seguros = set(candidatos)
            for op, a, b, destino in definiciones:
                if op in ('+', '-', '*'):
                    continue  # Si terminó, aritmetica comprobó el tamaño del resultado.
                if op in ('=', 'NEG') and self.valor_acotado(a, candidatos):
                    continue
                if op in CALCULOS + UNARIOS:
                    valido, valor = self.plegar(op, a, b)
                    if valido and self.valor_acotado(self.formatear_constante(valor), set()):
                        continue
                seguros.discard(destino)
            if seguros == candidatos:
                return seguros
            candidatos = seguros

    # PRIMERO IDENTIFICA VARIABLES TEMPORALES Y NOMBRES

    def es_temporal(self, nombre):
        """Identifica temporales generados como t1, t2, t3..."""
        return bool(re.fullmatch(r't\d+', str(nombre)))

    def es_nombre(self, valor):
        return bool(re.fullmatch(r'[a-zA-Z_][a-zA-Z_0-9]*', str(valor))) and valor not in ('True', 'False')

    # SEGUNDO IDENTIFICA CONSTANTES NUMERICAS, CADENAS Y BOOLEANAS

    def obtener_constante(self, valor):
        if not isinstance(valor, str) or valor == '':
            return False, None
        if valor in ('True', 'False'):
            return True, valor == 'True'
        if valor.startswith('"'):
            return True, json.loads(valor)
        if re.fullmatch(r'-?\d+', valor):
            return True, int(valor)
        if re.fullmatch(r'-?\d+\.\d+(?:e[+-]?\d+)?|-?\d+(?:\.\d+)?e[+-]?\d+', valor):
            return True, float(valor)
        return False, None

    def formatear_constante(self, valor):
        if isinstance(valor, bool):
            return repr(valor)
        return constante(valor)

    def tipo_operando(self, operando):
        es_constante, valor = self.obtener_constante(operando)
        if es_constante and not isinstance(valor, bool):
            return operaciones.tipo_de(valor)
        return self.tipos.get(operando)

    # TERCERO HACE PROPAGACION DE CONSTANTES

    def resolver_operando(self, operando):
        # Si el operando es una variable con valor conocido,
        # se sustituye por su constante correspondiente.
        if operando in self.constantes:
            return self.formatear_constante(self.constantes[operando])
        # Propagación de copias: tras x = y, se usa y en lugar de x.
        if operando in self.copias:
            return self.copias[operando]
        return operando

    def olvidar(self, destino):
        """destino recibe un valor nuevo: deja de ser constante y de ser copia de otro (o tener copias)."""
        self.constantes.pop(destino, None)
        self.copias.pop(destino, None)
        for copia in [c for c, original in self.copias.items() if original == destino]:
            del self.copias[copia]

    def nuevo_bloque(self):
        self.constantes.clear()
        self.copias.clear()

    # CUARTO EL PLEGADO DE CONSTANTES (con la misma aritmética que el intérprete)

    def evaluar_operacion(self, operador, izquierda, derecha=None):
        if isinstance(izquierda, bool) or isinstance(derecha, bool):
            return False, None
        try:
            if operador == 'NEG':
                resultado = operaciones.negativo(izquierda)
            elif operador == 'RAIZ':
                resultado = operaciones.raiz(izquierda)
            elif operador in RELACIONALES:
                resultado = operaciones.comparar(operador, izquierda, derecha)
            else:
                resultado = operaciones.aritmetica(operador, izquierda, derecha)
        except (operaciones.ErrorOperacion, OverflowError):
            # No se realiza el plegado si la operacion no es segura: el error debe ocurrir al ejecutar.
            return False, None
        if isinstance(resultado, float) and not math.isfinite(resultado):
            return False, None
        return True, resultado

    def plegar(self, op, arg1, arg2):
        """Calcula la cuádrupla si todos sus operandos son constantes."""
        es_izq, valor_izq = self.obtener_constante(arg1)
        if op in UNARIOS:
            return self.evaluar_operacion(op, valor_izq) if es_izq else (False, None)
        es_der, valor_der = self.obtener_constante(arg2)
        if es_izq and es_der:
            return self.evaluar_operacion(op, valor_izq, valor_der)
        return False, None

    # QUINTO SIMPLIFICACION DE INSTRUCCIONES (solo si el resultado conserva su tipo)

    def simplificar_operacion(self, operador, izquierda, derecha):
        tipo_izq = self.tipo_operando(izquierda)
        tipo_der = self.tipo_operando(derecha)

        def es(valor, numero):
            es_constante, constante_valor = self.obtener_constante(valor)
            return es_constante and not isinstance(constante_valor, bool) and constante_valor == numero

        def conserva(tipo_x, tipo_constante):
            # x * 1 y x - 0 dan el mismo valor y tipo que x salvo que la constante sea decimal y x entero
            return tipo_x in ('entero', 'decimal', 'numero') and (tipo_constante == 'entero' or tipo_x == 'decimal')

        # x + 0 = x (solo enteros: en decimales -0.0 + 0 da 0.0)
        if operador == '+' and es(derecha, 0) and tipo_izq == tipo_der == 'entero':
            return izquierda, 'x + 0 → x'
        if operador == '+' and es(izquierda, 0) and tipo_izq == tipo_der == 'entero':
            return derecha, '0 + x → x'

        # x - 0 = x
        if operador == '-' and es(derecha, 0) and tipo_izq == tipo_der == 'entero':
            return izquierda, 'x - 0 → x'

        # x * 1 = x
        if operador == '*' and es(derecha, 1) and conserva(tipo_izq, tipo_der):
            return izquierda, 'x * 1 → x'
        if operador == '*' and es(izquierda, 1) and conserva(tipo_der, tipo_izq):
            return derecha, '1 * x → x'

        # x * 0 = 0 (solo enteros: en decimales -2.5 * 0 da -0.0)
        if operador == '*' and es(derecha, 0) and tipo_izq == tipo_der == 'entero':
            return '0', 'x * 0 → 0'
        if operador == '*' and es(izquierda, 0) and tipo_izq == tipo_der == 'entero':
            return '0', '0 * x → 0'

        # x / 1 = x (solo si x ya es decimal: 7 / 1 da 7.0)
        if operador == '/' and es(derecha, 1) and tipo_izq == 'decimal':
            return izquierda, 'x / 1 → x'

        return None

    # EVIDENCIA DE CADA TECNICA

    def anotar(self, accion, antes, despues=None, regla=''):
        self.cambios.append({
            'accion': accion,
            'antes': instruccion_tac(antes),
            'despues': instruccion_tac(despues) if despues is not None else None,
            'regla': regla,
        })

    def registrar_etapa(self, clave, ronda, codigo):
        self.etapas.append({
            'clave': clave,
            'tecnica': TECNICAS[clave],
            'ronda': ronda,
            'cuadruplas': list(codigo),
            'cambios': self.cambios,
        })
        self.cambios = []

    # A. PLEGADO DE CONSTANTES: operaciones cuyos operandos ya son constantes

    def plegar_constantes(self, codigo):
        resultado = []
        for instruccion in codigo:
            op, arg1, arg2, destino = instruccion
            if op in CALCULOS + UNARIOS:
                valido, valor = self.plegar(op, arg1, arg2)
                if valido:
                    nueva = ('=', self.formatear_constante(valor), '', destino)
                    self.anotar('plegada', instruccion, nueva, 'sus operandos ya son constantes')
                    resultado.append(nueva)
                    continue
            resultado.append(instruccion)
        return resultado

    # B. PROPAGACION DE CONSTANTES (por bloque basico) y el plegado que habilita

    def propagar_constantes(self, codigo):
        self.nuevo_bloque()
        resultado = []

        for instruccion in codigo:
            op, arg1, arg2, destino = instruccion

            # Los bloques basicos comienzan en una etiqueta.
            # Se reinicia el conocimiento de constantes para
            # evitar propagaciones inseguras entre ramas.
            if op == 'LABEL':
                self.nuevo_bloque()
                resultado.append(instruccion)
                continue

            if op in ('IF_FALSE', 'PRINT', 'PARAM'):
                nueva = (op, self.resolver_operando(arg1), arg2, destino)
                if nueva != instruccion:
                    self.anotar('propagada', instruccion, nueva, f"{arg1} = {nueva[1]}")
                resultado.append(nueva)
                if op == 'IF_FALSE':
                    self.nuevo_bloque()
                continue

            if op == 'GOTO':
                resultado.append(instruccion)
                self.nuevo_bloque()
                continue

            if op in CALCULOS + UNARIOS:
                izquierda = self.resolver_operando(arg1)
                derecha = self.resolver_operando(arg2) if op in CALCULOS else arg2
                propagada = (op, izquierda, derecha, destino)
                self.olvidar(destino)
                valido, valor = self.plegar(op, izquierda, derecha)
                if valido:
                    nueva = ('=', self.formatear_constante(valor), '', destino)
                    self.anotar('propagada y plegada', instruccion, nueva, 'se sustituyen los valores conocidos')
                    resultado.append(nueva)
                    self.constantes[destino] = valor
                    continue
                if propagada != instruccion:
                    self.anotar('propagada', instruccion, propagada, 'se sustituyen los valores conocidos')
                resultado.append(propagada)
                continue

            # INSTRUCCIONES DE ASIGNACION
            if op == '=':
                valor = self.resolver_operando(arg1)
                nueva = ('=', valor, '', destino)
                if nueva != instruccion:
                    self.anotar('propagada', instruccion, nueva, f"{arg1} = {valor}")
                resultado.append(nueva)
                self.olvidar(destino)
                es_constante, constante_valor = self.obtener_constante(valor)
                if es_constante:
                    self.constantes[destino] = constante_valor
                elif self.es_nombre(valor) and valor != destino:
                    self.copias[destino] = valor
                continue

            # Cualquier otra instruccion (CALL) se conserva.
            resultado.append(instruccion)

        return resultado

    # C. SIMPLIFICACION ALGEBRAICA

    def simplificar_algebraica(self, codigo):
        resultado = []
        definidas = set()
        for instruccion in codigo:
            op, arg1, arg2, destino = instruccion
            if op in ARITMETICOS:
                simplificado = self.simplificar_operacion(op, arg1, arg2)
                if simplificado is not None:
                    valor, regla = simplificado
                    # Identidades como x * 1 también eliminan la comprobación de tamaño.
                    if op in ('+', '-', '*') and valor != '0' and not self.valor_acotado(valor, self.acotados):
                        resultado.append(instruccion)
                        self.actualizar_definidas(definidas, instruccion)
                        continue
                    # x * 0 elimina la lectura de x: no puede ocultar un uso sin valor.
                    if valor == '0' and any(self.es_nombre(a) and a not in definidas for a in (arg1, arg2)):
                        resultado.append(instruccion)
                        self.actualizar_definidas(definidas, instruccion)
                        continue
                    nueva = ('=', valor, '', destino)
                    self.anotar('simplificada', instruccion, nueva, regla)
                    resultado.append(nueva)
                    self.actualizar_definidas(definidas, nueva)
                    continue
            resultado.append(instruccion)
            self.actualizar_definidas(definidas, instruccion)
        return resultado

    # E. OPTIMIZACION DE SALTOS Y CODIGO INALCANZABLE

    def simplificar_saltos_constantes(self, codigo):
        resultado = []
        for instruccion in codigo:
            op, arg1, arg2, destino = instruccion
            if op == 'IF_FALSE':
                es_constante, valor = self.obtener_constante(arg1)
                if es_constante and isinstance(valor, bool):
                    # Si la condicion es verdadera,
                    # el salto IF_FALSE nunca se ejecuta.
                    if valor is True:
                        self.anotar('eliminada', instruccion, regla='la condición siempre es verdadera')
                        continue
                    # Si es falsa, se transforma en GOTO.
                    nueva = ('GOTO', '', '', destino)
                    self.anotar('simplificada', instruccion, nueva, 'la condición siempre es falsa')
                    resultado.append(nueva)
                    continue
            resultado.append(instruccion)
        return resultado

    def eliminar_codigo_inalcanzable(self, codigo):
        etiquetas = {}
        # Identificar la posicion de cada etiqueta.
        for indice, (op, _arg1, _arg2, destino) in enumerate(codigo):
            if op == 'LABEL':
                etiquetas[destino] = indice

        # Recorrer el flujo de control desde la primera instruccion.
        pendientes = [0] if codigo else []
        alcanzables = set()
        while pendientes:
            indice = pendientes.pop()
            if indice < 0 or indice >= len(codigo) or indice in alcanzables:
                continue
            alcanzables.add(indice)
            op, _arg1, _arg2, destino = codigo[indice]
            # Salto incondicional: solo se visita su destino.
            if op == 'GOTO':
                if destino in etiquetas:
                    pendientes.append(etiquetas[destino])
            # Salto condicional: se visitan ambos caminos.
            elif op == 'IF_FALSE':
                if destino in etiquetas:
                    pendientes.append(etiquetas[destino])
                pendientes.append(indice + 1)
            # Las demas instrucciones continúan secuencialmente.
            else:
                pendientes.append(indice + 1)

        # Conservar exclusivamente instrucciones alcanzables.
        resultado = []
        for indice, instruccion in enumerate(codigo):
            if indice in alcanzables:
                resultado.append(instruccion)
            else:
                self.anotar('eliminada', instruccion, regla='ningún camino llega a esta instrucción')
        return self.eliminar_saltos_redundantes(resultado)

    def eliminar_saltos_redundantes(self, codigo):
        # Un salto a la etiqueta que viene justo después no cambia el flujo; una etiqueta sin saltos sobra.
        resultado = []
        for indice, instruccion in enumerate(codigo):
            op, _arg1, _arg2, destino = instruccion
            if op == 'GOTO' and destino in etiquetas_siguientes(codigo, indice):
                self.anotar('eliminada', instruccion, regla=f"salta a {destino}, que es la instrucción siguiente")
                continue
            resultado.append(instruccion)
        usadas = {destino for op, _a1, _a2, destino in resultado if op in SALTOS}
        limpio = []
        for instruccion in resultado:
            if instruccion[0] == 'LABEL' and instruccion[3] not in usadas:
                self.anotar('eliminada', instruccion, regla='ningún salto usa esta etiqueta')
                continue
            limpio.append(instruccion)
        return limpio

    # D. ELIMINACION DE CODIGO MUERTO (DCE)

    def eliminar_codigo_muerto(self, codigo):
        codigo = list(codigo)
        cambio = True
        # Se repite el proceso porque eliminar una instruccion puede dejar otras instrucciones sin utilidad.
        while cambio:
            cambio = False
            # Contabilizar los usos de cada temporal y de cada variable
            usos = {}
            for op, arg1, arg2, _destino in codigo:
                operandos = []
                if op in CALCULOS:
                    operandos = [arg1, arg2]
                elif op in UNARIOS or op in ('=', 'IF_FALSE', 'PRINT', 'PARAM'):
                    operandos = [arg1]
                for operando in operandos:
                    if self.es_nombre(operando):
                        usos[operando] = usos.get(operando, 0) + 1

            # Eliminar instrucciones cuyo resultado nadie usa
            nuevo_codigo = []
            definidas = set()
            for instruccion in codigo:
                op, arg1, arg2, destino = instruccion
                sin_uso = self.es_nombre(destino) and usos.get(destino, 0) == 0
                # Solo borrar cuando la evaluación no puede producir errores observables.
                segura = (op == '=' and (self.obtener_constante(arg1)[0] or arg1 in definidas))
                if op in CALCULOS + UNARIOS:
                    segura = self.plegar(op, arg1, arg2)[0]
                if sin_uso and segura:
                    tipo = 'el temporal' if self.es_temporal(destino) else 'la variable'
                    self.anotar('eliminada', instruccion, regla=f"{tipo} {destino} nunca se usa")
                    cambio = True
                    continue
                nuevo_codigo.append(instruccion)
                self.actualizar_definidas(definidas, instruccion)
            codigo = nuevo_codigo
        return codigo

    def actualizar_definidas(self, definidas, instruccion):
        """En el camino normal, toda lectura previa tuvo que obtener un valor."""
        op, arg1, arg2, destino = instruccion
        if op in ('LABEL', 'GOTO'):
            definidas.clear()
            return
        operandos = []
        if op in CALCULOS:
            operandos = [arg1, arg2]
        elif op in UNARIOS + ('=', 'PRINT', 'PARAM', 'IF_FALSE'):
            operandos = [arg1]
        definidas.update(a for a in operandos if self.es_nombre(a))
        if op in CALCULOS + UNARIOS + ('=',):
            definidas.add(destino)

    # ORQUESTA TODAS LAS TECNICAS

    def optimizar(self):
        # A se aplica sobre el código original; las demás se repiten hasta que ninguna cambie nada.
        codigo = self.plegar_constantes(self.codigo_original)
        self.registrar_etapa('plegado', 1, codigo)
        ronda = 1
        while True:
            anterior = codigo
            for clave, tecnica in (
                ('propagacion', self.propagar_constantes),
                ('algebraica', self.simplificar_algebraica),
                ('muerto', self.eliminar_codigo_muerto),
                ('saltos', self.simplificar_saltos_constantes),
                ('inalcanzable', self.eliminar_codigo_inalcanzable),
            ):
                codigo = tecnica(codigo)
                if ronda == 1 or self.cambios:
                    self.registrar_etapa(clave, ronda, codigo)
                self.cambios = []
            if codigo == anterior or ronda == MAX_RONDAS:
                break
            ronda += 1
        self.rondas = ronda
        self.codigo_optimizado = codigo
        return self.codigo_optimizado

    def comparacion(self):
        """La tabla de la Etapa 4: cuántas cuádruplas había, cuántas quedan y qué hizo cada técnica."""
        originales = len(self.codigo_original)
        optimizadas = len(self.codigo_optimizado)
        acciones = {}
        for etapa in self.etapas:
            for cambio in etapa['cambios']:
                acciones[cambio['accion']] = acciones.get(cambio['accion'], 0) + 1
        por_tecnica = {}
        for etapa in self.etapas:
            fila = por_tecnica.setdefault(etapa['clave'], {'tecnica': etapa['tecnica'], 'cambios': 0, 'eliminadas': 0})
            fila['cambios'] += len(etapa['cambios'])
            fila['eliminadas'] += sum(1 for cambio in etapa['cambios'] if cambio['accion'] == 'eliminada')
        plegadas = acciones.get('plegada', 0) + acciones.get('propagada y plegada', 0)
        simplificadas = plegadas + acciones.get('simplificada', 0)
        reduccion = round((originales - optimizadas) / originales * 100, 2) if originales else 0.0
        return {
            'originales': originales,
            'optimizadas': optimizadas,
            'eliminadas': originales - optimizadas,
            'simplificadas': simplificadas,
            'plegadas': plegadas,
            'propagaciones': acciones.get('propagada', 0) + acciones.get('propagada y plegada', 0),
            'simplificaciones_algebraicas': sum(
                len(etapa['cambios']) for etapa in self.etapas if etapa['clave'] == 'algebraica'),
            'simplificaciones_saltos': sum(
                c['accion'] == 'simplificada' for e in self.etapas if e['clave'] == 'saltos' for c in e['cambios']),
            'porcentaje_reduccion': reduccion,
            'rondas': self.rondas,
            'por_tecnica': list(por_tecnica.values()),
        }


def etiquetas_siguientes(codigo, indice):
    """Las etiquetas que hay entre la instrucción `indice` y la siguiente instrucción real."""
    etiquetas = set()
    for op, _arg1, _arg2, destino in codigo[indice + 1:]:
        if op != 'LABEL':
            break
        etiquetas.add(destino)
    return etiquetas
