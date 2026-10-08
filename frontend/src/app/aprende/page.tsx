import type { Metadata } from "next";

import Cabecera from "@/components/cabecera";
import { AprendeCliente } from "@/components/clientes";

export const metadata: Metadata = { title: "Aprende" };

export default function PaginaAprende() {
  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <Cabecera compacta />
      <AprendeCliente />
    </div>
  );
}
