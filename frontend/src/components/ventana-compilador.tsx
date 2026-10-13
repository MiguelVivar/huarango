"use client";

/*
 * Ventana aparte con las vistas del compilador. No ejecuta nada: el editor le manda cada resultado por
 * BroadcastChannel y ella le devuelve los clics en nodos para saltar a la línea.
 */
import Link from "next/link";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  CANAL_COMPILADOR,
  PestanasCompilador,
  esVistaCompilador,
  usePantallaCompleta,
  type MensajeCompilador,
  type VistaCompilador,
} from "@/components/ide/compilador";
import { IconoPantallaCompleta } from "@/components/ide/iconos";
import type { Respuesta } from "@/lib/api";

const Diagramas = dynamic(() => import("@/components/diagramas"), { ssr: false });

type Estado = { respuesta: Respuesta | null; archivo: string | null; ejecutando: boolean };

export default function VentanaCompilador() {
  const params = useSearchParams();
  const inicial = params.get("vista");
  const [vista, setVista] = useState<VistaCompilador>(esVistaCompilador(inicial) ? inicial : "arbol");
  const [estado, setEstado] = useState<Estado | null>(null);
  const [sinEditor, setSinEditor] = useState(() => typeof BroadcastChannel === "undefined");
  const canal = useRef<BroadcastChannel | null>(null);
  const marco = useRef<HTMLDivElement>(null);
  const pantallaCompleta = usePantallaCompleta(marco);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const c = new BroadcastChannel(CANAL_COMPILADOR);
    canal.current = c;
    c.onmessage = (evento: MessageEvent<MensajeCompilador>) => {
      if (evento.data?.tipo !== "resultado") return;
      const { respuesta, archivo, ejecutando } = evento.data;
      setEstado({ respuesta, archivo, ejecutando });
      setSinEditor(false);
    };
    c.postMessage({ tipo: "pedir" } satisfies MensajeCompilador);
    const espera = window.setTimeout(() => setSinEditor(true), 1200);
    return () => {
      window.clearTimeout(espera);
      c.close();
    };
  }, []);

  useEffect(() => {
    document.title = `Compilador${estado?.archivo ? ` · ${estado.archivo}` : ""} · Huarango`;
  }, [estado?.archivo]);

  const respuesta = estado?.respuesta ?? null;
  const conectado = estado !== null;
  let resumen = "Esperando al editor…";
  if (conectado) {
    if (estado.ejecutando) resumen = "Ejecutando…";
    else if (!respuesta) resumen = "Ejecuta un programa en el editor (Ctrl+Enter): esta ventana se actualiza sola.";
    else resumen = respuesta.exito ? `✓ terminó bien en ${respuesta.duracion_ms} ms` : `✗ ${respuesta.diagnosticos.length} problema(s) en la etapa ${respuesta.etapa}`;
  }

  return (
    <div ref={marco} className="flex h-dvh flex-col overflow-hidden bg-tinta text-papel">
      <header className="flex h-[2.1875rem] shrink-0 items-stretch border-b border-tinta-3 bg-tinta pr-1">
        <Link href="/editor" target="_blank" rel="noopener" aria-label="Ir al editor de Huarango" title="Ir al editor" className="grid w-12 shrink-0 place-items-center outline-offset-[-3px] hover:bg-tinta-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" className="size-[1.375rem]" />
        </Link>
        <h1 className="sr-only">Vistas del compilador</h1>
        <PestanasCompilador activa={vista} alCambiar={setVista} />
        <p className="hidden min-w-0 items-center truncate px-3 font-codigo text-[0.75rem] text-humo-claro sm:flex">
          {estado?.archivo && <span className="mr-2 text-papel">{estado.archivo}</span>}
          <span className={respuesta && !estado?.ejecutando ? (respuesta.exito ? "text-verde" : "text-fucsia") : undefined}>{resumen}</span>
        </p>
        {pantallaCompleta.disponible && (
          <button
            type="button"
            aria-label={pantallaCompleta.activa ? "Salir de pantalla completa (Esc)" : "Pantalla completa"}
            title={pantallaCompleta.activa ? "Salir de pantalla completa (Esc)" : "Pantalla completa"}
            aria-pressed={pantallaCompleta.activa}
            onClick={pantallaCompleta.alternar}
            className="grid size-[2.1875rem] shrink-0 place-items-center text-humo-claro outline-offset-[-3px] hover:bg-tinta-3 hover:text-papel"
          >
            <IconoPantallaCompleta activa={pantallaCompleta.activa} className="size-4" />
          </button>
        )}
      </header>
      <main className="flex min-h-0 flex-1 flex-col bg-tinta-2">
        {sinEditor && !conectado ? (
          <div className="m-auto max-w-md p-6 text-center">
            <p className="text-cuerpo text-papel">Esta ventana muestra lo que ejecutas en el editor.</p>
            <p className="mt-2 text-cuerpo-sm text-humo-claro">
              Abre el editor en otra pestaña o ventana y ejecuta un programa; el árbol aparece aquí sin recargar.
            </p>
            <Link href="/editor" target="_blank" rel="noopener" className="mt-5 inline-block bg-verde px-4 py-2 font-bold text-tinta">
              Abrir el editor
            </Link>
          </div>
        ) : (
          <Diagramas
            arbol={respuesta?.arbol ?? null}
            arbolTexto={respuesta?.arbol_texto ?? null}
            derivacion={respuesta?.derivacion ?? null}
            motivoSinDerivacion={respuesta?.traza?.motivo}
            vista={vista}
            alSaltar={(linea) => canal.current?.postMessage({ tipo: "saltar", linea } satisfies MensajeCompilador)}
          />
        )}
      </main>
    </div>
  );
}

