import type { Metadata } from "next";

import Cabecera from "@/components/cabecera";
import { EjemplosCliente } from "@/components/clientes";

export const metadata: Metadata = { title: "Ejemplos" };

export default function PaginaEjemplos() {
  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <Cabecera compacta />
      <EjemplosCliente />
    </div>
  );
}
