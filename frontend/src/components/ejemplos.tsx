"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import CodigoResaltado from "@/components/codigo-resaltado";
import Paneles from "@/components/paneles";
import { Diagnostico } from "@/components/resultados";
import { EJEMPLOS, type Ejemplo } from "@/lib/contenido";
import { useEjecucion } from "@/lib/ejecucion";
import { FONDO } from "@/lib/tintas";

export default function Ejemplos() {
  const [elegido, setElegido] = useState<Ejemplo>(EJEMPLOS[0]);
  const vistaPrevia = useRef<HTMLElement>(null);
  const { respuesta, errorConexion, ejecutando, correr } = useEjecucion();

  useEffect(() => {
    correr(elegido.codigo);
  }, [elegido, correr]);

  const seleccionar = (ejemplo: Ejemplo) => {
    setElegido(ejemplo);
    if (window.matchMedia("(max-width: 1023px)").matches) {
      const movimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      vistaPrevia.current?.focus({ preventScroll: true });
      vistaPrevia.current?.scrollIntoView({ behavior: movimiento, block: "start" });
    }
  };

  return (
    <Paneles id="ejemplos" iniciales={[54, 46]} minimos={[360, 380]} className="flex-1">
      <div className="h-full min-h-0 overflow-y-auto bg-papel px-4 py-8 text-tinta lg:px-10 lg:py-10">
        <h1 className="letra-cartel text-titular text-tinta">Repertorio</h1>
        <p className="mt-3 max-w-[56ch] text-cuerpo text-humo">
          Programas reales que el compilador ejecuta. Elige uno para ver su código y su resultado. Ábrelo en el editor
          para cambiarlo.
        </p>
        <a
          href="#vista-previa"
          className="etiqueta mt-4 inline-block border-2 border-tinta px-3 py-2 text-tinta lg:hidden"
        >
          Ver la vista previa ↓
        </a>
        <ul className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-4" aria-label="Ejemplos">
          {EJEMPLOS.map((ejemplo) => {
            const activo = ejemplo.id === elegido.id;
            return (
              <li key={ejemplo.id}>
                <button
                  type="button"
                  aria-pressed={activo}
                  onClick={() => seleccionar(ejemplo)}
                  className={`group flex h-full w-full flex-col border-2 text-left transition-colors duration-150 ${
                    activo ? "border-tinta bg-tinta text-papel" : "border-tinta bg-papel hover:bg-papel-2"
                  }`}
                >
                  <span
                    className={`flex items-end justify-between gap-3 px-4 pt-4 transition-[padding] duration-150 group-hover:pb-5 ${FONDO[ejemplo.tinta]} ${
                      activo ? "pb-5" : "pb-3"
                    }`}
                  >
                    <span className="letra-cartel text-[1.875rem] leading-[0.95] text-tinta">{ejemplo.titulo}</span>
                    <span aria-hidden="true" className="shrink-0 text-[1.5rem] font-bold text-tinta transition-transform duration-150 group-hover:translate-y-1 lg:hidden">↓</span>
                    <span aria-hidden="true" className="hidden shrink-0 text-[1.5rem] font-bold text-tinta transition-transform duration-150 group-hover:translate-x-1 lg:block">→</span>
                  </span>
                  <span className="flex flex-1 flex-col gap-3 px-4 py-4">
                    <span className={`text-cuerpo-sm ${activo ? "text-humo-claro" : "text-humo"}`}>{ejemplo.resumen}</span>
                    <span className={`mt-auto font-codigo text-[0.8125rem] ${activo ? "text-amarillo" : "text-tinta"}`}>
                      {ejemplo.concepto}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <aside
        ref={vistaPrevia}
        id="vista-previa"
        tabIndex={-1}
        aria-label="Vista previa"
        className="flex h-full min-h-0 flex-col border-t-2 border-tinta-3 bg-tinta lg:border-t-0"
      >
        <div className={`px-5 py-4 ${FONDO[elegido.tinta]}`}>
          <p className="etiqueta text-[0.8125rem] text-tinta">Vista previa</p>
          <h2 className="letra-cartel mt-1 text-[2.5rem] leading-[0.9] text-tinta">{elegido.titulo}</h2>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <CodigoResaltado codigo={elegido.codigo} />
          <div className="border-t-2 border-tinta-3 px-5 py-5">
            <p className="etiqueta mb-3 text-[0.8125rem] text-humo-claro">Resultado real</p>
            {ejecutando && <p className="etiqueta text-verde">Compilando…</p>}
            {errorConexion && <Diagnostico categoria="conexion" mensaje={errorConexion} />}
            {!ejecutando && respuesta && (
              <div className="flex flex-col gap-4">
                {respuesta.salida.length > 0 && (
                  <pre className="whitespace-pre-wrap font-codigo text-[1.0625rem] leading-relaxed text-papel">
                    {respuesta.salida.join("\n")}
                  </pre>
                )}
                {respuesta.registros.length > 0 && (
                  <p className="text-cuerpo-sm text-humo-claro">
                    {respuesta.registros.length} filas en el panel Registros.
                  </p>
                )}
                {respuesta.diagnosticos.map((d, i) => (
                  <Diagnostico key={i} categoria={d.categoria} mensaje={d.mensaje} linea={d.linea} columna={d.columna} />
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="flex gap-px border-t-2 border-tinta-3">
          <Link
            href={`/editor?ejemplo=${elegido.id}`}
            className="etiqueta flex flex-1 items-center justify-center gap-2 bg-verde px-5 py-4 text-tinta transition-colors hover:bg-papel"
          >
            Abrir en el editor →
          </Link>
        </div>
      </aside>
    </Paneles>
  );
}
