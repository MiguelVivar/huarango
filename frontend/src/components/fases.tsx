"use client";

import { Vacio } from "@/components/resultados";
import { formatearValor, type Cuadrupla, type Diagnostico, type Respuesta } from "@/lib/api";

// Las vistas de las etapas del 2.º parcial: semántico, código intermedio, optimización, comparación y bytecode.

const CABECERA =
  "etiqueta sticky top-0 z-10 border-b-2 border-papel bg-tinta pt-1 pb-2 pr-3 text-left text-[0.8125rem] text-humo-claro";
const CELDA = "border-b border-tinta-3 py-1.5 pr-3 align-top";

function Titulo({ children, detalle }: { children: React.ReactNode; detalle?: React.ReactNode }) {
  return (
    <h3 className="etiqueta mb-2 mt-5 flex flex-wrap items-baseline gap-x-3 text-[0.8125rem] text-papel first:mt-0">
      {children}
      {detalle && <span className="font-normal normal-case tracking-normal text-humo-claro">{detalle}</span>}
    </h3>
  );
}

function Codigo({ children, etiqueta }: { children: string; etiqueta: string }) {
  return (
    <pre
      aria-label={etiqueta}
      className="overflow-x-auto border border-tinta-3 bg-tinta-2 px-4 py-3 font-codigo text-[0.8125rem] leading-relaxed text-papel"
    >
      {children}
    </pre>
  );
}

function Pendiente({ respuesta, fase }: { respuesta: Respuesta | null; fase: string }) {
  if (!respuesta) return <Vacio>Ejecuta el programa para ver {fase}.</Vacio>;
  return (
    <Vacio>
      La compilación se detuvo en la etapa {respuesta.etapa}: corrige primero los problemas de esa etapa para ver {fase}.
    </Vacio>
  );
}

/** Tabla de cuádruplas con la estructura de la guía: operador, argumento 1, argumento 2 y destino. */
export function TablaCuadruplas({ cuadruplas, titulo }: { cuadruplas: Cuadrupla[]; titulo: string }) {
  return (
    <table aria-label={titulo} className="w-full border-separate border-spacing-0 font-codigo text-[0.8125rem]">
      <thead>
        <tr>
          {["N°", "Operador", "Argumento 1", "Argumento 2", "Destino"].map((c) => (
            <th key={c} className={CABECERA}>
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {cuadruplas.map(([op, a1, a2, destino], i) => (
          <tr key={i}>
            <td className={`${CELDA} text-humo-claro`}>{i + 1}</td>
            <td className={`${CELDA} font-bold ${op === "LABEL" || op === "GOTO" || op === "IF_FALSE" ? "text-amarillo" : op === "PRINT" || op === "PARAM" || op === "CALL" ? "text-verde" : "text-fucsia"}`}>
              {op}
            </td>
            <td className={`${CELDA} ${a1.startsWith('"') ? "text-naranja" : "text-papel"}`}>{a1 || "—"}</td>
            <td className={`${CELDA} text-papel`}>{a2 || "—"}</td>
            <td className={`${CELDA} ${/^t\d+$/.test(destino) ? "text-celeste" : "text-papel"}`}>{destino || "—"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ListaDiagnosticos({ lista, tipo, alSaltar }: { lista: Diagnostico[]; tipo: "error" | "advertencia"; alSaltar?: (linea: number, columna?: number) => void }) {
  if (lista.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1">
      {lista.map((d, i) => (
        <li key={i}>
          <button
            type="button"
            onClick={() => d.linea && alSaltar?.(d.linea, d.columna ?? 1)}
            className="flex w-full items-start gap-3 bg-tinta-2 px-3 py-1.5 text-left text-[0.8125rem] hover:bg-tinta-3"
          >
            <span className={`etiqueta shrink-0 px-1.5 text-[0.6875rem] text-tinta ${tipo === "error" ? "bg-fucsia" : "bg-amarillo"}`}>
              {tipo}
            </span>
            <span className="min-w-0 flex-1 text-papel">{d.mensaje}</span>
            <span className="shrink-0 font-codigo text-humo-claro">
              [Ln {d.linea}, Col {d.columna}]
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

// ETAPA 1
export function Semantico({ respuesta, alSaltar }: { respuesta: Respuesta | null; alSaltar?: (linea: number, columna?: number) => void }) {
  const semantico = respuesta?.semantico;
  if (!semantico) return <Pendiente respuesta={respuesta} fase="el análisis semántico" />;
  const ESTADO: Record<string, string> = { correcta: "text-verde", "sin uso": "text-amarillo", "no declarada": "text-fucsia" };
  return (
    <div>
      <Titulo detalle={`${semantico.errores.length} errores · ${semantico.advertencias.length} advertencias`}>Análisis semántico</Titulo>
      <div className="flex flex-col gap-1">
        <ListaDiagnosticos lista={semantico.errores} tipo="error" alSaltar={alSaltar} />
        <ListaDiagnosticos lista={semantico.advertencias} tipo="advertencia" alSaltar={alSaltar} />
        {semantico.errores.length === 0 && semantico.advertencias.length === 0 && (
          <p className="text-[0.8125rem] text-verde">Sin errores semánticos: tipos, variables y condiciones son coherentes.</p>
        )}
      </div>
      <Titulo detalle="la primera asignación declara la variable y fija su tipo">Tabla de símbolos</Titulo>
      <table aria-label="Tabla de símbolos semántica" className="w-full border-separate border-spacing-0 font-codigo text-[0.8125rem]">
        <thead>
          <tr>
            {["Identificador", "Categoría", "Tipo", "Declarada", "Asignaciones", "Usos", "Líneas de uso", "Estado"].map((c) => (
              <th key={c} className={CABECERA}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {semantico.simbolos.map((s) => (
            <tr key={s.nombre}>
              <td className={`${CELDA} font-bold text-papel`}>{s.nombre}</td>
              <td className={`${CELDA} text-humo-claro`}>{s.categoria}</td>
              <td className={`${CELDA} ${s.tipo === "cadena" ? "text-naranja" : "text-celeste"}`}>{s.tipo}</td>
              <td className={`${CELDA} text-humo-claro`}>
                {s.linea}:{s.columna}
              </td>
              <td className={`${CELDA} text-right text-papel`}>{s.asignaciones}</td>
              <td className={`${CELDA} text-right text-papel`}>{s.usos}</td>
              <td className={`${CELDA} text-papel`}>{s.lineas_uso.join(", ") || "—"}</td>
              <td className={`${CELDA} ${ESTADO[s.estado] ?? "text-papel"}`}>{s.estado}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Titulo detalle="cada expresión con el tipo que le asignó el análisis">AST anotado</Titulo>
      <Codigo etiqueta="AST anotado">{semantico.arbol_anotado}</Codigo>
    </div>
  );
}

// ETAPA 2
export function Intermedio({ respuesta }: { respuesta: Respuesta | null }) {
  const intermedio = respuesta?.intermedio;
  if (!intermedio) return <Pendiente respuesta={respuesta} fase="el código de tres direcciones" />;
  return (
    <div>
      <Titulo
        detalle={`${intermedio.cuadruplas.length} cuádruplas · temporales ${intermedio.temporales.join(", ") || "—"} · etiquetas ${intermedio.etiquetas.join(", ") || "—"}`}
      >
        Representación intermedia
      </Titulo>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>
          <Titulo>Código de tres direcciones</Titulo>
          <Codigo etiqueta="Código de tres direcciones">{intermedio.tac.join("\n")}</Codigo>
        </div>
        <div>
          <Titulo>Cuádruplas</Titulo>
          <TablaCuadruplas cuadruplas={intermedio.cuadruplas} titulo="Cuádruplas originales" />
        </div>
      </div>
    </div>
  );
}

// ETAPA 3
export function Optimizacion({ respuesta }: { respuesta: Respuesta | null }) {
  const optimizacion = respuesta?.optimizacion;
  if (!optimizacion || !respuesta?.intermedio) return <Pendiente respuesta={respuesta} fase="la optimización" />;
  const { resumen } = optimizacion;
  return (
    <div>
      <Titulo detalle={`${resumen.originales} → ${resumen.optimizadas} cuádruplas · ${resumen.rondas} ronda(s) hasta que ninguna técnica cambia nada`}>
        Optimización de código
      </Titulo>
      <details className="mb-2 border border-tinta-3">
        <summary className="cursor-pointer bg-tinta-2 px-3 py-2 text-[0.8125rem] text-papel">Cuádruplas originales ({respuesta.intermedio.cuadruplas.length})</summary>
        <div className="px-3 pb-3">
          <TablaCuadruplas cuadruplas={respuesta.intermedio.cuadruplas} titulo="Cuádruplas originales" />
        </div>
      </details>
      {optimizacion.etapas.map((etapa, i) => (
        <details key={i} open={etapa.cambios.length > 0} className="mb-2 border border-tinta-3">
          <summary className="cursor-pointer bg-tinta-2 px-3 py-2 text-[0.8125rem] text-papel">
            <span className="font-bold">{etapa.tecnica}</span>
            <span className="text-humo-claro">
              {" "}
              · ronda {etapa.ronda} · {etapa.cambios.length} cambio(s) · quedan {etapa.cuadruplas.length} cuádruplas
            </span>
          </summary>
          <div className="grid gap-4 px-3 pb-3 pt-2 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <ul className="flex flex-col gap-1 font-codigo text-[0.8125rem]">
              {etapa.cambios.length === 0 && <li className="text-humo-claro">Esta técnica no encontró nada que cambiar.</li>}
              {etapa.cambios.map((c, j) => (
                <li key={j} className="flex flex-wrap items-baseline gap-x-2">
                  <span className={`etiqueta px-1 text-[0.625rem] text-tinta ${c.accion === "eliminada" ? "bg-fucsia" : c.accion.startsWith("propagada") ? "bg-celeste" : "bg-verde"}`}>
                    {c.accion}
                  </span>
                  <span className={c.accion === "eliminada" ? "text-humo-claro line-through" : "text-papel"}>{c.antes}</span>
                  {c.despues && (
                    <>
                      <span className="text-humo-claro">→</span>
                      <span className="text-amarillo">{c.despues}</span>
                    </>
                  )}
                  <span className="text-[0.75rem] text-humo-claro">({c.regla})</span>
                </li>
              ))}
            </ul>
            <Codigo etiqueta={`Código después de ${etapa.tecnica}`}>{etapa.tac.join("\n") || "(sin instrucciones)"}</Codigo>
          </div>
        </details>
      ))}
      <Titulo>Cuádruplas optimizadas</Titulo>
      <TablaCuadruplas cuadruplas={optimizacion.cuadruplas} titulo="Cuádruplas optimizadas" />
    </div>
  );
}

// ETAPA 4
export function Comparacion({ respuesta }: { respuesta: Respuesta | null }) {
  const optimizacion = respuesta?.optimizacion;
  if (!optimizacion) return <Pendiente respuesta={respuesta} fase="la comparación" />;
  const r = optimizacion.resumen;
  const c = respuesta?.comparacion;
  const filas: [string, string | number][] = [
    ["Número de cuádruplas originales", r.originales],
    ["Número de cuádruplas optimizadas", r.optimizadas],
    ["Cantidad de instrucciones eliminadas", r.eliminadas],
    ["Cantidad de operaciones simplificadas", `${r.simplificadas} (${r.plegadas} plegadas, ${r.simplificaciones_algebraicas} algebraicas, ${r.simplificaciones_saltos} saltos)`],
    ["Propagaciones de constantes y copias", r.propagaciones],
    ["Porcentaje de reducción de instrucciones", `${r.porcentaje_reduccion} %`],
  ];
  if (c) {
    filas.push(["Instrucciones ejecutadas (original → optimizado)", `${c.original.instrucciones_ejecutadas} → ${c.optimizado.instrucciones_ejecutadas} (−${c.porcentaje_ejecucion} %)`]);
  }
  return (
    <div>
      <Titulo>Comparación de la representación intermedia</Titulo>
      <table aria-label="Tabla comparativa" className="w-full max-w-3xl border-separate border-spacing-0 text-[0.875rem]">
        <tbody>
          {filas.map(([nombre, valor]) => (
            <tr key={nombre}>
              <td className={`${CELDA} text-humo-claro`}>{nombre}</td>
              <td className={`${CELDA} text-right font-codigo font-bold text-papel`}>{valor}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 font-codigo text-[0.8125rem] text-humo-claro">
        Porcentaje de reducción = (({r.originales} − {r.optimizadas}) / {r.originales}) × 100 = {r.porcentaje_reduccion} %
      </p>
      <Titulo>Cambios por técnica</Titulo>
      <table className="w-full max-w-3xl border-separate border-spacing-0 text-[0.8125rem]">
        <thead>
          <tr>
            {["Técnica", "Cambios", "Eliminadas"].map((t) => (
              <th key={t} className={CABECERA}>
                {t}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {r.por_tecnica.map((t) => (
            <tr key={t.tecnica}>
              <td className={`${CELDA} text-papel`}>{t.tecnica}</td>
              <td className={`${CELDA} font-codigo text-papel`}>{t.cambios}</td>
              <td className={`${CELDA} font-codigo text-papel`}>{t.eliminadas}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Titulo detalle="el resultado observable es lo que el programa imprime y registra">¿Se conserva el comportamiento?</Titulo>
      {!c ? (
        <Vacio>La comparación de ejecuciones solo se hace cuando el programa original termina sin errores.</Vacio>
      ) : (
        <>
          <p className={`mb-2 inline-block px-3 py-1 font-bold text-tinta ${c.iguales ? "bg-verde" : "bg-fucsia"}`}>
            {c.iguales ? "✓ Mismo resultado observable en las cuatro ejecuciones" : "✗ Las ejecuciones no coinciden"}
          </p>
          <table className="w-full border-separate border-spacing-0 text-[0.8125rem]">
            <thead>
              <tr>
                {["Ejecución", "Salida", "Registros", "Pasos"].map((t) => (
                  <th key={t} className={CABECERA}>
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                ["Programa original (intérprete del AST)", c.interprete.salida, c.interprete.registros.length, "—"],
                ["Cuádruplas originales", c.original.salida, c.original.registros.length, `${c.original.instrucciones_ejecutadas} cuádruplas`],
                ["Cuádruplas optimizadas", c.optimizado.salida, c.optimizado.registros.length, `${c.optimizado.instrucciones_ejecutadas} cuádruplas`],
                ["Python Bytecode de las optimizadas", c.bytecode.salida, c.bytecode.registros.length, `${c.bytecode.lineas_ejecutadas} líneas Python`],
              ].map(([nombre, salida, registros, pasos]) => (
                <tr key={nombre as string}>
                  <td className={`${CELDA} text-papel`}>{nombre}</td>
                  <td className={`${CELDA} font-codigo text-papel`}>{(salida as string[]).join(" · ") || "—"}</td>
                  <td className={`${CELDA} font-codigo text-papel`}>{registros}</td>
                  <td className={`${CELDA} font-codigo text-humo-claro`}>{pasos}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}

// ETAPA 5
export function Bytecode({ respuesta }: { respuesta: Respuesta | null }) {
  const bytecode = respuesta?.bytecode;
  if (!bytecode) return <Pendiente respuesta={respuesta} fase="el Python Bytecode" />;
  const ejecucion = respuesta?.comparacion?.bytecode;
  return (
    <div>
      <Titulo detalle={`generado solo desde las cuádruplas optimizadas · compile() + dis · Python ${bytecode.version_python}`}>
        Python Bytecode
      </Titulo>
      <div className="grid gap-5 xl:grid-cols-2">
        <div>
          <Titulo>Código Python generado</Titulo>
          <Codigo etiqueta="Código Python generado">{bytecode.codigo_python}</Codigo>
          <Titulo detalle="exec() en un espacio de nombres aparte">Resultado de ejecutar el objeto de código</Titulo>
          {!ejecucion ? (
            <Vacio>El bytecode se ejecuta cuando el programa original termina sin errores.</Vacio>
          ) : (
            <div className="font-codigo text-[0.8125rem]">
              {ejecucion.error && <p className="text-fucsia">{ejecucion.error}</p>}
              <p className="text-humo-claro">Salida:</p>
              <Codigo etiqueta="Salida del bytecode">{ejecucion.salida.join("\n") || "(sin salida)"}</Codigo>
              <dl className="mt-2 grid grid-cols-[auto_1fr_auto] gap-x-6">
                {Object.entries(ejecucion.variables).map(([nombre, { tipo, valor }]) => (
                  <div key={nombre} className="col-span-3 grid grid-cols-subgrid border-b border-tinta-3 py-1">
                    <dt className={/^t\d+$/.test(nombre) ? "text-celeste" : "text-papel"}>{nombre}</dt>
                    <dd className="text-papel">{formatearValor(valor, tipo)}</dd>
                    <dd className="text-humo-claro">{tipo}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
        <div>
          <Titulo detalle={`${bytecode.total_instrucciones} instrucciones`}>dis.dis(objeto_codigo)</Titulo>
          <Codigo etiqueta="Bytecode desensamblado">{bytecode.desensamblado}</Codigo>
        </div>
      </div>
      <Titulo>Instrucciones bytecode (formato estructurado)</Titulo>
      <table aria-label="Instrucciones bytecode" className="w-full border-separate border-spacing-0 font-codigo text-[0.8125rem]">
        <thead>
          <tr>
            {["Offset", "Línea", "Opcode", "Argumento", "Detalle"].map((c) => (
              <th key={c} className={CABECERA}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bytecode.instrucciones.map((i) => (
            <tr key={i.offset}>
              <td className={`${CELDA} text-humo-claro`}>{i.offset}</td>
              <td className={`${CELDA} text-humo-claro`}>{i.linea ?? "—"}</td>
              <td className={`${CELDA} font-bold text-celeste`}>{i.opcode}</td>
              <td className={`${CELDA} text-papel`}>{i.argumento ?? "—"}</td>
              <td className={`${CELDA} text-papel`}>{i.detalle || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
