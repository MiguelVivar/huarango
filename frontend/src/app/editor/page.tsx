import type { Metadata } from "next";
import { Suspense } from "react";

import Cabecera from "@/components/cabecera";
import { EditorSoloCliente } from "@/components/clientes";

export const metadata: Metadata = { title: "Editor" };

export default function PaginaEditor() {
  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <Cabecera compacta />
      <Suspense>
        <EditorSoloCliente />
      </Suspense>
    </div>
  );
}
