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
  /** Dentro del panel del IDE: sin barra de título ni borde, ocupa todo el alto. */
  enPanel?: boolean;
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

function LineaError({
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
  const nombre = categoria === "conexion" ? "de conexión" : fase.nombre.toLowerCase();
  return (
    <div role="alert" className="my-1">
      <p>
        <span className={`font-bold ${TEXTO[fase.tinta]}`}>error {nombre}</span>
        {linea ? (
          <span className="text-humo-claro">
            {" "}
            [línea {linea}, columna {columna}]
          </span>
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

/** Salida del programa con aspecto de terminal: el comando, lo que imprime, los errores y el estado final. */
export default function Terminal({ respuesta, errorConexion, ejecutando, archivo = "programa.hua", compacta = false, enPanel = false }: Props) {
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
    const errores = respuesta.diagnosticos.length;
    contenido = (
      <>
        <Prompt comando={comando} />
        {respuesta.salida.map((linea, i) => (
          <p key={i} className="text-papel">
            {linea === "" ? " " : linea}
          </p>
        ))}
        {respuesta.exito && respuesta.salida.length === 0 && (
          <p className="text-humo-claro">(el programa no imprimió nada; prueba con imprimir(...))</p>
        )}
        {respuesta.diagnosticos.map((d, i) => (
          <LineaError key={i} categoria={d.categoria} mensaje={d.mensaje} linea={d.linea} columna={d.columna} />
        ))}
        <p className={`mt-2 ${respuesta.exito ? "text-verde" : "text-fucsia"}`}>
          {respuesta.exito
            ? `✓ terminó bien · ${respuesta.tokens.length} tokens · ${respuesta.duracion_ms} ms`
            : `✗ terminó con ${errores} ${errores === 1 ? "error" : "errores"} · ${respuesta.duracion_ms} ms`}
        </p>
        <Prompt cursor />
      </>
    );
  }

  return (
    <div className={`flex min-h-0 flex-col ${enPanel ? "h-full" : `bg-[#0A070D] ${compacta ? "border-2 border-tinta-3" : "h-full"}`}`}>
      {!compacta && !enPanel && (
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
        className={`min-h-0 flex-1 overflow-auto whitespace-pre-wrap break-words font-codigo leading-relaxed ${enPanel ? "px-5 py-2 text-[0.875rem]" : "px-4 py-3 text-[0.9375rem]"} ${
          compacta ? "max-h-80" : ""
        }`}
      >
        {contenido}
      </div>
    </div>
  );
}
