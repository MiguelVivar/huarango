"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import { formatearValor, type AccionLALR, type Categoria, type PasoTraza, type Respuesta } from "@/lib/api";
import { textoRegla } from "@/lib/gramatica";
import { FASES, FONDO, TEXTO, tintaDeToken } from "@/lib/tintas";
import Terminal from "@/components/terminal";

const Diagramas = dynamic(() => import("@/components/diagramas"), { ssr: false });

type Pestana = "salida" | "variables" | "registros" | "tokens" | "simbolos" | "traza" | "derivacion" | "arbol" | "texto" | "flujo";
const NOMBRES: Record<Pestana, string> = {
  salida: "Salida",
  variables: "Variables",
  registros: "Registros",
  tokens: "Tokens",
  simbolos: "Símbolos",
  traza: "Traza LALR",
  derivacion: "Derivación",
  arbol: "Árbol",
  texto: "AST texto",
  flujo: "Flujo",
};
const DIAGRAMAS: Pestana[] = ["derivacion", "arbol", "texto", "flujo"];
// Cabecera fija al desplazar: fondo opaco y línea inferior dibujada con sombra, que sí acompaña al th pegado.
const CABECERA =
  "etiqueta sticky top-0 z-10 border-b-2 border-papel bg-tinta pt-1 pb-2 pr-3 text-left text-[0.8125rem] text-humo-claro";

type Props = {
  respuesta: Respuesta | null;
  errorConexion: string | null;
  ejecutando: boolean;
  mensajeLogro?: string | null;
  /** Nombre del archivo que aparece en la terminal. */
  archivo?: string;
  /** Muestra las vistas del compilador: símbolos, traza LALR, derivación, árbol y flujo (solo en el editor completo). */
  conDiagramas?: boolean;
  alSaltar?: (linea: number) => void;
};

export default function Resultados({ respuesta, errorConexion, ejecutando, mensajeLogro, archivo, conDiagramas = false, alSaltar }: Props) {
  const PESTANAS: Pestana[] = conDiagramas
    ? ["salida", "variables", "registros", "tokens", "simbolos", "traza", "derivacion", "arbol", "texto", "flujo"]
    : ["salida", "variables", "registros", "tokens"];
  const [pestana, setPestana] = useState<Pestana>("salida");
  const cantidades: Record<Pestana, number> = {
    salida: respuesta?.salida.length ?? 0,
    variables: Object.keys(respuesta?.variables ?? {}).length,
    registros: respuesta?.registros.length ?? 0,
    tokens: respuesta?.tokens.length ?? 0,
    simbolos: respuesta?.simbolos.length ?? 0,
    traza: respuesta?.traza?.pasos.length ?? 0,
    derivacion: 0,
    arbol: 0,
    texto: 0,
    flujo: 0,
  };
  const esDiagrama = DIAGRAMAS.includes(pestana);
  const esTerminal = pestana === "salida";

  return (
    <section aria-label="Resultados" className="flex h-full min-h-0 flex-col bg-tinta">
      <div
        role="tablist"
        aria-label="Vistas del resultado"
        className="flex shrink-0 flex-wrap gap-px bg-tinta-3 py-px"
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
              className={`etiqueta flex flex-auto items-center justify-center gap-2 whitespace-nowrap px-3 py-3 transition-colors duration-150 sm:px-4 ${
                activa ? "bg-papel text-tinta" : "bg-tinta-2 text-humo-claro hover:text-papel"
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
      </div>

      <div
        role="tabpanel"
        id="panel-resultado"
        aria-labelledby={`pestana-${pestana}`}
        aria-live={esDiagrama || esTerminal ? undefined : "polite"}
        className={`min-h-0 flex-1 ${esDiagrama || esTerminal ? "flex flex-col" : "overflow-auto px-5 pb-5"}`}
      >
        {!esDiagrama && !esTerminal && <div aria-hidden className="h-5" />}
        {esTerminal && (
          <>
            <div className="min-h-0 flex-1">
              <Terminal respuesta={respuesta} errorConexion={errorConexion} ejecutando={ejecutando} archivo={archivo} />
            </div>
            {mensajeLogro && !ejecutando && (
              <p className="shrink-0 bg-amarillo px-4 py-3 text-cuerpo-sm font-bold text-tinta">{mensajeLogro}</p>
            )}
          </>
        )}
        {pestana === "variables" && <Variables respuesta={respuesta} />}
        {pestana === "registros" && <Registros respuesta={respuesta} />}
        {pestana === "tokens" && <Tokens respuesta={respuesta} />}
        {pestana === "simbolos" && <Simbolos respuesta={respuesta} alSaltar={alSaltar} />}
        {pestana === "traza" && <Traza respuesta={respuesta} />}
        {esDiagrama && (
          <Diagramas
            arbol={respuesta?.arbol ?? null}
            arbolTexto={respuesta?.arbol_texto ?? null}
            derivacion={respuesta?.derivacion ?? null}
            motivoSinDerivacion={respuesta?.traza?.motivo}
            vista={pestana as "derivacion" | "arbol" | "texto" | "flujo"}
            alSaltar={alSaltar ?? (() => {})}
          />
        )}
      </div>
    </section>
  );
}

export function Vacio({ children }: { children: React.ReactNode }) {
  return <p className="max-w-sm text-cuerpo-sm text-humo-claro">{children}</p>;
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

export function Variables({ respuesta }: { respuesta: Respuesta | null }) {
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

export function Registros({ respuesta }: { respuesta: Respuesta | null }) {
  if (!respuesta || respuesta.registros.length === 0) {
    return (
      <Vacio>
        Aquí aparecen las filas de <code className="font-codigo text-verde">registrar(cadena, entero, decimal)</code>. Se
        limpian cada vez que ejecutas.
      </Vacio>
    );
  }
  return (
    <table className="w-full border-separate border-spacing-0 font-codigo text-codigo">
      <thead>
        <tr className="text-left">
          {["#", "Cadena", "Entero", "Decimal"].map((c, i) => (
            <th key={c} className={`${CABECERA} ${i > 1 ? "text-right" : ""}`}>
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

export function Tokens({ respuesta }: { respuesta: Respuesta | null }) {
  if (!respuesta || respuesta.tokens.length === 0) {
    return <Vacio>Ejecuta el programa para ver cómo el analizador léxico lo corta en tokens.</Vacio>;
  }
  return (
    <table className="w-full border-separate border-spacing-0 font-codigo text-[0.875rem]">
      <thead>
        <tr className="text-left">
          {["Lín:col", "Token", "Valor"].map((c) => (
            <th key={c} className={CABECERA}>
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

export function Simbolos({ respuesta, alSaltar }: { respuesta: Respuesta | null; alSaltar?: (linea: number) => void }) {
  if (!respuesta || respuesta.simbolos.length === 0) {
    return (
      <Vacio>
        Aquí aparece la tabla de símbolos que arma el analizador léxico: cada nombre de variable distinto, dónde aparece
        primero y cuántas veces se usa.
      </Vacio>
    );
  }
  return (
    <table className="w-full border-separate border-spacing-0 font-codigo text-[0.875rem]">
      <thead>
        <tr className="text-left">
          {["Identificador", "Primera vez", "Veces", "Líneas"].map((c, i) => (
            <th key={c} className={`${CABECERA} ${i === 2 ? "text-right" : ""}`}>
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {respuesta.simbolos.map((s) => (
          <tr key={s.nombre}>
            <td className="border-b border-tinta-3 py-1.5 pr-3 font-bold text-papel">{s.nombre}</td>
            <td className="border-b border-tinta-3 py-1.5 pr-3 text-humo-claro">
              {s.linea}:{s.columna}
            </td>
            <td className="border-b border-tinta-3 py-1.5 pr-3 text-right text-celeste">{s.apariciones}</td>
            <td className="border-b border-tinta-3 py-1.5">
              <span className="flex flex-wrap gap-1">
                {s.lineas.map((linea) =>
                  alSaltar ? (
                    <button
                      key={linea}
                      type="button"
                      onClick={() => alSaltar(linea)}
                      aria-label={`Ir a la línea ${linea}`}
                      className="bg-tinta-2 px-1.5 text-papel transition-colors hover:bg-amarillo hover:text-tinta"
                    >
                      {linea}
                    </button>
                  ) : (
                    <span key={linea} className="bg-tinta-2 px-1.5 text-papel">
                      {linea}
                    </span>
                  ),
                )}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const ACCIONES: Record<AccionLALR, { nombre: string; clase: string }> = {
  desplazar: { nombre: "Desplazar", clase: "bg-celeste text-tinta" },
  reducir: { nombre: "Reducir", clase: "bg-amarillo text-tinta" },
  aceptar: { nombre: "Aceptar", clase: "bg-verde text-tinta" },
  error: { nombre: "Error", clase: "bg-fucsia text-tinta" },
};

/** Pila en notación de libro: estado, símbolo, estado, símbolo… (0 INICIO 2 sentencias 3). */
function Pila({ paso }: { paso: PasoTraza }) {
  return (
    <span className="whitespace-pre-wrap break-words">
      {paso.estados.map((estado, i) => (
        <span key={i}>
          {i > 0 && <span className="text-papel">{paso.simbolos[i - 1]} </span>}
          <span className="text-humo-claro">{estado} </span>
        </span>
      ))}
    </span>
  );
}

/** El token que mira el analizador (en negrita) y, debajo, lo que sigue en la entrada. */
function Entrada({ tipos }: { tipos: (string | null)[] }) {
  const [actual, ...resto] = tipos;
  const tinta = actual ? tintaDeToken(actual) : null;
  return (
    <span className="flex flex-col">
      <span className={`font-bold ${tinta ? TEXTO[tinta] : "text-papel"}`}>{actual ?? "—"}</span>
      {resto.length > 0 && (
        <span className="max-w-[16ch] truncate text-[0.75rem] text-humo-claro" title={resto.join(" ")}>
          {resto.join(" ")}
        </span>
      )}
    </span>
  );
}

export function Traza({ respuesta }: { respuesta: Respuesta | null }) {
  if (!respuesta) {
    return (
      <Vacio>
        Ejecuta el programa para ver, paso a paso, cómo el analizador LALR desplaza tokens a la pila y los reduce con las
        reglas de la gramática hasta aceptar el programa.
      </Vacio>
    );
  }
  if (!respuesta.traza) {
    return <Vacio>El análisis sintáctico no se ejecutó: primero corrige los errores léxicos.</Vacio>;
  }
  const { pasos, motivo } = respuesta.traza;
  if (pasos.length === 0) {
    return <Vacio>{motivo ? `${motivo}.` : "No hay pasos que mostrar."}</Vacio>;
  }
  const cuenta = (accion: AccionLALR) => pasos.filter((p) => p.accion === accion).length;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-cuerpo-sm text-humo-claro">
        {pasos.length} pasos · {cuenta("desplazar")} desplazamientos · {cuenta("reducir")} reducciones
        {cuenta("error") > 0 && ` · ${cuenta("error")} errores`}. La pila alterna estados (gris) y símbolos.
      </p>
      <table className="w-full min-w-[36rem] border-separate border-spacing-0 font-codigo text-[0.8125rem]">
        <thead>
          <tr className="text-left">
            {["#", "Pila", "Entrada", "Acción"].map((c) => (
              <th key={c} className={CABECERA}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {pasos.map((paso, i) => {
            const accion = ACCIONES[paso.accion];
            return (
              <tr key={i} className="align-top">
                <td className="border-b border-tinta-3 py-1.5 pr-3 text-right text-humo-claro">{i + 1}</td>
                <td className="border-b border-tinta-3 py-1.5 pr-3">
                  <Pila paso={paso} />
                </td>
                <td className="border-b border-tinta-3 py-1.5 pr-3">
                  <Entrada tipos={paso.entrada} />
                </td>
                <td className="border-b border-tinta-3 py-1.5">
                  <span className={`etiqueta mr-2 inline-block px-1.5 py-0.5 text-[0.75rem] ${accion.clase}`}>{accion.nombre}</span>
                  {paso.accion === "desplazar" && <span className="text-papel">ir a {paso.ir_a}</span>}
                  {paso.accion === "reducir" && paso.regla !== undefined && (
                    <span className="text-papel">
                      R{paso.regla}: {textoRegla(paso.regla)} <span className="text-humo-claro">· ir a {paso.ir_a}</span>
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
