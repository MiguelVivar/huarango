"""Vista de consola: la misma respuesta del compilador, impresa como los scripts de clase (Sesiones 8-12)."""
from huarango.modelos.intermedio import tabla_cuadruplas


def titulo(lineas, texto, caracter='=', ancho=76):
    lineas += ['', caracter * ancho, texto, caracter * ancho]


def tabla(filas, columnas):
    """columnas: [(encabezado, clave, ancho)]"""
    ancho = sum(c[2] for c in columnas)
    lineas = ['-' * ancho, ''.join(f"{c[0]:<{c[2]}}" for c in columnas), '-' * ancho]
    for fila in filas:
        lineas.append(''.join(f"{str(fila.get(c[1], '')):<{c[2]}}"[:c[2]].ljust(c[2]) for c in columnas))
    return lineas


def diagnostico(d):
    return f"  [{d['categoria']}] línea {d['linea']}, columna {d['columna']}: {d['mensaje']}"


def texto(respuesta, codigo):
    lineas = ['CODIGO FUENTE:', codigo.rstrip()]

    if respuesta['arbol_texto']:
        titulo(lineas, 'ARBOL AST:')
        lineas.append(respuesta['arbol_texto'])

    semantico = respuesta['semantico']
    if semantico:
        titulo(lineas, 'ETAPA 1. ANALISIS SEMANTICO')
        lineas.append(semantico['arbol_anotado'])
        lineas += ['', 'TABLA DE SIMBOLOS']
        lineas += tabla(semantico['simbolos'], [
            ('NOMBRE', 'nombre', 14), ('TIPO', 'tipo', 10), ('LINEA', 'linea', 7), ('ASIGNA.', 'asignaciones', 9),
            ('USOS', 'usos', 6), ('ESTADO', 'estado', 14)])
        lineas += ['', f"ERRORES SEMANTICOS: {len(semantico['errores'])}"]
        lineas += [diagnostico(d) for d in semantico['errores']]
        lineas += [f"ADVERTENCIAS: {len(semantico['advertencias'])}"]
        lineas += [diagnostico(d) for d in semantico['advertencias']]

    intermedio = respuesta['intermedio']
    if intermedio:
        titulo(lineas, 'ETAPA 2. CODIGO INTERMEDIO - TRES DIRECCIONES (TAC)')
        lineas += intermedio['tac']
        lineas.append('')
        lineas += tabla_cuadruplas([tuple(c) for c in intermedio['cuadruplas']])

    optimizacion = respuesta['optimizacion']
    if optimizacion:
        titulo(lineas, 'ETAPA 3. INICIANDO OPTIMIZACION DEL CODIGO TAC')
        for etapa in optimizacion['etapas']:
            lineas += ['', f"[OK] {etapa['tecnica']} (ronda {etapa['ronda']}): {len(etapa['cambios'])} cambio(s), "
                           f"quedan {len(etapa['cuadruplas'])} cuádruplas"]
            for cambio in etapa['cambios']:
                despues = f" → {cambio['despues']}" if cambio['despues'] else ''
                lineas.append(f"     {cambio['accion']:<20} {cambio['antes']}{despues}   ({cambio['regla']})")
        lineas += ['', 'OPTIMIZACION FINALIZADA', '']
        lineas += tabla_cuadruplas([tuple(c) for c in optimizacion['cuadruplas']],
                                   'REPRESENTACION INTERMEDIA - CUADRUPLAS OPTIMIZADAS')

        resumen = optimizacion['resumen']
        titulo(lineas, 'ETAPA 4. COMPARACION DE LA REPRESENTACION INTERMEDIA')
        filas = [
            ('Número de cuádruplas originales', resumen['originales']),
            ('Número de cuádruplas optimizadas', resumen['optimizadas']),
            ('Cantidad de instrucciones eliminadas', resumen['eliminadas']),
            ('Cantidad de operaciones simplificadas', resumen['simplificadas']),
            ('Porcentaje de reducción de instrucciones', f"{resumen['porcentaje_reduccion']} %"),
        ]
        comparacion = respuesta['comparacion']
        if comparacion:
            filas += [
                ('Instrucciones ejecutadas (original)', comparacion['original']['instrucciones_ejecutadas']),
                ('Instrucciones ejecutadas (optimizado)', comparacion['optimizado']['instrucciones_ejecutadas']),
                ('Mismo resultado observable', 'Sí' if comparacion['iguales'] else 'No'),
            ]
        lineas += [f"{nombre:<46}{valor}" for nombre, valor in filas]
        lineas.append(f"Porcentaje de reducción = (({resumen['originales']} - {resumen['optimizadas']}) / "
                      f"{resumen['originales']}) × 100 = {resumen['porcentaje_reduccion']} %")

    bytecode = respuesta['bytecode']
    if bytecode:
        titulo(lineas, 'ETAPA 5. GENERACION DE PYTHON BYTECODE')
        lineas += ['CODIGO PYTHON GENERADO DESDE LAS CUADRUPLAS OPTIMIZADAS:', '-' * 58, bytecode['codigo_python']]
        lineas += ['PYTHON BYTECODE - DESENSAMBLADO', '=' * 72,
                   f"Las instrucciones pueden variar segun la version de Python ({bytecode['version_python']}).",
                   '-' * 72, bytecode['desensamblado']]
        lineas += ['INSTRUCCIONES BYTECODE (FORMATO ESTRUCTURADO)']
        filas = [{**i, 'argumento': '-' if i['argumento'] is None else i['argumento'], 'detalle': i['detalle'] or '-'}
                 for i in bytecode['instrucciones']]
        lineas += tabla(filas, [('OFFSET', 'offset', 10), ('OPCODE', 'opcode', 30), ('ARGUMENTO', 'argumento', 12),
                                ('DETALLE', 'detalle', 30)])

    comparacion = respuesta['comparacion']
    if comparacion:
        titulo(lineas, 'RESULTADO DE EJECUTAR EL OBJETO DE CODIGO', '-', 58)
        lineas += [f"salida: {linea}" for linea in comparacion['bytecode']['salida']]
        lineas += [f"{nombre} = {dato['valor']!r}" for nombre, dato in comparacion['bytecode']['variables'].items()]
        lineas += ['', 'COMPARACION DE RESULTADOS',
                   f"  Programa original (intérprete del AST): {comparacion['interprete']['salida']}",
                   f"  Cuádruplas originales:                  {comparacion['original']['salida']}",
                   f"  Cuádruplas optimizadas:                 {comparacion['optimizado']['salida']}",
                   f"  Bytecode de las optimizadas:            {comparacion['bytecode']['salida']}",
                   f"  ¿Mismo resultado observable?            {'Sí' if comparacion['iguales'] else 'No'}"]

    if respuesta['diagnosticos']:
        titulo(lineas, f"LA COMPILACION SE DETUVO EN LA FASE: {respuesta['etapa'].upper()}")
        lineas += [diagnostico(d) for d in respuesta['diagnosticos']]
    return '\n'.join(lineas) + '\n'
