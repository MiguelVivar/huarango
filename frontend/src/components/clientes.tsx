"use client";

import dynamic from "next/dynamic";

function Cargando() {
  return <div className="grid flex-1 place-items-center bg-tinta-2 font-codigo text-humo-claro">Preparando…</div>;
}

function CargandoIde() {
  return <div className="h-dvh bg-tinta" />;
}

export const IdeCliente = dynamic(() => import("@/components/ide/ide"), { ssr: false, loading: CargandoIde });
export const AprendeCliente = dynamic(() => import("@/components/aprende"), { ssr: false, loading: Cargando });
export const EjemplosCliente = dynamic(() => import("@/components/ejemplos"), { ssr: false, loading: Cargando });
export const VentanaCompiladorCliente = dynamic(() => import("@/components/ventana-compilador"), { ssr: false, loading: CargandoIde });
