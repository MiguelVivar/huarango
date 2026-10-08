import Link from "next/link";

export const INTEGRANTES = [
  "Miguel Alonso Vivar Farfán",
  "Mario Jesús Muñoz Hernández",
  "Angielina Nelith Soto Capcha",
  "Cristian Gutierrez Navarro",
  "Juan Diego Pacahas Apumayta",
];

export default function Pie() {
  return (
    <footer className="bg-tinta">
      <div aria-hidden className="grid h-3 grid-cols-5">
        <span className="bg-amarillo" />
        <span className="bg-celeste" />
        <span className="bg-naranja" />
        <span className="bg-verde" />
        <span className="bg-fucsia" />
      </div>
      <div className="contenedor flex flex-col gap-8 py-12 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="letra-cartel degradado-chicha text-[3.5rem] leading-none">Huarango</p>
          <p className="mt-3 max-w-md text-cuerpo-sm text-humo-claro">
            Proyecto Integrador del 1er parcial · Compiladores (1P35075) · UNSLG, Facultad de Ingeniería de Sistemas.
          </p>
        </div>
        <nav aria-label="Pie" className="flex flex-wrap gap-x-6 gap-y-3">
          {[
            ["/editor", "Editor"],
            ["/ejemplos", "Ejemplos"],
            ["/aprende", "Aprende"],
            ["/docs", "Documentación"],
            ["/docs#como-funciona", "Cómo funciona"],
          ].map(([href, texto]) => (
            <Link key={href} href={href} className="etiqueta text-humo-claro transition-colors hover:text-amarillo">
              {texto}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
