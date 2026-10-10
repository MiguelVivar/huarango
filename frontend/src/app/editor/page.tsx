import type { Metadata } from "next";
import { Suspense } from "react";

import { IdeCliente } from "@/components/clientes";

export const metadata: Metadata = { title: "Editor" };

/** El editor es un IDE a pantalla completa: trae su propia barra de título y no usa la cabecera del sitio. */
export default function PaginaEditor() {
  return (
    <Suspense>
      <IdeCliente />
    </Suspense>
  );
}
