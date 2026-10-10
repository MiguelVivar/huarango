"use client";

import { useEffect, useRef } from "react";

import type { Categoria, Respuesta } from "@/lib/api";
import { FASES, TEXTO } from "@/lib/tintas";

type Props = {
  respuesta: Respuesta | null;
  errorConexion: string | null;
  ejecutando: boolean;
  archivo?: string;
  /** Sin barra de título: para vistas previas dentro de otra tarjeta. */
  compacta?: boolean;
};

function Prompt({ comando, cursor = false }: { comando?: string; cursor?: boolean }) {
  return (
    <p>
      <span className="text-verde">huarango</span>
      <span className="text-humo-claro">:~$ </span>
      {comando && <span className="text-papel">{comando}</span>}
      {cursor && <span aria-hidden className="cursor-terminal" />}
    </p>
  );
}

export function LineaError({
  categoria,
  mensaje,
  linea,
  columna,
  alSaltar,
}: {
  categoria: Categoria;
  mensaje: string;
  linea?: number | null;
  columna?: number | null;
  /** En el IDE la posición es un enlace a la línea, como los enlaces de la terminal de VS Code. */
  alSaltar?: (linea: number, columna: number) => void;
}) {
  const fase = FASES[categoria];
  const nombre = categoria === "conexion" ? "de conexión" : fase.nombre.toLowerCase();
  return (
    <div role="alert" className="my-1">
      <p>
        <span className={`font-bold ${TEXTO[fase.tinta]}`}>error {nombre}</span>
        {linea ? (
          alSaltar ? (
            <>
              {" "}
              <button
                type="button"
                onClick={() => alSaltar(linea, columna ?? 1)}
                title="Ir a esta línea"
                className="text-humo-claro underline decoration-dotted underline-offset-4 hover:text-papel hover:decoration-solid"
              >
                [línea {linea}, columna {columna}]
              </button>
            </>
          ) : (
            <span className="text-humo-claro">
              {" "}
              [línea {linea}, columna {columna}]
            </span>
          )
        ) : null}
        <span className="text-papel">: {mensaje}</span>
      </p>
      <p className="text-humo-claro">
        {"  └─ "}
        {fase.explicacion}
      </p>
    </div>
  );
}

/** Lo que la terminal guarda de una ejecución (sin el árbol ni la traza, que pesan). */
export type Resumen = Pick<Respuesta, "exito" | "salida" | "diagnosticos" | "duracion_ms"> & { tokens: number };

export function resumir(r: Respuesta): Resumen {
  return { exito: r.exito, salida: r.salida, diagnosticos: r.diagnosticos, duracion_ms: r.duracion_ms, tokens: r.tokens.length };
}

/** Lo que imprime una ejecución: la salida, los errores y la línea de estado final. */
export function SalidaEjecucion({ respuesta, alSaltar }: { respuesta: Resumen; alSaltar?: (linea: number, columna: number) => void }) {
  const errores = respuesta.diagnosticos.length;
  return (
    <>
      {respuesta.salida.map((linea, i) => (
        <p key={i} className="text-papel">
          {linea === "" ? " " : linea}
        </p>
      ))}
      {respuesta.exito && respuesta.salida.length === 0 && (
        <p className="text-humo-claro">(el programa no imprimió nada; prueba con imprimir(...))</p>
      )}
      {respuesta.diagnosticos.map((d, i) => (
        <LineaError key={i} categoria={d.categoria} mensaje={d.mensaje} linea={d.linea} columna={d.columna} alSaltar={alSaltar} />
      ))}
      <p className={`mt-2 ${respuesta.exito ? "text-verde" : "text-fucsia"}`}>
        {respuesta.exito
          ? `✓ terminó bien · ${respuesta.tokens} tokens · ${respuesta.duracion_ms} ms`
          : `✗ terminó con ${errores} ${errores === 1 ? "error" : "errores"} · ${respuesta.duracion_ms} ms`}
      </p>
    </>
  );
}

/** Salida del programa con aspecto de terminal: el comando, lo que imprime, los errores y el estado final. */
export default function Terminal({ respuesta, errorConexion, ejecutando, archivo = "programa.hua", compacta = false }: Props) {
  const cuerpo = useRef<HTMLDivElement>(null);
  const comando = `huarango ${archivo}`;

  // Como en una terminal, lo último impreso queda a la vista.
  useEffect(() => {
    const caja = cuerpo.current;
    if (caja) caja.scrollTop = caja.scrollHeight;
  }, [respuesta, ejecutando, errorConexion]);

  let contenido: React.ReactNode;
  if (ejecutando) {
    contenido = (
      <>
        <Prompt comando={comando} />
        <p className="text-humo-claro">compilando…</p>
      </>
    );
  } else if (errorConexion) {
    contenido = (
      <>
        <Prompt comando={comando} />
        <LineaError categoria="conexion" mensaje={errorConexion} />
        <Prompt cursor />
      </>
    );
  } else if (!respuesta) {
    contenido = (
      <>
        <p className="text-humo-claro"># Presiona Ejecutar o Ctrl + Enter.</p>
        <p className="text-humo-claro"># Aquí aparecerá lo que imprima tu programa.</p>
        <Prompt cursor />
      </>
    );
  } else {
    contenido = (
      <>
        <Prompt comando={comando} />
        <SalidaEjecucion respuesta={resumir(respuesta)} />
        <Prompt cursor />
      </>
    );
  }

  return (
    <div className={`flex min-h-0 flex-col bg-[#0A070D] ${compacta ? "border-2 border-tinta-3" : "h-full"}`}>
      {!compacta && (
        <div className="flex shrink-0 items-center gap-3 border-b-2 border-tinta-3 bg-tinta-2 px-4 py-2">
          <span aria-hidden className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-fucsia" />
            <span className="size-2.5 rounded-full bg-amarillo" />
            <span className="size-2.5 rounded-full bg-verde" />
          </span>
          <span className="truncate font-codigo text-[0.8125rem] text-humo-claro">terminal · {archivo}</span>
        </div>
      )}
      <div
        ref={cuerpo}
        role="log"
        aria-label="Salida del programa"
        className={`min-h-0 flex-1 overflow-auto whitespace-pre-wrap break-words px-4 py-3 font-codigo text-[0.9375rem] leading-relaxed ${
          compacta ? "max-h-80" : ""
        }`}
      >
        {contenido}
      </div>
    </div>
  );
}
