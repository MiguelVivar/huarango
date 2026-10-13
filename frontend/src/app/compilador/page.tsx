import type { Metadata } from "next";
import { Suspense } from "react";

import { VentanaCompiladorCliente } from "@/components/clientes";

export const metadata: Metadata = { title: "Compilador", robots: { index: false } };

/** Ventana aparte con el árbol, el texto, el flujo y la derivación de lo que se ejecuta en el editor. */
export default function PaginaCompilador() {
  return (
    <Suspense>
      <VentanaCompiladorCliente />
    </Suspense>
  );
}
