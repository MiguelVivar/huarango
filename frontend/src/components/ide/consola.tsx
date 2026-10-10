"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { LineaError, SalidaEjecucion, type Resumen } from "@/components/terminal";
import { guardarLocal, leerLocal } from "@/lib/ejecucion";
import { LOGO_CELDAS, anotar, filasFastfetch, type DatosFetch, type Linea, type Tono } from "@/lib/shell";

const CLAVE_HISTORIAL = "huarango:historial";
const MAX_BLOQUES = 200;

export type Cuerpo =
  | { tipo: "lineas"; lineas: Linea[] }
  | { tipo: "ejecucion"; archivo: string; estado: "corriendo" | "listo" | "conexion" | "cancelado"; resumen?: Resumen; mensaje?: string }
  | { tipo: "fastfetch"; datos: DatosFetch | null };

/** Una entrada de la terminal: el prompt con el comando que se escribió y lo que respondió. */
export type Bloque = { id: number; prompt: string | null; comando: string; cuerpo: Cuerpo };

/** Estado de la terminal. Vive en el IDE para que nada se pierda al cambiar de pestaña o cerrar el panel. */
export function useConsola() {
  const [bloques, setBloques] = useState<Bloque[]>(() => [
    {
      id: 0,
      prompt: null,
      comando: "",
      cuerpo: {
        tipo: "lineas",
        lineas: [
          [{ texto: "hsh", tono: "clave" }, { texto: " · el shell de Huarango. Tus archivos son los del explorador.", tono: "tenue" }],
          [
            { texto: "Escribe ", tono: "tenue" },
            { texto: "ayuda", tono: "exito" },
            { texto: " para ver los comandos, ", tono: "tenue" },
            { texto: "huarango archivo.hua", tono: "exito" },
            { texto: " para ejecutar o ", tono: "tenue" },
            { texto: "fastfetch", tono: "exito" },
            { texto: ".", tono: "tenue" },
          ],
        ],
      },
    },
  ]);
  const [historial, setHistorial] = useState<string[]>(() => {
    try {
      const guardado = JSON.parse(leerLocal(CLAVE_HISTORIAL) ?? "[]");
      return Array.isArray(guardado) ? guardado.filter((x): x is string => typeof x === "string") : [];
    } catch {
      return [];
    }
  });
  const [carpeta, setCarpeta] = useState<string | null>(null);
  const contador = useRef(0);

  const agregar = useCallback((bloque: Omit<Bloque, "id">) => {
    const id = ++contador.current;
    setBloques((bs) => [...bs, { ...bloque, id }].slice(-MAX_BLOQUES));
    return id;
  }, []);
  const actualizar = useCallback((id: number, cuerpo: Cuerpo) => setBloques((bs) => bs.map((b) => (b.id === id ? { ...b, cuerpo } : b))), []);
  const limpiar = useCallback(() => setBloques([]), []);
  const recordar = useCallback((comando: string) => {
    setHistorial((h) => {
      const nuevo = anotar(h, comando);
      if (nuevo !== h) guardarLocal(CLAVE_HISTORIAL, JSON.stringify(nuevo));
      return nuevo;
    });
  }, []);

  return { bloques, historial, carpeta, setCarpeta, agregar, actualizar, limpiar, recordar };
}

const TONOS: Record<Tono, string> = {
  normal: "text-papel",
  tenue: "text-humo-claro",
  exito: "text-verde",
  error: "text-fucsia font-bold",
  aviso: "text-naranja",
  carpeta: "text-celeste font-bold",
  archivo: "text-verde",
  clave: "text-amarillo font-bold",
  numero: "text-celeste",
  cadena: "text-naranja",
};

function Lineas({ lineas }: { lineas: Linea[] }) {
  return (
    <>
      {lineas.map((l, i) => (
        <p key={i}>
          {l.length === 0
            ? " "
            : l.map((s, j) => (
                <span key={j} className={TONOS[s.tono ?? "normal"]}>
                  {s.texto}
                </span>
              ))}
        </p>
      ))}
    </>
  );
}

function Prompt({ ruta, children }: { ruta: string; children?: React.ReactNode }) {
  return (
    <>
      <span className="text-verde">huarango</span>
      <span className="text-humo-claro">:</span>
      <span className="text-celeste">{ruta}</span>
      <span className="text-humo-claro">$ </span>
      {children}
    </>
  );
}

/** fastfetch: el logotipo en celdas de color (la «H» con el degradado del cartel) y los datos a la derecha. */
function Fastfetch({ datos }: { datos: DatosFetch | null }) {
  if (!datos) return <p className="text-humo-claro">reuniendo información…</p>;
  const filas = filasFastfetch(datos);
  return (
    <div className="my-1 flex flex-wrap items-start gap-x-7 gap-y-3">
      <div
        aria-hidden
        className="grid shrink-0 [--c:0.62em] sm:[--c:0.9em]"
        style={{ gridTemplateColumns: `repeat(${LOGO_CELDAS[0].length}, var(--c))`, gridAutoRows: "var(--c)", marginTop: "0.35em" }}
      >
        {LOGO_CELDAS.flatMap((fila, y) =>
          [...fila].map((celda, x) => (
            <span
              key={`${x}-${y}`}
              className={celda === "#" ? (y < 3 ? "bg-amarillo" : y < 7 ? "bg-naranja" : "bg-fucsia") : celda === "*" ? "bg-verde" : ""}
            />
          )),
        )}
      </div>
      <div className="min-w-0">
        <p>
          <span className="font-bold text-verde">estudiante</span>
          <span className="text-humo-claro">@</span>
          <span className="font-bold text-celeste">huarango</span>
        </p>
        <p className="text-humo-claro">{"-".repeat(19)}</p>
        {filas.map(([clave, valor]) => (
          <p key={clave}>
            <span className="font-bold text-amarillo">{clave}</span>
            <span className="text-humo-claro">: </span>
            <span className="text-papel">{valor}</span>
          </p>
        ))}
        <p aria-label="Tintas de las fases: léxico, sintáctico, semántico, ejecución y límite" className="mt-2 flex">
          {["bg-tinta-3", "bg-amarillo", "bg-celeste", "bg-naranja", "bg-verde", "bg-fucsia", "bg-papel"].map((c) => (
            <span key={c} className={`inline-block h-[1.1em] w-[2.4ch] ${c}`} />
          ))}
        </p>
      </div>
    </div>
  );
}

type Props = {
  bloques: Bloque[];
  /** Ruta que se muestra en el prompt (~, ~/parcial). */
  ruta: string;
  historial: string[];
  ejecutando: boolean;
  /** Cada cambio de este número pone el foco en la línea de comandos (Ctrl+`, clic en la pestaña). */
  foco: number;
  alEnviar: (comando: string) => void;
  alCompletar: (texto: string) => { texto: string; opciones: string[] };
  alCancelar: () => void;
  alLimpiar: () => void;
  alSaltar: (archivo: string, linea: number, columna: number) => void;
};

/** La terminal del IDE: un historial de bloques y una línea de comandos real al final. */
export default function Consola({ bloques, ruta, historial, ejecutando, foco, alEnviar, alCompletar, alCancelar, alLimpiar, alSaltar }: Props) {
  const [texto, setTexto] = useState("");
  const [posicion, setPosicion] = useState<number | null>(null);
  const [borrador, setBorrador] = useState("");
  const [opciones, setOpciones] = useState<string[]>([]);
  const caja = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);

  // Como en una terminal, lo último queda a la vista.
  useEffect(() => {
    const el = caja.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [bloques, ejecutando, opciones]);

  useEffect(() => {
    if (foco > 0) campo.current?.focus();
  }, [foco]);

  const escribir = (valor: string) => {
    setTexto(valor);
    setOpciones([]);
    requestAnimationFrame(() => campo.current?.setSelectionRange(valor.length, valor.length));
  };

  const teclado = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const sinSeleccion = e.currentTarget.selectionStart === e.currentTarget.selectionEnd;
    if (e.key === "Enter") {
      e.preventDefault();
      alEnviar(texto);
      setTexto("");
      setPosicion(null);
      setOpciones([]);
    } else if (e.key === "ArrowUp" && historial.length > 0) {
      e.preventDefault();
      const i = posicion === null ? historial.length - 1 : Math.max(0, posicion - 1);
      if (posicion === null) setBorrador(texto);
      setPosicion(i);
      escribir(historial[i]);
    } else if (e.key === "ArrowDown" && posicion !== null) {
      e.preventDefault();
      const i = posicion + 1;
      if (i >= historial.length) {
        setPosicion(null);
        escribir(borrador);
      } else {
        setPosicion(i);
        escribir(historial[i]);
      }
    } else if (e.key === "Tab" && texto.trim() !== "" && !e.shiftKey) {
      // Con la línea vacía, Tab sale de la terminal: así el teclado nunca queda atrapado.
      e.preventDefault();
      const r = alCompletar(texto);
      escribir(r.texto);
      setOpciones(r.opciones);
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c" && sinSeleccion && !window.getSelection()?.toString()) {
      e.preventDefault();
      if (ejecutando) alCancelar();
      else alEnviar(`\u0003${texto}`);
      setTexto("");
      setPosicion(null);
    } else if (e.ctrlKey && e.key.toLowerCase() === "l") {
      e.preventDefault();
      alLimpiar();
    } else if (e.ctrlKey && e.key.toLowerCase() === "u") {
      e.preventDefault();
      escribir("");
    }
  };

  return (
    <div
      ref={caja}
      data-conservar-foco
      onMouseUp={(e) => {
        // Un clic en la terminal la enfoca, salvo que se esté seleccionando texto para copiarlo.
        if ((e.target as HTMLElement).closest("button") || window.getSelection()?.toString()) return;
        campo.current?.focus();
      }}
      className="min-h-0 flex-1 cursor-text overflow-auto break-words px-5 py-2 font-codigo text-[0.875rem] leading-relaxed [overflow-wrap:anywhere]"
    >
      <div role="log" aria-label="Salida de la terminal" className="whitespace-pre-wrap">
        {bloques.map((b) => (
          <div key={b.id} className="mb-1">
            {b.prompt !== null && (
              <p>
                <Prompt ruta={b.prompt}>
                  {b.comando.startsWith("\u0003") ? (
                    <>
                      <span className="text-papel">{b.comando.slice(1)}</span>
                      <span className="text-humo-claro">^C</span>
                    </>
                  ) : (
                    <span className="text-papel">{b.comando}</span>
                  )}
                </Prompt>
              </p>
            )}
            {b.cuerpo.tipo === "lineas" && <Lineas lineas={b.cuerpo.lineas} />}
            {b.cuerpo.tipo === "fastfetch" && <Fastfetch datos={b.cuerpo.datos} />}
            {b.cuerpo.tipo === "ejecucion" &&
              (() => {
                const c = b.cuerpo;
                if (c.estado === "corriendo") return <p className="text-humo-claro">compilando…</p>;
                if (c.estado === "cancelado") return <p className="text-humo-claro">^C · ejecución cancelada</p>;
                if (c.estado === "conexion") return <LineaError categoria="conexion" mensaje={c.mensaje ?? ""} />;
                return <SalidaEjecucion respuesta={c.resumen!} alSaltar={(linea, columna) => alSaltar(c.archivo, linea, columna)} />;
              })()}
          </div>
        ))}
      </div>
      {opciones.length > 0 && (
        <p className="mb-1 text-humo-claro">
          {opciones.map((o, i) => (
            <span key={o} className={o.endsWith("/") ? "font-bold text-celeste" : ""}>
              {i > 0 && "  "}
              {o}
            </span>
          ))}
        </p>
      )}
      {ejecutando ? (
        <p className="text-humo-claro">
          <span aria-hidden className="cursor-terminal align-middle" /> Ctrl+C para cancelar
        </p>
      ) : null}
      <label className={`flex items-baseline whitespace-pre ${ejecutando ? "sr-only" : ""}`}>
        <span className="sr-only">Comando de la terminal</span>
        <Prompt ruta={ruta} />
        <input
          ref={campo}
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setOpciones([]);
          }}
          onKeyDown={teclado}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          enterKeyHint="send"
          className="min-w-0 flex-1 bg-transparent p-0 text-papel caret-papel outline-none"
        />
      </label>
    </div>
  );
}
