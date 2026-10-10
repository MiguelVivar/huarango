"use client";

import { useEffect, useRef, useState } from "react";

import { IconoMenu } from "@/components/ide/iconos";

export type Comando = {
  id: string;
  titulo: string;
  /** Prefijo en la paleta, como «Ver: » en VS Code. */
  categoria?: string;
  atajo?: string;
  ejecutar: () => void;
  habilitado?: boolean;
  /** Para opciones que se activan y desactivan (minimapa, paneles). */
  marcado?: boolean;
};

export type Menu = { etiqueta: string; items: (Comando | "-")[] };

function Opciones({ items, alElegir, etiqueta }: { items: (Comando | "-")[]; alElegir: (c: Comando) => void; etiqueta: string }) {
  return (
    <>
      {items.map((item, i) =>
        item === "-" ? (
          <div key={`sep-${i}`} role="separator" className="mx-2.5 my-1 h-px bg-tinta-3" />
        ) : (
          <button
            key={item.id}
            type="button"
            role={item.marcado === undefined ? "menuitem" : "menuitemcheckbox"}
            aria-checked={item.marcado}
            aria-disabled={item.habilitado === false}
            data-menu={etiqueta}
            onClick={() => item.habilitado !== false && alElegir(item)}
            className="mx-1 grid w-[calc(100%-0.5rem)] grid-cols-[1.25rem_1fr_auto] items-center gap-2 px-2 py-[0.3rem] text-left text-[0.8125rem] text-papel outline-none hover:bg-tinta-3 focus-visible:bg-tinta-3 aria-disabled:text-humo aria-disabled:hover:bg-transparent"
          >
            <span aria-hidden className="text-center text-amarillo">
              {item.marcado ? "✓" : ""}
            </span>
            <span className="truncate">{item.titulo}</span>
            {item.atajo && <kbd className="font-codigo text-[0.75rem] text-humo-claro">{item.atajo}</kbd>}
          </button>
        ),
      )}
    </>
  );
}

// Plano como el resto del cartel: la capa flotante se separa con un borde más claro, no con sombra.
const CAJA = "fixed z-50 min-w-60 border border-humo bg-tinta-2 py-1";

/** Barra de menús de escritorio (Archivo, Editar, …) que en pantallas angostas se pliega en un botón ≡. */
export default function BarraMenus({ menus, compacta }: { menus: Menu[]; compacta: boolean }) {
  const [abierto, setAbierto] = useState<number | null>(null);
  const [posicion, setPosicion] = useState({ x: 0, y: 0 });
  const botones = useRef<(HTMLButtonElement | null)[]>([]);
  const caja = useRef<HTMLDivElement>(null);

  const abrir = (i: number, enfocar = false) => {
    const r = botones.current[compacta ? 0 : i]?.getBoundingClientRect();
    if (r) setPosicion({ x: r.left, y: r.bottom });
    setAbierto(i);
    if (enfocar) requestAnimationFrame(() => caja.current?.querySelector<HTMLButtonElement>("[role^=menuitem]:not([aria-disabled=true])")?.focus());
  };
  const cerrar = (devolverFoco = false) => {
    if (devolverFoco && abierto !== null) botones.current[compacta ? 0 : abierto]?.focus();
    setAbierto(null);
  };

  useEffect(() => {
    if (abierto === null) return;
    const fuera = (e: PointerEvent) => {
      const t = e.target as Node;
      if (caja.current?.contains(t) || botones.current.some((b) => b?.contains(t))) return;
      setAbierto(null);
    };
    const salir = () => setAbierto(null);
    window.addEventListener("pointerdown", fuera, true);
    window.addEventListener("blur", salir);
    window.addEventListener("resize", salir);
    return () => {
      window.removeEventListener("pointerdown", fuera, true);
      window.removeEventListener("blur", salir);
      window.removeEventListener("resize", salir);
    };
  }, [abierto]);

  const elegir = (c: Comando) => {
    setAbierto(null);
    // El menú se cierra antes de ejecutar: así el foco puede ir al editor o a un campo nuevo.
    requestAnimationFrame(() => c.ejecutar());
  };

  const teclado = (e: React.KeyboardEvent) => {
    if (abierto === null) return;
    const items = Array.from(caja.current?.querySelectorAll<HTMLButtonElement>("[role^=menuitem]:not([aria-disabled=true])") ?? []);
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "Escape") cerrar(true);
    else if (e.key === "ArrowDown") items[(i + 1) % items.length]?.focus();
    else if (e.key === "ArrowUp") items[(i - 1 + items.length) % items.length]?.focus();
    else if (e.key === "Home") items[0]?.focus();
    else if (e.key === "End") items[items.length - 1]?.focus();
    else if (!compacta && e.key === "ArrowRight") abrir((abierto + 1) % menus.length, true);
    else if (!compacta && e.key === "ArrowLeft") abrir((abierto - 1 + menus.length) % menus.length, true);
    else if (e.key === "Tab") cerrar();
    else return;
    e.preventDefault();
  };

  const desplegable =
    abierto !== null ? (
      <div
        ref={caja}
        role="menu"
        aria-label={compacta ? "Menú de la aplicación" : menus[abierto].etiqueta}
        onKeyDown={teclado}
        className={`${CAJA} ${compacta ? "max-h-[75dvh] overflow-y-auto" : ""}`}
        style={{ left: Math.min(posicion.x, window.innerWidth - 260), top: posicion.y }}
      >
        {compacta ? (
          menus.map((m) => (
            <div key={m.etiqueta} role="group" aria-label={m.etiqueta}>
              <p className="etiqueta px-3 pb-1 pt-2 text-[0.6875rem] text-humo-claro">{m.etiqueta}</p>
              <Opciones items={m.items.filter((x) => x !== "-")} alElegir={elegir} etiqueta={m.etiqueta} />
            </div>
          ))
        ) : (
          <Opciones items={menus[abierto].items} alElegir={elegir} etiqueta={menus[abierto].etiqueta} />
        )}
      </div>
    ) : null;

  if (compacta) {
    return (
      <div onKeyDown={teclado}>
        <button
          ref={(b) => {
            botones.current[0] = b;
          }}
          type="button"
          aria-haspopup="menu"
          aria-expanded={abierto !== null}
          aria-label="Menú de la aplicación"
          title="Menú de la aplicación"
          onClick={() => (abierto === null ? abrir(0, true) : cerrar())}
          className="grid h-[2.1875rem] w-9 place-items-center text-humo-claro hover:bg-tinta-3 hover:text-papel aria-expanded:bg-tinta-3 aria-expanded:text-papel"
        >
          <IconoMenu className="size-4" />
        </button>
        {desplegable}
      </div>
    );
  }

  return (
    <div role="menubar" aria-label="Menú de la aplicación" className="flex h-full items-stretch" onKeyDown={teclado}>
      {menus.map((m, i) => (
        <button
          key={m.etiqueta}
          ref={(b) => {
            botones.current[i] = b;
          }}
          type="button"
          role="menuitem"
          aria-haspopup="menu"
          aria-expanded={abierto === i}
          onClick={() => (abierto === i ? cerrar() : abrir(i))}
          onPointerEnter={() => abierto !== null && abierto !== i && abrir(i)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              abrir(i, true);
            } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
              e.preventDefault();
              e.stopPropagation();
              botones.current[(i + (e.key === "ArrowRight" ? 1 : -1) + menus.length) % menus.length]?.focus();
            }
          }}
          className="px-2 text-[0.8125rem] text-humo-claro outline-offset-[-3px] hover:bg-tinta-3 hover:text-papel aria-expanded:bg-tinta-3 aria-expanded:text-papel"
        >
          {m.etiqueta}
        </button>
      ))}
      {desplegable}
    </div>
  );
}
