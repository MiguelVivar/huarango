"use client";

/*
 * Las vistas del compilador (árbol, texto, flujo y derivación) fuera del panel lateral: pestañas compartidas,
 * pantalla completa y el canal con el que el editor alimenta la ventana aparte /compilador.
 */
import { useCallback, useEffect, useState, type RefObject } from "react";

import { IconoArbol, IconoDerivacion, IconoFlujo, IconoTextoArbol } from "@/components/ide/iconos";
import type { Respuesta } from "@/lib/api";

export type VistaCompilador = "arbol" | "texto" | "flujo" | "derivacion";

export const VISTAS_COMPILADOR: { id: VistaCompilador; nombre: string; Icono: typeof IconoArbol }[] = [
  { id: "arbol", nombre: "Árbol", Icono: IconoArbol },
  { id: "texto", nombre: "Texto", Icono: IconoTextoArbol },
  { id: "flujo", nombre: "Flujo", Icono: IconoFlujo },
  { id: "derivacion", nombre: "Derivación", Icono: IconoDerivacion },
];

export function esVistaCompilador(valor: unknown): valor is VistaCompilador {
  return VISTAS_COMPILADOR.some((v) => v.id === valor);
}

export function PestanasCompilador({ activa, alCambiar }: { activa: VistaCompilador; alCambiar: (v: VistaCompilador) => void }) {
  return (
    <div role="tablist" aria-label="Vista del compilador" className="flex h-full min-w-0 flex-1 items-stretch">
      {VISTAS_COMPILADOR.map((v) => {
        const seleccionada = activa === v.id;
        return (
          <button
            key={v.id}
            type="button"
            role="tab"
            aria-selected={seleccionada}
            onClick={() => alCambiar(v.id)}
            className={`relative flex items-center gap-1 px-1.5 text-[0.8125rem] outline-offset-[-3px] ${seleccionada ? "text-papel" : "text-humo-claro hover:text-papel"}`}
          >
            <v.Icono className="size-4" />
            {v.nombre}
            {seleccionada && <span aria-hidden className="absolute inset-x-1.5 bottom-1 h-px bg-papel" />}
          </button>
        );
      })}
    </div>
  );
}

/** Pantalla completa de un elemento con la Fullscreen API; Esc la cierra (lo maneja el navegador). */
export function usePantallaCompleta(elemento: RefObject<HTMLElement | null>) {
  const [activa, setActiva] = useState(false);
  // Solo se usa en componentes sin SSR: document existe desde el primer render.
  const [disponible] = useState(() => typeof document !== "undefined" && !!document.fullscreenEnabled);

  useEffect(() => {
    const cambio = () => setActiva(!!elemento.current && document.fullscreenElement === elemento.current);
    document.addEventListener("fullscreenchange", cambio);
    return () => document.removeEventListener("fullscreenchange", cambio);
  }, [elemento]);

  const alternar = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void elemento.current?.requestFullscreen().catch(() => {});
  }, [elemento]);

  return { activa, disponible, alternar };
}

/* ---------- Canal entre el editor y la ventana /compilador ---------- */

export const CANAL_COMPILADOR = "huarango:compilador";
export const NOMBRE_VENTANA = "huarango-compilador";

export type MensajeCompilador =
  | { tipo: "pedir" }
  | { tipo: "resultado"; respuesta: Respuesta | null; archivo: string | null; ejecutando: boolean }
  | { tipo: "saltar"; linea: number };

export function abrirVentanaCompilador(vista: VistaCompilador) {
  const ancho = Math.min(1280, Math.round(window.screen.availWidth * 0.8));
  const alto = Math.min(900, Math.round(window.screen.availHeight * 0.85));
  return window.open(`/compilador?vista=${vista}`, NOMBRE_VENTANA, `popup,width=${ancho},height=${alto}`);
}
