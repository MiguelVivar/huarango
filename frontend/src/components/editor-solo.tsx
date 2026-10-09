"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import BotonEjecutar from "@/components/boton-ejecutar";
import type { Salto } from "@/components/editor-codigo";
import Paneles from "@/components/paneles";
import Resultados from "@/components/resultados";
import { EJEMPLOS, PROGRAMA_INICIAL, buscarEjemplo } from "@/lib/contenido";
import { borrarLocal, guardarLocal, leerLocal, useEjecucion } from "@/lib/ejecucion";

const EditorCodigo = dynamic(() => import("@/components/editor-codigo"), { ssr: false });

export const CLAVE_EDITOR = "huarango:editor";

function programaInicial(params: URLSearchParams) {
  const ejemplo = buscarEjemplo(params.get("ejemplo"));
  if (ejemplo) return { codigo: ejemplo.codigo, origen: ejemplo.titulo };
  const codigo = params.get("codigo");
  if (codigo) return { codigo, origen: "Fragmento de la documentación" };
  const borrador = leerLocal(CLAVE_EDITOR);
  if (borrador) return { codigo: borrador, origen: null };
  return { codigo: PROGRAMA_INICIAL, origen: null };
}

export default function EditorSolo() {
  const params = useSearchParams();
  const [inicial] = useState(() => programaInicial(new URLSearchParams(params.toString())));
  const [codigo, setCodigo] = useState(inicial.codigo);
  const [origen, setOrigen] = useState<string | null>(inicial.origen);
  const [aviso, setAviso] = useState<string | null>(null);
  const [salto, setSalto] = useState<Salto | null>(null);
  const { respuesta, errorConexion, ejecutando, correr, limpiar } = useEjecucion({ traza: true });
  const zonaResultados = useRef<HTMLDivElement>(null);
  const saltar = useCallback((linea: number) => setSalto((s) => ({ linea, vez: (s?.vez ?? 0) + 1 })), []);

  useEffect(() => {
    if (inicial.origen) {
      guardarLocal(CLAVE_EDITOR, inicial.codigo);
      window.history.replaceState(null, "", "/editor");
    }
  }, [inicial]);

  const cambiar = (valor: string) => {
    setCodigo(valor);
    guardarLocal(CLAVE_EDITOR, valor);
    limpiar();
  };

  const ejecutarActual = useCallback(async () => {
    await correr(codigo);
    // En móvil los resultados quedan debajo del editor: se llevan a la vista.
    if (window.matchMedia("(max-width: 1023px)").matches) {
      const movimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      zonaResultados.current?.scrollIntoView({ behavior: movimiento, block: "start" });
    }
  }, [codigo, correr]);

  const cargarEjemplo = (id: string) => {
    const ejemplo = buscarEjemplo(id);
    if (!ejemplo) return;
    cambiar(ejemplo.codigo);
    setOrigen(ejemplo.titulo);
  };

  const borrar = () => {
    borrarLocal(CLAVE_EDITOR);
    setCodigo(PROGRAMA_INICIAL);
    setOrigen(null);
    limpiar();
    setAviso("Borrador eliminado de este navegador.");
    window.setTimeout(() => setAviso(null), 3000);
  };

  const lineas = codigo.split("\n").length;
  const diagnosticos = respuesta?.diagnosticos ?? [];

  return (
    <div className="grid min-h-0 flex-1 grid-rows-[auto_auto_auto] lg:grid-rows-[auto_1fr_auto]">
      <div className="flex flex-wrap items-center gap-2 border-b-2 border-tinta-3 bg-tinta px-4 py-2.5 sm:gap-3 lg:px-6">
        <div className="mr-auto flex min-w-0 basis-full items-baseline gap-3 sm:basis-auto">
          <h1 className="letra-cartel text-[1.75rem] leading-none text-papel">Editor</h1>
          <span className="truncate text-cuerpo-sm text-humo-claro">{origen ?? "Tu programa"}</span>
        </div>
        <label className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
          <span className="etiqueta text-[0.8125rem] text-humo-claro">Cargar</span>
          <select
            value=""
            onChange={(e) => cargarEjemplo(e.target.value)}
            className="min-w-0 flex-1 rounded-sm border-2 border-tinta-3 bg-tinta-2 px-3 py-2 text-cuerpo-sm text-papel hover:border-humo sm:flex-none"
          >
            <option value="" disabled>
              Un ejemplo…
            </option>
            {EJEMPLOS.map((e) => (
              <option key={e.id} value={e.id}>
                {e.titulo}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={borrar}
          className="etiqueta border-2 border-tinta-3 px-4 py-2.5 text-humo-claro transition-colors hover:border-fucsia hover:text-papel"
        >
          <span className="sm:hidden">Borrar</span>
          <span className="hidden sm:inline">Borrar borrador</span>
        </button>
        <div className="w-full sm:w-auto [&>button]:w-full [&>button]:justify-center">
          <BotonEjecutar alPulsar={ejecutarActual} ejecutando={ejecutando} />
        </div>
      </div>

      <Paneles id="editor" iniciales={[57, 43]} minimos={[320, 340]} className="min-h-0">
        <div className="h-[55dvh] min-h-[300px] bg-tinta-2 lg:h-full lg:min-h-0">
          <EditorCodigo
            valor={codigo}
            diagnosticos={diagnosticos}
            alCambiar={cambiar}
            alEjecutar={ejecutarActual}
            enfocar={window.matchMedia("(min-width: 1024px)").matches}
            salto={salto}
          />
        </div>
        <div ref={zonaResultados} className="flex h-[80dvh] min-h-[420px] scroll-mt-2 flex-col border-t-2 border-tinta-3 lg:h-full lg:min-h-0 lg:border-t-0">
          <Resultados
            respuesta={respuesta}
            errorConexion={errorConexion}
            ejecutando={ejecutando}
            conDiagramas
            alSaltar={saltar}
          />
        </div>
      </Paneles>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t-2 border-tinta-3 bg-tinta px-4 py-2 text-[0.8125rem] text-humo-claro lg:px-6">
        <span className="font-codigo">{lineas} líneas</span>
        <span>{aviso ?? "Se guarda solo en este navegador."}</span>
        <Link href="/docs" className="ml-auto hover:text-celeste">
          ¿Dudas con la sintaxis? Ver la referencia →
        </Link>
      </div>
    </div>
  );
}
