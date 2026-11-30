"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bytecode, Comparacion, Intermedio, Optimizacion, Semantico } from "@/components/fases";
import { Registros, Simbolos, Tokens, Traza, Variables } from "@/components/resultados";
import { IconoCerrar, IconoChevron, IconoError, IconoLimpiar, IconoMaximizar, IconoOk } from "@/components/ide/iconos";
import type { Diagnostico, Respuesta } from "@/lib/api";
import { FASES, FONDO } from "@/lib/tintas";

export type PestanaPanel =
  | "problemas"
  | "terminal"
  | "tokens"
  | "simbolos"
  | "semantico"
  | "intermedio"
  | "optimizacion"
  | "comparacion"
  | "bytecode"
  | "variables"
  | "registros"
  | "traza";

export const PESTANAS_PANEL: { id: PestanaPanel; nombre: string }[] = [
  { id: "problemas", nombre: "Problemas" },
  { id: "terminal", nombre: "Terminal" },
  { id: "tokens", nombre: "Tokens" },
  { id: "simbolos", nombre: "Símbolos" },
  { id: "semantico", nombre: "Semántico" },
  { id: "intermedio", nombre: "Código intermedio" },
  { id: "optimizacion", nombre: "Optimización" },
  { id: "comparacion", nombre: "Comparación" },
  { id: "bytecode", nombre: "Bytecode" },
  { id: "variables", nombre: "Variables" },
  { id: "registros", nombre: "Registros" },
  { id: "traza", nombre: "Traza LALR" },
];

type Props = {
  pestana: PestanaPanel;
  alCambiarPestana: (p: PestanaPanel) => void;
  respuesta: Respuesta | null;
  errorConexion: string | null;
  /** Ruta del archivo ejecutado, o null si todavía no se ejecutó nada. */
  archivo: string | null;
  alSaltar: (linea: number, columna?: number) => void;
  alLimpiar: () => void;
  maximizado: boolean;
  alMaximizar: () => void;
  alCerrar: () => void;
  /** La terminal interactiva; vive en el IDE para que su historial sobreviva al cambiar de pestaña. */
  terminal: React.ReactNode;
};

function Problemas({ diagnosticos, archivo, respuesta, alSaltar }: { diagnosticos: Diagnostico[]; archivo: string | null; respuesta: Respuesta | null; alSaltar: Props["alSaltar"] }) {
  const advertencias = respuesta?.semantico?.advertencias ?? [];
  if (diagnosticos.length === 0 && advertencias.length > 0) {
    return (
      <div className="py-1">
        <p className="flex items-center gap-2 px-5 py-1 text-[0.8125rem] text-humo-claro">
          <IconoOk className="size-4 text-verde" /> Sin errores en {archivo}; el análisis semántico dejó {advertencias.length} advertencia(s):
        </p>
        <ul role="list">
          {advertencias.map((d, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => d.linea !== null && alSaltar(d.linea, d.columna ?? 1)}
                className="flex w-full items-start gap-2 py-1 pl-8 pr-4 text-left hover:bg-tinta-3/50"
              >
                <span aria-hidden className="mt-px w-4 shrink-0 text-center font-bold text-amarillo">!</span>
                <span className="min-w-0 flex-1 text-[0.8125rem] leading-snug text-papel">{d.mensaje}</span>
                <span className="shrink-0 font-codigo text-[0.75rem] text-humo-claro">
                  [Ln {d.linea}, Col {d.columna}]
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (diagnosticos.length === 0) {
    return (
      <p className="flex items-center gap-2 px-5 py-2 text-[0.8125rem] text-humo-claro">
        {respuesta ? (
          <>
            <IconoOk className="size-4 text-verde" /> No se encontraron problemas en {archivo}.
          </>
        ) : (
          "Aún no hay problemas detectados. Ejecuta el programa para que el compilador lo revise."
        )}
      </p>
    );
  }
  return (
    <div className="py-1">
      <p className="flex items-center gap-1.5 px-3 py-[3px] text-[0.8125rem] text-papel">
        <span aria-hidden className="w-3 text-center text-[0.625rem] text-humo-claro">
          ▾
        </span>
        <span className="font-codigo">{archivo}</span>
        <span className="bg-tinta-3 px-1.5 font-codigo text-[0.6875rem]">{diagnosticos.length}</span>
      </p>
      <ul role="list">
        {diagnosticos.map((d, i) => {
          const fase = FASES[d.categoria];
          const posicion = d.linea !== null;
          return (
            <li key={i}>
              <button
                type="button"
                disabled={!posicion}
                onClick={() => posicion && alSaltar(d.linea!, d.columna ?? 1)}
                className="flex w-full items-start gap-2 py-1 pl-8 pr-4 text-left hover:bg-tinta-3/50 disabled:hover:bg-transparent"
              >
                <IconoError className="mt-0.5 size-4 shrink-0 text-fucsia" />
                <span className="min-w-0 flex-1 text-[0.8125rem] leading-snug">
                  <span className="text-papel">{d.mensaje}</span>{" "}
                  <span className={`etiqueta ml-1 inline-block px-1 py-px align-[1px] text-[0.625rem] text-tinta ${FONDO[fase.tinta]}`}>{fase.nombre}</span>
                  <span className="block text-[0.75rem] text-humo-claro">{fase.explicacion}</span>
                </span>
                {posicion && (
                  <span className="shrink-0 font-codigo text-[0.75rem] text-humo-claro">
                    [Ln {d.linea}, Col {d.columna}]
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Las dos flechas miden w-6 (24 px) cada una. */
const ANCHO_FLECHAS = 48;

/**
 * Flecha que desplaza la fila de pestañas. Ambas aparecen juntas cuando las vistas no caben y se
 * atenúan en el extremo, para que la fila no cambie de ancho mientras se recorre.
 */
function Flecha({ lado, activa, alPulsar }: { lado: "izquierda" | "derecha"; activa: boolean; alPulsar: () => void }) {
  const titulo = lado === "izquierda" ? "Ver las vistas anteriores" : "Ver más vistas";
  return (
    <button
      type="button"
      tabIndex={-1}
      title={titulo}
      aria-label={titulo}
      disabled={!activa}
      onClick={alPulsar}
      className="grid w-6 shrink-0 place-items-center text-humo-claro outline-offset-[-2px] enabled:hover:bg-tinta-3 enabled:hover:text-papel disabled:opacity-30"
    >
      <IconoChevron className={`size-4 ${lado === "izquierda" ? "rotate-180" : ""}`} />
    </button>
  );
}

/** Panel inferior del IDE, como el de VS Code: problemas, terminal y las tablas del compilador. */
export default function Panel({
  pestana,
  alCambiarPestana,
  respuesta,
  errorConexion,
  archivo,
  alSaltar,
  alLimpiar,
  maximizado,
  alMaximizar,
  alCerrar,
  terminal,
}: Props) {
  const diagnosticos = respuesta?.diagnosticos ?? [];
  const cantidad: Partial<Record<PestanaPanel, number>> = {
    problemas: diagnosticos.length + (errorConexion ? 1 : 0),
    tokens: respuesta?.tokens.length,
    simbolos: respuesta?.simbolos.length,
    variables: Object.keys(respuesta?.variables ?? {}).length,
    registros: respuesta?.registros.length,
    intermedio: respuesta?.intermedio?.cuadruplas.length,
    optimizacion: respuesta?.optimizacion?.cuadruplas.length,
  };

  const fila = useRef<HTMLDivElement>(null);
  const [ocultas, setOcultas] = useState({ desborda: false, izquierda: false, derecha: false });
  const medir = useCallback(() => {
    const f = fila.current;
    if (!f) return;
    setOcultas((o) => {
      // Con las flechas visibles la fila pierde su ancho: se suma para decidir si hacen falta.
      const desborda = f.scrollWidth > f.clientWidth + (o.desborda ? ANCHO_FLECHAS : 0) + 1;
      const izquierda = desborda && f.scrollLeft > 1;
      const derecha = desborda && f.scrollLeft + f.clientWidth < f.scrollWidth - 1;
      return o.desborda === desborda && o.izquierda === izquierda && o.derecha === derecha ? o : { desborda, izquierda, derecha };
    });
  }, []);

  useEffect(() => {
    const f = fila.current;
    if (!f) return;
    medir();
    // La fila cambia de ancho con la ventana y el divisor; sus pestañas, al cargar las fuentes.
    const observador = new ResizeObserver(medir);
    observador.observe(f);
    for (const tab of f.children) observador.observe(tab);
    window.addEventListener("resize", medir);
    document.fonts?.ready.then(medir);
    return () => {
      observador.disconnect();
      window.removeEventListener("resize", medir);
    };
  }, [medir]);

  // La pestaña elegida (por clic, teclado o comando) siempre queda a la vista.
  useEffect(() => {
    // Solo se mueve la fila: scrollIntoView también desplazaría la página en pantallas angostas.
    const f = fila.current;
    const tab = document.getElementById(`panel-${pestana}`);
    if (!f || !tab) return;
    const inicio = tab.getBoundingClientRect().left - f.getBoundingClientRect().left + f.scrollLeft;
    if (inicio < f.scrollLeft) f.scrollLeft = inicio;
    else if (inicio + tab.offsetWidth > f.scrollLeft + f.clientWidth) f.scrollLeft = inicio + tab.offsetWidth - f.clientWidth;
  }, [pestana, ocultas.desborda]);

  const desplazar = (sentido: 1 | -1) => {
    const f = fila.current;
    if (f) f.scrollBy({ left: sentido * Math.max(120, f.clientWidth * 0.6), behavior: "smooth" });
  };

  return (
    <section aria-label="Panel" className="flex h-full min-h-0 flex-col bg-tinta">
      <div className="flex h-[2.1875rem] shrink-0 items-stretch pl-2 pr-1">
        {ocultas.desborda && <Flecha lado="izquierda" activa={ocultas.izquierda} alPulsar={() => desplazar(-1)} />}
        <div
          ref={fila}
          role="tablist"
          aria-label="Vistas del panel"
          onScroll={medir}
          onWheel={(e) => {
            // La rueda vertical también recorre la fila, como en las pestañas de VS Code.
            if (fila.current && Math.abs(e.deltaY) > Math.abs(e.deltaX)) fila.current.scrollLeft += e.deltaY;
          }}
          className="sin-barra flex h-full min-w-0 flex-1 items-stretch overflow-x-auto"
          // Un desvanecido en el borde indica que la pestaña cortada continúa.
          style={
            ocultas.izquierda || ocultas.derecha
              ? {
                  maskImage: `linear-gradient(to right, ${ocultas.izquierda ? "transparent, #000 1.5rem" : "#000"}, ${ocultas.derecha ? "#000 calc(100% - 1.5rem), transparent" : "#000"})`,
                }
              : undefined
          }
          onKeyDown={(e) => {
            const i = PESTANAS_PANEL.findIndex((p) => p.id === pestana);
            const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
            if (!d) return;
            e.preventDefault();
            const siguiente = PESTANAS_PANEL[(i + d + PESTANAS_PANEL.length) % PESTANAS_PANEL.length].id;
            alCambiarPestana(siguiente);
            document.getElementById(`panel-${siguiente}`)?.focus();
          }}
        >
          {PESTANAS_PANEL.map((p) => {
            const activa = p.id === pestana;
            const n = cantidad[p.id] ?? 0;
            return (
              <button
                key={p.id}
                id={`panel-${p.id}`}
                type="button"
                role="tab"
                aria-selected={activa}
                aria-controls="panel-contenido"
                tabIndex={activa ? 0 : -1}
                onClick={() => alCambiarPestana(p.id)}
                className={`etiqueta relative flex shrink-0 items-center gap-1.5 px-2.5 text-[0.75rem] outline-offset-[-3px] ${
                  activa ? "text-papel" : "text-humo-claro hover:text-papel"
                }`}
              >
                {p.nombre}
                {n > 0 && (
                  <span
                    className={`min-w-[1.125rem] px-1 text-center font-codigo text-[0.6875rem] font-normal tracking-normal ${
                      p.id === "problemas" ? "bg-fucsia text-tinta" : "bg-tinta-3 text-papel"
                    }`}
                  >
                    {n}
                  </span>
                )}
                {activa && <span aria-hidden className="absolute inset-x-2.5 bottom-1 h-px bg-papel" />}
              </button>
            );
          })}
        </div>
        {ocultas.desborda && <Flecha lado="derecha" activa={ocultas.derecha} alPulsar={() => desplazar(1)} />}
        <div className="flex shrink-0 items-center gap-px pl-2">
          {[
            { titulo: pestana === "terminal" ? "Limpiar la terminal (Ctrl+L)" : "Limpiar resultados", hacer: alLimpiar, icono: <IconoLimpiar className="size-4" /> },
            { titulo: maximizado ? "Restaurar el tamaño del panel" : "Maximizar el panel", hacer: alMaximizar, icono: <IconoMaximizar maximizado={maximizado} className="size-4" /> },
            { titulo: "Ocultar el panel (Ctrl+J)", hacer: alCerrar, icono: <IconoCerrar className="size-4" /> },
          ].map((b) => (
            <button
              key={b.titulo}
              type="button"
              title={b.titulo}
              aria-label={b.titulo}
              onClick={b.hacer}
              className="grid size-[1.625rem] place-items-center text-humo-claro outline-offset-[-2px] hover:bg-tinta-3 hover:text-papel"
            >
              {b.icono}
            </button>
          ))}
        </div>
      </div>
      <div
        id="panel-contenido"
        role="tabpanel"
        aria-labelledby={`panel-${pestana}`}
        className={`min-h-0 flex-1 ${pestana === "terminal" ? "flex flex-col" : pestana === "problemas" ? "overflow-auto" : "overflow-auto px-5 pb-4 [&>table]:-mt-px"}`}
      >
        {pestana === "problemas" &&
          (errorConexion ? (
            <p role="alert" className="flex items-start gap-2 px-5 py-2 text-[0.8125rem] text-papel">
              <IconoError className="mt-0.5 size-4 shrink-0 text-fucsia" /> {errorConexion}
            </p>
          ) : (
            <Problemas diagnosticos={diagnosticos} archivo={archivo} respuesta={respuesta} alSaltar={alSaltar} />
          ))}
        {pestana === "terminal" && terminal}
        {pestana !== "terminal" && pestana !== "problemas" && <div aria-hidden className="h-2" />}
        {pestana === "tokens" && <Tokens respuesta={respuesta} />}
        {pestana === "simbolos" && <Simbolos respuesta={respuesta} alSaltar={alSaltar} />}
        {pestana === "variables" && <Variables respuesta={respuesta} />}
        {pestana === "registros" && <Registros respuesta={respuesta} />}
        {pestana === "traza" && <Traza respuesta={respuesta} />}
        {pestana === "semantico" && <Semantico respuesta={respuesta} alSaltar={alSaltar} />}
        {pestana === "intermedio" && <Intermedio respuesta={respuesta} />}
        {pestana === "optimizacion" && <Optimizacion respuesta={respuesta} />}
        {pestana === "comparacion" && <Comparacion respuesta={respuesta} />}
        {pestana === "bytecode" && <Bytecode respuesta={respuesta} />}
      </div>
    </section>
  );
}
