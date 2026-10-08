"use client";

import dynamic from "next/dynamic";

function Cargando() {
  return <div className="grid flex-1 place-items-center bg-tinta-2 font-codigo text-humo-claro">Preparando…</div>;
}

export const EditorSoloCliente = dynamic(() => import("@/components/editor-solo"), { ssr: false, loading: Cargando });
export const AprendeCliente = dynamic(() => import("@/components/aprende"), { ssr: false, loading: Cargando });
export const EjemplosCliente = dynamic(() => import("@/components/ejemplos"), { ssr: false, loading: Cargando });
