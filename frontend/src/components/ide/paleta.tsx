"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { IconoHua } from "@/components/ide/iconos";
import type { Comando, Menu } from "@/components/ide/menus";
import { filtrar } from "@/lib/ide";

export type ArchivoPaleta = { id: string; nombre: string; ruta: string };

type Props = {
  /** «>» abre en modo comandos (Ctrl+Mayús+P); vacío, en modo archivos (Ctrl+P); «:» en ir a línea (Ctrl+G). */
  inicial: string;
  /** Los comandos de la paleta son los mismos de la barra de menús, con su menú como categoría. */
  menus: Menu[];
  extra: Comando[];
  archivos: ArchivoPaleta[];
  lineas: number;
  alAbrirArchivo: (id: string) => void;
  alIrALinea: (linea: number) => void;
  alCerrar: () => void;
};

function Resaltado({ texto, posiciones }: { texto: string; posiciones: number[] }) {
  if (posiciones.length === 0) return <>{texto}</>;
  const marcas = new Set(posiciones);
  return (
    <>
      {[...texto].map((letra, i) =>
        marcas.has(i) ? (
          <b key={i} className="font-bold text-amarillo">
            {letra}
          </b>
        ) : (
          letra
        ),
      )}
    </>
  );
}

/** Paleta de comandos al estilo VS Code: archivos, comandos con «>» e ir a línea con «:». */
export default function Paleta({ inicial, menus, extra, archivos, lineas, alAbrirArchivo, alIrALinea, alCerrar }: Props) {
  const [texto, setTexto] = useState(inicial);
  const [indice, setIndice] = useState(0);
  const campo = useRef<HTMLInputElement>(null);
  const lista = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = campo.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);

  const comandos = useMemo(
    () => [...menus.flatMap((m) => m.items.filter((i): i is Comando => i !== "-").map((i) => ({ ...i, categoria: m.etiqueta }))), ...extra],
    [menus, extra],
  );
  const modo = texto.startsWith(">") ? "comandos" : texto.startsWith(":") ? "linea" : "archivos";
  const consulta = modo === "archivos" ? texto : texto.slice(1).trim();

  const filas = useMemo(() => {
    if (modo === "comandos") {
      return filtrar(
        comandos.filter((c) => c.habilitado !== false),
        consulta,
        (c) => (c.categoria ? `${c.categoria}: ${c.titulo}` : c.titulo),
      ).map(({ item, posiciones }) => ({
        clave: item.id,
        principal: item.categoria ? `${item.categoria}: ${item.titulo}` : item.titulo,
        posiciones,
        secundario: item.atajo,
        archivo: false,
        hacer: () => item.ejecutar(),
      }));
    }
    if (modo === "archivos") {
      return filtrar(archivos, consulta, (a) => a.ruta).map(({ item, posiciones }) => ({
        clave: item.id,
        principal: item.ruta,
        posiciones,
        secundario: undefined,
        archivo: true,
        hacer: () => alAbrirArchivo(item.id),
      }));
    }
    return [];
  }, [modo, consulta, comandos, archivos, alAbrirArchivo]);

  const linea = Number.parseInt(consulta, 10);
  const lineaValida = modo === "linea" && Number.isInteger(linea) && linea >= 1 && linea <= lineas;
  const seleccion = Math.min(indice, Math.max(0, filas.length - 1));

  useEffect(() => {
    lista.current?.querySelector(`[data-indice="${seleccion}"]`)?.scrollIntoView({ block: "nearest" });
  }, [seleccion]);

  const aceptar = (i = seleccion) => {
    if (modo === "linea") {
      if (!lineaValida) return;
      alCerrar();
      alIrALinea(linea);
      return;
    }
    const fila = filas[i];
    if (!fila) return;
    alCerrar();
    requestAnimationFrame(fila.hacer);
  };

  return (
    <div className="fixed inset-0 z-50" onPointerDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <div
        role="dialog"
        aria-label="Paleta de comandos"
        className="mx-auto mt-[3.25rem] flex max-h-[min(28rem,70dvh)] w-[min(38rem,calc(100vw-1.5rem))] flex-col border border-humo bg-tinta-2"
      >
        <div className="p-1.5">
          <input
            ref={campo}
            value={texto}
            role="combobox"
            aria-expanded="true"
            aria-controls="paleta-lista"
            aria-activedescendant={filas[seleccion] ? `paleta-${seleccion}` : undefined}
            aria-label="Buscar archivos, comandos (>) o línea (:)"
            spellCheck={false}
            onChange={(e) => {
              setTexto(e.target.value);
              setIndice(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") setIndice((seleccion + 1) % Math.max(1, filas.length));
              else if (e.key === "ArrowUp") setIndice((seleccion - 1 + filas.length) % Math.max(1, filas.length));
              else if (e.key === "Enter") aceptar();
              else if (e.key === "Escape") alCerrar();
              else return;
              e.preventDefault();
              e.stopPropagation();
            }}
            placeholder={modo === "archivos" ? "Buscar archivos por nombre · escribe > para comandos · : para ir a una línea" : ""}
            className="w-full border border-celeste bg-tinta px-2.5 py-1.5 font-codigo text-[0.875rem] text-papel outline-none placeholder:text-humo-claro"
          />
        </div>
        {modo === "linea" ? (
          <p className="px-3 pb-3 pt-1 text-[0.8125rem] text-humo-claro">
            {lineaValida
              ? `Ir a la línea ${linea}. Enter para confirmar.`
              : `Escribe un número de línea entre 1 y ${lineas} y presiona Enter.`}
          </p>
        ) : (
          <div ref={lista} id="paleta-lista" role="listbox" aria-label="Resultados" className="min-h-0 overflow-y-auto pb-1">
            {filas.length === 0 && (
              <p className="px-3 py-2 text-[0.8125rem] text-humo-claro">
                {modo === "comandos" ? "Ningún comando coincide." : archivos.length === 0 ? "El proyecto no tiene archivos." : "Ningún archivo coincide."}
              </p>
            )}
            {filas.map((f, i) => (
              <div
                key={f.clave}
                id={`paleta-${i}`}
                data-indice={i}
                role="option"
                aria-selected={i === seleccion}
                onPointerMove={() => i !== seleccion && setIndice(i)}
                onClick={() => aceptar(i)}
                className={`mx-1.5 flex cursor-pointer items-center gap-2 px-2 py-1 text-[0.8125rem] ${
                  i === seleccion ? "bg-tinta-3 text-papel shadow-[inset_2px_0_0_var(--color-celeste)]" : "text-humo-claro"
                }`}
              >
                {f.archivo && <IconoHua className="size-4 shrink-0 text-verde" />}
                <span className={`min-w-0 flex-1 truncate ${f.archivo ? "font-codigo" : ""} ${i === seleccion ? "text-papel" : "text-papel/90"}`}>
                  <Resaltado texto={f.principal} posiciones={f.posiciones} />
                </span>
                {f.secundario && <kbd className="shrink-0 font-codigo text-[0.75rem] text-humo-claro">{f.secundario}</kbd>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
