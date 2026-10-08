"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import { formatearValor, type Categoria, type Respuesta } from "@/lib/api";
import { FASES, FONDO, TEXTO, tintaDeToken } from "@/lib/tintas";

const Diagramas = dynamic(() => import("@/components/diagramas"), { ssr: false });

type Pestana = "salida" | "variables" | "registros" | "tokens" | "arbol" | "flujo";
const NOMBRES: Record<Pestana, string> = {
  salida: "Salida",
  variables: "Variables",
  registros: "Registros",
  tokens: "Tokens",
  arbol: "Árbol",
  flujo: "Flujo",
};

type Props = {
  respuesta: Respuesta | null;
  errorConexion: string | null;
  ejecutando: boolean;
  mensajeLogro?: string | null;
  /** Muestra las pestañas Árbol y Flujo (solo en el editor completo). */
  conDiagramas?: boolean;
  alSaltar?: (linea: number) => void;
};

export default function Resultados({ respuesta, errorConexion, ejecutando, mensajeLogro, conDiagramas = false, alSaltar }: Props) {
  const PESTANAS: Pestana[] = conDiagramas
    ? ["salida", "variables", "registros", "tokens", "arbol", "flujo"]
    : ["salida", "variables", "registros", "tokens"];
  const [pestana, setPestana] = useState<Pestana>("salida");
  const cantidades: Record<Pestana, number> = {
    salida: respuesta?.salida.length ?? 0,
    variables: Object.keys(respuesta?.variables ?? {}).length,
    registros: respuesta?.registros.length ?? 0,
    tokens: respuesta?.tokens.length ?? 0,
    arbol: 0,
    flujo: 0,
  };
  const esDiagrama = pestana === "arbol" || pestana === "flujo";

  return (
    <section aria-label="Resultados" className="flex h-full min-h-0 flex-col bg-tinta">
      <div
        role="tablist"
        aria-label="Vistas del resultado"
        className="flex shrink-0 flex-wrap gap-px bg-tinta-3 pt-px"
        onKeyDown={(evento) => {
          const indice = PESTANAS.indexOf(pestana);
          let siguiente: Pestana | undefined;
          if (evento.key === "ArrowRight") siguiente = PESTANAS[(indice + 1) % PESTANAS.length];
          if (evento.key === "ArrowLeft") siguiente = PESTANAS[(indice - 1 + PESTANAS.length) % PESTANAS.length];
          if (evento.key === "Home") siguiente = PESTANAS[0];
          if (evento.key === "End") siguiente = PESTANAS[PESTANAS.length - 1];
          if (!siguiente) return;
          evento.preventDefault();
          setPestana(siguiente);
          document.getElementById(`pestana-${siguiente}`)?.focus();
        }}
      >
        {PESTANAS.map((p) => {
          const activa = pestana === p;
          return (
            <button
              key={p}
              type="button"
              role="tab"
              id={`pestana-${p}`}
              aria-selected={activa}
              aria-controls="panel-resultado"
              tabIndex={activa ? 0 : -1}
              onClick={() => setPestana(p)}
              className={`etiqueta flex flex-auto items-center justify-center gap-2 px-3 py-3 transition-colors duration-150 sm:flex-none sm:justify-start sm:px-4 ${
                activa ? "bg-papel text-tinta" : "bg-tinta text-humo-claro hover:text-papel"
              }`}
            >
              {NOMBRES[p]}
              {p !== "salida" && cantidades[p] > 0 && (
                <span className={`font-codigo text-[0.8125rem] font-normal tracking-normal ${activa ? "text-humo" : "text-humo-claro"}`}>
                  {cantidades[p]}
                </span>
              )}
            </button>
          );
        })}
        <span aria-hidden className="flex-1 bg-tinta" />
      </div>

      <div
        role="tabpanel"
        id="panel-resultado"
        aria-labelledby={`pestana-${pestana}`}
        aria-live={esDiagrama ? undefined : "polite"}
        className={`min-h-0 flex-1 ${esDiagrama ? "flex flex-col" : "overflow-y-auto p-5"}`}
      >
        {pestana === "salida" && (
          <Salida respuesta={respuesta} errorConexion={errorConexion} ejecutando={ejecutando} mensajeLogro={mensajeLogro} />
        )}
        {pestana === "variables" && <Variables respuesta={respuesta} />}
        {pestana === "registros" && <Registros respuesta={respuesta} />}
        {pestana === "tokens" && <Tokens respuesta={respuesta} />}
        {esDiagrama && (
          <Diagramas arbol={respuesta?.arbol ?? null} vista={pestana} alSaltar={alSaltar ?? (() => {})} />
        )}
      </div>
    </section>
  );
}

function Vacio({ children }: { children: React.ReactNode }) {
  return <p className="max-w-sm text-cuerpo-sm text-humo-claro">{children}</p>;
}

function Salida({ respuesta, errorConexion, ejecutando, mensajeLogro }: Props) {
  if (ejecutando) {
    return <p className="etiqueta text-verde">Compilando…</p>;
  }
  if (errorConexion) {
    return <Diagnostico categoria="conexion" mensaje={errorConexion} />;
  }
  if (!respuesta) {
    return (
      <div className="flex flex-col gap-3">
        <p className="letra-cartel text-titulo text-papel">Listo para ejecutar</p>
        <Vacio>
          Presiona <span className="etiqueta text-verde">Ejecutar</span> o{" "}
          <kbd className="font-codigo text-papel">Ctrl + Enter</kbd>. Aquí aparecerá lo que imprima tu programa.
        </Vacio>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      {respuesta.salida.length > 0 && (
        <ol className="flex flex-col border-l-2 border-tinta-3">
          {respuesta.salida.map((linea, i) => (
            <li key={i} className="flex gap-4 py-0.5 pl-4 font-codigo text-[1.125rem] leading-relaxed">
              <span className="w-6 shrink-0 text-right text-[0.8125rem] leading-[1.9] text-humo-claro">{i + 1}</span>
              <span className="whitespace-pre-wrap break-words text-papel">{linea}</span>
            </li>
          ))}
        </ol>
      )}
      {respuesta.exito && respuesta.salida.length === 0 && (
        <Vacio>El programa terminó sin imprimir nada. Prueba con imprimir(...).</Vacio>
      )}
      {respuesta.diagnosticos.map((d, i) => (
        <Diagnostico key={i} categoria={d.categoria} mensaje={d.mensaje} linea={d.linea} columna={d.columna} />
      ))}
      {respuesta.exito && (
        <p className="flex items-center gap-2 text-cuerpo-sm text-humo-claro">
          <span aria-hidden className="inline-block size-2.5 bg-verde" />
          Terminó bien · {respuesta.tokens.length} tokens · {respuesta.duracion_ms} ms
        </p>
      )}
      {mensajeLogro && (
        <p className="bg-amarillo px-4 py-3 text-cuerpo-sm font-bold text-tinta">{mensajeLogro}</p>
      )}
    </div>
  );
}

export function Diagnostico({
  categoria,
  mensaje,
  linea,
  columna,
}: {
  categoria: Categoria;
  mensaje: string;
  linea?: number | null;
  columna?: number | null;
}) {
  const fase = FASES[categoria];
  return (
    <div role="alert" className="border-2 border-tinta-3 bg-tinta-2">
      <div className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2 ${FONDO[fase.tinta]}`}>
        <span className="etiqueta text-tinta">Error {categoria === "conexion" ? "de conexión" : fase.nombre.toLowerCase()}</span>
        {linea ? (
          <span className="font-codigo text-[0.875rem] font-bold text-tinta">
            línea {linea}, columna {columna}
          </span>
        ) : null}
      </div>
      <div className="px-4 py-3">
        <p className="text-cuerpo leading-snug text-papel">{mensaje}</p>
        <p className="mt-2 text-cuerpo-sm text-humo-claro">{fase.explicacion}</p>
      </div>
    </div>
  );
}

function Variables({ respuesta }: { respuesta: Respuesta | null }) {
  const variables = Object.entries(respuesta?.variables ?? {});
  if (variables.length === 0) {
    return <Vacio>Cuando tu programa guarde valores en variables, verás aquí cómo quedaron al terminar.</Vacio>;
  }
  return (
    <dl className="grid grid-cols-[auto_1fr_auto] gap-x-6 font-codigo text-codigo">
      {variables.map(([nombre, { tipo, valor }]) => (
        <div key={nombre} className="col-span-3 grid grid-cols-subgrid border-b border-tinta-3 py-2">
          <dt className="text-papel">{nombre}</dt>
          <dd className={tipo === "cadena" ? "text-naranja" : "text-celeste"}>{formatearValor(valor, tipo)}</dd>
          <dd className="text-right text-[0.8125rem] text-humo-claro">{tipo}</dd>
        </div>
      ))}
    </dl>
  );
}

function Registros({ respuesta }: { respuesta: Respuesta | null }) {
  if (!respuesta || respuesta.registros.length === 0) {
    return (
      <Vacio>
        Aquí aparecen las filas de <code className="font-codigo text-verde">registrar(cadena, entero, decimal)</code>. Se
        limpian cada vez que ejecutas.
      </Vacio>
    );
  }
  return (
    <table className="w-full border-collapse font-codigo text-codigo">
      <thead>
        <tr className="text-left">
          {["#", "Cadena", "Entero", "Decimal"].map((c, i) => (
            <th key={c} className={`etiqueta border-b-2 border-papel pb-2 text-[0.8125rem] text-humo-claro ${i > 1 ? "text-right" : ""}`}>
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {respuesta.registros.map((r, i) => (
          <tr key={i}>
            <td className="border-b border-tinta-3 py-2 text-humo-claro">{i + 1}</td>
            <td className="border-b border-tinta-3 py-2 text-naranja">&quot;{r.cadena}&quot;</td>
            <td className="border-b border-tinta-3 py-2 text-right text-celeste">{r.entero}</td>
            <td className="border-b border-tinta-3 py-2 text-right text-celeste">{formatearValor(r.decimal, "decimal")}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Tokens({ respuesta }: { respuesta: Respuesta | null }) {
  if (!respuesta || respuesta.tokens.length === 0) {
    return <Vacio>Ejecuta el programa para ver cómo el analizador léxico lo corta en tokens.</Vacio>;
  }
  return (
    <table className="w-full border-collapse font-codigo text-[0.875rem]">
      <thead>
        <tr className="text-left">
          {["Lín:col", "Token", "Valor"].map((c) => (
            <th key={c} className="etiqueta border-b-2 border-papel pb-2 text-[0.8125rem] text-humo-claro">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {respuesta.tokens.map((t, i) => {
          const tinta = tintaDeToken(t.tipo);
          return (
            <tr key={i}>
              <td className="border-b border-tinta-3 py-1.5 pr-3 text-humo-claro">
                {t.linea}:{t.columna}
              </td>
              <td className={`border-b border-tinta-3 py-1.5 pr-3 font-bold ${tinta ? TEXTO[tinta] : "text-papel"}`}>{t.tipo}</td>
              <td className="border-b border-tinta-3 py-1.5 text-papel">{formatearValor(t.valor)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
