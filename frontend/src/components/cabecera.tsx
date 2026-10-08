"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { Tinta } from "@/lib/contenido";
import { FONDO } from "@/lib/tintas";

const SECCIONES: { href: string; nombre: string; tinta: Tinta }[] = [
  { href: "/editor", nombre: "Editor", tinta: "verde" },
  { href: "/ejemplos", nombre: "Ejemplos", tinta: "naranja" },
  { href: "/aprende", nombre: "Aprende", tinta: "amarillo" },
  { href: "/docs", nombre: "Docs", tinta: "celeste" },
];

export function tintaDeRuta(ruta: string): Tinta {
  return SECCIONES.find((s) => ruta.startsWith(s.href))?.tinta ?? "fucsia";
}

export default function Cabecera({ compacta = false }: { compacta?: boolean }) {
  const ruta = usePathname();
  const tinta = tintaDeRuta(ruta);

  return (
    <header className="relative z-20 bg-tinta">
      <div
        className={`flex flex-wrap items-center gap-x-8 gap-y-2 ${compacta ? "px-4 py-2.5 lg:px-6" : "contenedor py-3"}`}
      >
        <Link href="/" className="letra-cartel degradado-chicha text-[2rem] leading-none tracking-tight" aria-label="Huarango, inicio">
          Huarango
        </Link>
        <nav aria-label="Secciones" className="sin-barra order-last -mx-3 flex basis-full items-center gap-1 overflow-x-auto overflow-y-hidden sm:order-none sm:mx-0 sm:flex-1 sm:basis-auto sm:overflow-visible">
          {SECCIONES.map((s) => {
            const activa = ruta.startsWith(s.href);
            return (
              <Link
                key={s.href}
                href={s.href}
                aria-current={activa ? "page" : undefined}
                className={`etiqueta relative shrink-0 px-3 pb-3 pt-2.5 transition-colors duration-150 ${
                  activa ? "text-papel" : "text-humo-claro hover:text-papel"
                }`}
              >
                {s.nombre}
                <span
                  aria-hidden
                  className={`absolute inset-x-3 bottom-0 h-1.5 transition-transform duration-150 ${FONDO[s.tinta]} ${
                    activa ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              </Link>
            );
          })}
        </nav>
        {!ruta.startsWith("/editor") && (
          <Link
            href="/editor"
            className="etiqueta ml-auto bg-verde px-4 py-2.5 text-tinta transition-colors duration-150 hover:bg-papel sm:ml-0"
          >
            Abrir editor
          </Link>
        )}
      </div>
      <div aria-hidden className={`h-1.5 ${FONDO[tinta]}`} />
    </header>
  );
}
