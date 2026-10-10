"use client";

import { useMemo, useRef, useState } from "react";

import { IconoHua } from "@/components/ide/iconos";
import type { Espacio } from "@/lib/espacio";
import { buscarEnEspacio } from "@/lib/ide";

type Props = {
  espacio: Espacio;
  alIr: (id: string, linea: number, columna: number) => void;
};

/** Vista Buscar (Ctrl+Mayús+F): texto literal en todos los archivos, agrupado por archivo como en VS Code. */
export default function Busqueda({ espacio, alIr }: Props) {
  const [consulta, setConsulta] = useState("");
  const [mayusculas, setMayusculas] = useState(false);
  const [plegados, setPlegados] = useState<Set<string>>(new Set());
  const campo = useRef<HTMLInputElement>(null);
  const { resultados, total, recortado } = useMemo(() => buscarEnEspacio(espacio, consulta, mayusculas), [espacio, consulta, mayusculas]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-3 pb-2 pt-1">
        <div className="flex items-center border border-tinta-3 bg-tinta focus-within:border-celeste">
          <input
            ref={campo}
            id="campo-busqueda"
            value={consulta}
            onChange={(e) => setConsulta(e.target.value)}
            placeholder="Buscar"
            aria-label="Buscar en todos los archivos"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent px-2 py-1 font-codigo text-[0.8125rem] text-papel outline-none placeholder:font-cuerpo placeholder:text-humo-claro"
          />
          <button
            type="button"
            aria-pressed={mayusculas}
            title="Distinguir mayúsculas y minúsculas"
            aria-label="Distinguir mayúsculas y minúsculas"
            onClick={() => setMayusculas((m) => !m)}
            className="mr-0.5 grid h-5 w-6 place-items-center font-codigo text-[0.75rem] text-humo-claro outline-offset-0 hover:bg-tinta-3 aria-pressed:bg-celeste/20 aria-pressed:text-celeste aria-pressed:outline aria-pressed:outline-1 aria-pressed:outline-celeste"
          >
            Aa
          </button>
        </div>
        <p role="status" className="mt-2 text-[0.75rem] text-humo-claro">
          {consulta === ""
            ? "Busca un texto en todos los archivos del proyecto."
            : total === 0
              ? "Sin resultados."
              : `${total}${recortado ? "+" : ""} ${total === 1 ? "resultado" : "resultados"} en ${resultados.length} ${resultados.length === 1 ? "archivo" : "archivos"}`}
        </p>
      </div>
      <div role="tree" aria-label="Resultados de la búsqueda" className="min-h-0 flex-1 overflow-y-auto pb-2">
        {resultados.map((r) => {
          const abierto = !plegados.has(r.id);
          const [carpeta, nombre] = r.ruta.includes("/") ? [r.ruta.slice(0, r.ruta.lastIndexOf("/")), r.ruta.slice(r.ruta.lastIndexOf("/") + 1)] : ["", r.ruta];
          return (
            <div key={r.id} role="treeitem" aria-expanded={abierto} aria-selected={false}>
              <button
                type="button"
                onClick={() =>
                  setPlegados((p) => {
                    const n = new Set(p);
                    if (n.has(r.id)) n.delete(r.id);
                    else n.add(r.id);
                    return n;
                  })
                }
                className="flex w-full items-center gap-1.5 py-[3px] pl-2 pr-3 text-left text-[0.8125rem] text-papel hover:bg-tinta-3/60"
              >
                <span aria-hidden className="w-3 text-center text-[0.625rem] text-humo-claro">
                  {abierto ? "▾" : "▸"}
                </span>
                <IconoHua className="size-4 shrink-0 text-verde" />
                <span className="truncate">{nombre}</span>
                {carpeta && <span className="truncate text-[0.75rem] text-humo-claro">{carpeta}</span>}
                <span className="ml-auto bg-tinta-3 px-1.5 font-codigo text-[0.6875rem] text-papel">{r.coincidencias.length}</span>
              </button>
              {abierto && (
                <div role="group">
                  {r.coincidencias.map((c, i) => {
                    // Se recorta el inicio de líneas largas para que la coincidencia quede a la vista.
                    const corte = Math.max(0, c.columna - 1 - 18);
                    const antes = (corte > 0 ? "…" : "") + c.texto.slice(corte, c.columna - 1).trimStart();
                    const hallado = c.texto.slice(c.columna - 1, c.columna - 1 + c.longitud);
                    const despues = c.texto.slice(c.columna - 1 + c.longitud);
                    return (
                      <button
                        key={i}
                        type="button"
                        role="treeitem"
                        aria-selected={false}
                        title={`Línea ${c.linea}, columna ${c.columna}`}
                        onClick={() => alIr(r.id, c.linea, c.columna)}
                        className="flex w-full items-baseline gap-2 py-[3px] pl-10 pr-3 text-left font-codigo text-[0.8125rem] text-humo-claro hover:bg-tinta-3/60"
                      >
                        <span className="min-w-0 flex-1 truncate whitespace-pre">
                          {antes}
                          <mark className="bg-amarillo/30 text-papel outline outline-1 outline-amarillo/60">{hallado}</mark>
                          {despues}
                        </span>
                        <span className="shrink-0 text-[0.6875rem]">{c.linea}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
