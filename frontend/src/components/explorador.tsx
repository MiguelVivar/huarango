"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import * as E from "@/lib/espacio";

type Accion =
  | { tipo: "crear"; padre: string | null; clase: E.Tipo; propuesto: string }
  | { tipo: "renombrar"; id: string };

type Props = {
  espacio: E.Espacio;
  alCambiar: (espacio: E.Espacio) => void;
  alAvisar: (texto: string) => void;
  alImportarArchivos: () => void;
  alImportarCarpeta: () => void;
  alSoltarExterno: (datos: DataTransfer, destino: string | null) => void;
  alExportarArchivo: (id: string) => void;
  alExportarProyecto: () => void;
};

const TIPO_ARRASTRE = "application/x-huarango-nodo";

function Icono({ tipo, abierta }: { tipo: E.Tipo; abierta?: boolean }) {
  if (tipo === "carpeta") {
    return (
      <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0 text-amarillo">
        {abierta ? (
          <path fill="currentColor" d="M1 3h5l1.5 1.5H15v2H3.2L1.6 13H1zm2.6 4.5H16L14 14H1.8z" />
        ) : (
          <path fill="currentColor" d="M1 3h5l1.5 1.5H15V13H1z" />
        )}
      </svg>
    );
  }
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0 text-verde">
      <path fill="currentColor" d="M3 1h7l3 3v11H3zm6.5 1v2.5H12M5 8h6v1H5zm0 2.5h6v1H5z" fillRule="evenodd" />
    </svg>
  );
}

function BotonBarra({ titulo, onClick, children }: { titulo: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={titulo}
      aria-label={titulo}
      onClick={onClick}
      className="grid size-7 place-items-center text-humo-claro transition-colors hover:bg-tinta-3 hover:text-papel focus-visible:bg-tinta-3 focus-visible:text-papel"
    >
      <svg aria-hidden viewBox="0 0 16 16" className="size-4">
        {children}
      </svg>
    </button>
  );
}

function CampoNombre({
  modo,
  inicial,
  tipo,
  sangria,
  alConfirmar,
  alCancelar,
}: {
  modo: "crear" | "renombrar";
  inicial: string;
  tipo: E.Tipo;
  sangria: number;
  alConfirmar: (nombre: string) => string | null;
  alCancelar: () => void;
}) {
  const [valor, setValor] = useState(inicial);
  const [error, setError] = useState<string | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const hecho = useRef(false);

  useEffect(() => {
    const el = campo.current;
    if (!el) return;
    el.focus();
    // Como en un IDE: se selecciona el nombre sin la extensión.
    const fin = tipo === "archivo" && inicial.toLowerCase().endsWith(E.EXTENSION) ? inicial.length - E.EXTENSION.length : inicial.length;
    el.setSelectionRange(0, fin);
  }, [inicial, tipo]);

  const confirmar = () => {
    if (hecho.current) return;
    if (E.confirmacionNombre(modo, valor, inicial) === "cancelar") {
      hecho.current = true;
      alCancelar();
      return;
    }
    const fallo = alConfirmar(valor);
    if (fallo) setError(fallo);
    else hecho.current = true;
  };

  return (
    <div className="py-0.5 pr-2" style={{ paddingLeft: sangria }}>
      <div className="flex items-center gap-1.5">
        <Icono tipo={tipo} />
        <input
          ref={campo}
          value={valor}
          aria-label={tipo === "carpeta" ? "Nombre de la carpeta" : "Nombre del archivo"}
          aria-invalid={!!error}
          spellCheck={false}
          onChange={(e) => {
            setValor(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") {
              e.preventDefault();
              confirmar();
            } else if (e.key === "Escape") {
              e.preventDefault();
              hecho.current = true;
              alCancelar();
            }
          }}
          onBlur={() => {
            if (error) {
              hecho.current = true;
              alCancelar();
            } else confirmar();
          }}
          className={`min-w-0 flex-1 border bg-tinta px-1.5 py-0.5 font-codigo text-[0.8125rem] text-papel outline-none ${
            error ? "border-fucsia" : "border-celeste"
          }`}
        />
      </div>
      {error && (
        <p role="alert" className="mt-1 bg-fucsia px-2 py-1 text-[0.75rem] leading-snug text-tinta">
          {error}
        </p>
      )}
    </div>
  );
}

type Menu = { x: number; y: number; id: string | null };

export default function Explorador({
  espacio,
  alCambiar,
  alAvisar,
  alImportarArchivos,
  alImportarCarpeta,
  alSoltarExterno,
  alExportarArchivo,
  alExportarProyecto,
}: Props) {
  const [seleccionado, setSeleccionado] = useState<string | null>(espacio.activo);
  const [activoPrevio, setActivoPrevio] = useState(espacio.activo);
  // Al cambiar de pestaña, la selección del árbol acompaña al archivo activo (ajuste durante el render).
  if (activoPrevio !== espacio.activo) {
    setActivoPrevio(espacio.activo);
    if (espacio.activo) setSeleccionado(espacio.activo);
  }
  const [accion, setAccion] = useState<Accion | null>(null);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const [destinoArrastre, setDestinoArrastre] = useState<string | "raiz" | null>(null);
  const arbol = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const visibles = useMemo(() => {
    const lista: { nodo: E.Nodo; nivel: number }[] = [];
    const recorrer = (padre: string | null, nivel: number) => {
      for (const nodo of E.hijos(espacio, padre)) {
        lista.push({ nodo, nivel });
        if (nodo.tipo === "carpeta" && espacio.expandidas.includes(nodo.id)) recorrer(nodo.id, nivel + 1);
      }
    };
    recorrer(null, 0);
    return lista;
  }, [espacio]);

  useEffect(() => {
    if (!menu) return;
    const cerrarMenu = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Escape") return;
      if (e.type === "pointerdown" && menuRef.current?.contains(e.target as Node)) return;
      setMenu(null);
    };
    window.addEventListener("pointerdown", cerrarMenu);
    window.addEventListener("keydown", cerrarMenu);
    window.addEventListener("blur", cerrarMenu);
    menuRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    return () => {
      window.removeEventListener("pointerdown", cerrarMenu);
      window.removeEventListener("keydown", cerrarMenu);
      window.removeEventListener("blur", cerrarMenu);
    };
  }, [menu]);

  const empezarCrear = (clase: E.Tipo, desde: string | null = seleccionado) => {
    const padre = E.carpetaDestino(espacio, desde);
    if (padre && !espacio.expandidas.includes(padre)) alCambiar(E.alternar(espacio, padre, true));
    // El nombre propuesto ya es libre en esa carpeta: Enter lo acepta sin escribir nada.
    const propuesto = E.nombreLibre(espacio, padre, clase === "archivo" ? "nuevo.hua" : "carpeta");
    setAccion({ tipo: "crear", padre, clase, propuesto });
    setMenu(null);
  };

  const confirmarCrear = (padre: string | null, clase: E.Tipo, nombre: string) => {
    const r = E.crear(espacio, padre, clase, nombre, clase === "archivo" ? "INICIO\n\nFIN\n" : "");
    if ("error" in r) return r.error;
    alCambiar(clase === "archivo" ? E.abrir(r.espacio, r.id) : r.espacio);
    setSeleccionado(r.id);
    setAccion(null);
    alAvisar(`${clase === "archivo" ? "Archivo" : "Carpeta"} «${r.espacio.nodos[r.id].nombre}» creado.`);
    return null;
  };

  const confirmarRenombrar = (id: string, nombre: string) => {
    const anterior = espacio.nodos[id]?.nombre;
    const r = E.renombrar(espacio, id, nombre);
    if ("error" in r) return r.error;
    alCambiar(r.espacio);
    setAccion(null);
    alAvisar(`«${anterior}» ahora se llama «${r.espacio.nodos[id].nombre}».`);
    arbol.current?.focus();
    return null;
  };

  const eliminarConfirmado = (id: string) => {
    const nodo = espacio.nodos[id];
    if (!nodo) return;
    alCambiar(E.eliminar(espacio, id));
    setConfirmar(null);
    setSeleccionado(null);
    alAvisar(`${nodo.tipo === "carpeta" ? "Carpeta" : "Archivo"} «${nodo.nombre}» eliminado.`);
    arbol.current?.focus();
  };

  const pedirEliminar = (id: string | null) => {
    setMenu(null);
    if (id && espacio.nodos[id]) setConfirmar(id);
  };

  const mover = (id: string, destino: string | null) => {
    const r = E.mover(espacio, id, destino);
    if ("error" in r) {
      alAvisar(r.error);
      return;
    }
    if (r.espacio !== espacio) {
      alCambiar(r.espacio);
      alAvisar(`«${espacio.nodos[id].nombre}» movido a ${destino ? `«${E.ruta(espacio, destino)}»` : "la raíz"}.`);
    }
  };

  const activar = (nodo: E.Nodo) => {
    setSeleccionado(nodo.id);
    if (nodo.tipo === "carpeta") alCambiar(E.alternar(espacio, nodo.id));
    else alCambiar(E.abrir(espacio, nodo.id));
  };

  const teclado = (e: React.KeyboardEvent) => {
    if (accion || confirmar) return;
    const indice = visibles.findIndex((v) => v.nodo.id === seleccionado);
    const actual = visibles[indice]?.nodo;
    const ir = (i: number) => {
      const destino = visibles[Math.max(0, Math.min(visibles.length - 1, i))];
      if (destino) setSeleccionado(destino.nodo.id);
    };
    switch (e.key) {
      case "ArrowDown":
        ir(indice + 1);
        break;
      case "ArrowUp":
        ir(indice === -1 ? 0 : indice - 1);
        break;
      case "Home":
        ir(0);
        break;
      case "End":
        ir(visibles.length - 1);
        break;
      case "ArrowRight":
        if (actual?.tipo === "carpeta") {
          if (!espacio.expandidas.includes(actual.id)) alCambiar(E.alternar(espacio, actual.id, true));
          else ir(indice + 1);
        }
        break;
      case "ArrowLeft":
        if (actual?.tipo === "carpeta" && espacio.expandidas.includes(actual.id)) alCambiar(E.alternar(espacio, actual.id, false));
        else if (actual?.padre) setSeleccionado(actual.padre);
        break;
      case "Enter":
      case " ":
        if (actual) activar(actual);
        break;
      case "F2":
        if (actual) setAccion({ tipo: "renombrar", id: actual.id });
        break;
      case "Delete":
        pedirEliminar(actual?.id ?? null);
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  const abrirMenu = (e: React.MouseEvent, id: string | null) => {
    e.preventDefault();
    e.stopPropagation();
    if (id) setSeleccionado(id);
    setMenu({ x: e.clientX, y: e.clientY, id });
  };

  const soltar = (e: React.DragEvent, destino: string | null) => {
    e.preventDefault();
    e.stopPropagation();
    setDestinoArrastre(null);
    const interno = e.dataTransfer.getData(TIPO_ARRASTRE);
    if (interno) mover(interno, destino);
    else if (e.dataTransfer.types.includes("Files")) alSoltarExterno(e.dataTransfer, destino);
  };

  const sobre = (e: React.DragEvent, destino: string | "raiz") => {
    if (!e.dataTransfer.types.includes(TIPO_ARRASTRE) && !e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = e.dataTransfer.types.includes(TIPO_ARRASTRE) ? "move" : "copy";
    setDestinoArrastre(destino);
  };

  const filaNueva = (padre: string | null, nivel: number) =>
    accion?.tipo === "crear" && accion.padre === padre ? (
      <CampoNombre
        key="nuevo"
        modo="crear"
        inicial={accion.propuesto}
        tipo={accion.clase}
        sangria={12 + nivel * 14}
        alConfirmar={(nombre) => confirmarCrear(padre, accion.clase, nombre)}
        alCancelar={() => setAccion(null)}
      />
    ) : null;

  const renderNivel = (padre: string | null, nivel: number): React.ReactNode => {
    const lista = E.hijos(espacio, padre);
    const filas: React.ReactNode[] = [];
    // El campo de «nuevo» se muestra arriba de la carpeta, como hacen los IDE.
    filas.push(filaNueva(padre, nivel));
    for (const nodo of lista) {
      const abierta = nodo.tipo === "carpeta" && espacio.expandidas.includes(nodo.id);
      const sangria = 12 + nivel * 14;
      if (accion?.tipo === "renombrar" && accion.id === nodo.id) {
        filas.push(
          <CampoNombre
            key={nodo.id}
            modo="renombrar"
            inicial={nodo.nombre}
            tipo={nodo.tipo}
            sangria={sangria}
            alConfirmar={(nombre) => confirmarRenombrar(nodo.id, nombre)}
            alCancelar={() => {
              setAccion(null);
              arbol.current?.focus();
            }}
          />,
        );
      } else {
        const esActivo = espacio.activo === nodo.id;
        const esSeleccionado = seleccionado === nodo.id;
        const esDestino = destinoArrastre === nodo.id;
        filas.push(
          <div
            key={nodo.id}
            id={`nodo-${nodo.id}`}
            role="treeitem"
            aria-level={nivel + 1}
            aria-selected={esSeleccionado}
            aria-expanded={nodo.tipo === "carpeta" ? abierta : undefined}
            data-ruta={E.ruta(espacio, nodo.id)}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData(TIPO_ARRASTRE, nodo.id);
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(e) => sobre(e, nodo.tipo === "carpeta" ? nodo.id : (nodo.padre ?? "raiz"))}
            onDragLeave={() => setDestinoArrastre(null)}
            onDrop={(e) => soltar(e, nodo.tipo === "carpeta" ? nodo.id : nodo.padre)}
            onClick={() => activar(nodo)}
            onContextMenu={(e) => abrirMenu(e, nodo.id)}
            title={E.ruta(espacio, nodo.id)}
            className={`group flex cursor-pointer select-none items-center gap-1.5 py-1 pr-2 text-[0.875rem] ${
              esDestino
                ? "bg-celeste/25 outline outline-1 -outline-offset-1 outline-celeste"
                : esSeleccionado
                  ? "bg-tinta-3 text-papel"
                  : "text-humo-claro hover:bg-tinta-3/60 hover:text-papel"
            } ${esActivo ? "font-bold text-papel" : ""}`}
            style={{ paddingLeft: sangria }}
          >
            <span aria-hidden className="w-3 shrink-0 text-center text-[0.625rem] text-humo-claro">
              {nodo.tipo === "carpeta" ? (abierta ? "▾" : "▸") : ""}
            </span>
            <Icono tipo={nodo.tipo} abierta={abierta} />
            <span className="min-w-0 flex-1 truncate">{nodo.nombre}</span>
            {nodo.tipo === "carpeta" && !abierta && (
              <span className="font-codigo text-[0.75rem] text-humo-claro">{E.contarArchivos(espacio, nodo.id)}</span>
            )}
            {/* En pantallas táctiles no hay clic derecho: este botón abre el mismo menú. */}
            <button
              type="button"
              tabIndex={-1}
              aria-label={`Acciones de ${nodo.nombre}`}
              onClick={(e) => {
                e.stopPropagation();
                const r = e.currentTarget.getBoundingClientRect();
                setSeleccionado(nodo.id);
                setMenu({ x: r.left, y: r.bottom, id: nodo.id });
              }}
              className={`-my-1 grid size-6 shrink-0 place-items-center text-humo-claro hover:bg-tinta-2 hover:text-papel ${
                esSeleccionado ? "" : "opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100"
              }`}
            >
              ⋯
            </button>
          </div>,
        );
        if (abierta) {
          filas.push(
            <div key={`${nodo.id}-hijos`} role="group">
              {renderNivel(nodo.id, nivel + 1)}
            </div>,
          );
        }
      }
    }
    return filas;
  };

  const nodoConfirmar = confirmar ? espacio.nodos[confirmar] : null;
  const opcionesMenu: [string, () => void, boolean?][] = menu
    ? [
        ["Nuevo archivo", () => empezarCrear("archivo", menu.id)],
        ["Nueva carpeta", () => empezarCrear("carpeta", menu.id)],
        ...(menu.id
          ? ([
              ...(espacio.nodos[menu.id]?.tipo === "archivo"
                ? ([
                    ["Abrir", () => { alCambiar(E.abrir(espacio, menu.id!)); setMenu(null); }],
                    ["Descargar .hua", () => { alExportarArchivo(menu.id!); setMenu(null); }],
                  ] as [string, () => void][])
                : []),
              ["Renombrar  F2", () => { setAccion({ tipo: "renombrar", id: menu.id! }); setMenu(null); }],
              ...(espacio.nodos[menu.id]?.padre
                ? ([["Mover a la raíz", () => { mover(menu.id!, null); setMenu(null); }]] as [string, () => void][])
                : []),
              ["Eliminar  Supr", () => pedirEliminar(menu.id), true],
            ] as [string, () => void, boolean?][])
          : ([
              ["Importar archivos .hua", () => { alImportarArchivos(); setMenu(null); }],
              ["Importar carpeta", () => { alImportarCarpeta(); setMenu(null); }],
              ["Descargar proyecto .zip", () => { alExportarProyecto(); setMenu(null); }],
            ] as [string, () => void][])),
      ]
    : [];

  return (
    <section aria-label="Explorador de archivos" className="flex h-full min-h-0 flex-col bg-tinta">
      <div className="flex shrink-0 items-center gap-0.5 border-b-2 border-tinta-3 py-1 pl-3 pr-1">
        <h2 className="etiqueta mr-auto min-w-0 truncate pr-2 text-[0.8125rem] text-humo-claro">Explorador</h2>
        <BotonBarra titulo="Nuevo archivo" onClick={() => empezarCrear("archivo")}>
          <path fill="currentColor" d="M3 1h6l3 3v4h-1.5V5H8V2.5H4.5v11H8V15H3zm9 8h1.5v2.5H16V13h-2.5v2.5H12V13H9.5v-1.5H12z" />
        </BotonBarra>
        <BotonBarra titulo="Nueva carpeta" onClick={() => empezarCrear("carpeta")}>
          <path fill="currentColor" d="M1 3h5l1.5 1.5H15V8h-1.5V6H1.5v6.5H8V14H1zm11 6h1.5v2.5H16V13h-2.5v2.5H12V13H9.5v-1.5H12z" />
        </BotonBarra>
        <BotonBarra titulo="Importar archivos .hua" onClick={alImportarArchivos}>
          <path fill="currentColor" d="M7.25 1h1.5v7.2l2.5-2.5 1.06 1.06L8 11.07 3.69 6.76 4.75 5.7l2.5 2.5zM2 12.5h12V15H2z" />
        </BotonBarra>
        <BotonBarra titulo="Descargar proyecto .zip" onClick={alExportarProyecto}>
          <path fill="currentColor" d="M2 2h12v2.5H2zm5.25 3.5h1.5v6.2l2.5-2.5 1.06 1.06L8 14.57l-4.31-4.31 1.06-1.06 2.5 2.5z" />
        </BotonBarra>
        <BotonBarra titulo="Contraer todo" onClick={() => alCambiar({ ...espacio, expandidas: [] })}>
          <path fill="currentColor" d="M2 2h12v1.5H2zm0 10.5h12V14H2zM8 4.5l3.5 3.5-1.06 1.06L8 6.62 5.56 9.06 4.5 8z" />
        </BotonBarra>
      </div>

      <div
        ref={arbol}
        role="tree"
        aria-label="Archivos del proyecto"
        aria-activedescendant={seleccionado && espacio.nodos[seleccionado] ? `nodo-${seleccionado}` : undefined}
        tabIndex={0}
        onKeyDown={teclado}
        onContextMenu={(e) => abrirMenu(e, null)}
        onDragOver={(e) => sobre(e, "raiz")}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDestinoArrastre(null);
        }}
        onDrop={(e) => soltar(e, null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setSeleccionado(null);
        }}
        className={`min-h-0 flex-1 overflow-y-auto py-1 outline-none focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-celeste ${
          destinoArrastre === "raiz" ? "bg-celeste/10" : ""
        }`}
      >
        {renderNivel(null, 0)}
        {Object.keys(espacio.nodos).length === 0 && !accion && (
          <div className="px-4 py-6 text-cuerpo-sm text-humo-claro">
            <p>No hay archivos.</p>
            <button type="button" onClick={() => empezarCrear("archivo")} className="mt-2 text-celeste underline underline-offset-4">
              Crear un archivo .hua
            </button>
          </div>
        )}
      </div>
      <p className="shrink-0 border-t-2 border-tinta-3 px-3 py-1.5 font-codigo text-[0.75rem] text-humo-claro">
        {Object.values(espacio.nodos).filter((n) => n.tipo === "archivo").length} archivos ·{" "}
        {Object.values(espacio.nodos).filter((n) => n.tipo === "carpeta").length} carpetas
      </p>

      {menu && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Acciones del explorador"
          className="fixed z-50 min-w-52 border-2 border-tinta-3 bg-tinta-2 py-1"
          style={{ left: Math.min(menu.x, window.innerWidth - 220), top: Math.min(menu.y, window.innerHeight - 280) }}
          onKeyDown={(e) => {
            const botones = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
            const i = botones.indexOf(document.activeElement as HTMLButtonElement);
            if (e.key === "ArrowDown") botones[(i + 1) % botones.length]?.focus();
            else if (e.key === "ArrowUp") botones[(i - 1 + botones.length) % botones.length]?.focus();
            else return;
            e.preventDefault();
          }}
        >
          {opcionesMenu.map(([texto, hacer, peligro]) => {
            const [nombre, atajo] = texto.split("  ");
            return (
              <button
                key={nombre}
                type="button"
                role="menuitem"
                onClick={hacer}
                className={`flex w-full items-center justify-between gap-6 px-3 py-1.5 text-left text-[0.875rem] outline-none hover:bg-tinta-3 focus-visible:bg-tinta-3 ${
                  peligro ? "text-fucsia" : "text-papel"
                }`}
              >
                {nombre}
                {atajo && <span className="font-codigo text-[0.75rem] text-humo-claro">{atajo}</span>}
              </button>
            );
          })}
        </div>
      )}

      {nodoConfirmar && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-tinta/70 p-4" onClick={() => setConfirmar(null)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="titulo-eliminar"
            aria-describedby="detalle-eliminar"
            className="w-full max-w-sm border-2 border-fucsia bg-tinta-2"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === "Escape") setConfirmar(null);
            }}
          >
            <p id="titulo-eliminar" className="etiqueta bg-fucsia px-4 py-2 text-tinta">
              Eliminar {nodoConfirmar.tipo === "carpeta" ? "carpeta" : "archivo"}
            </p>
            <div className="px-4 py-4">
              <p id="detalle-eliminar" className="text-cuerpo-sm text-papel">
                ¿Eliminar <span className="font-codigo">{E.ruta(espacio, nodoConfirmar.id)}</span>
                {nodoConfirmar.tipo === "carpeta"
                  ? (() => {
                      const n = E.contarArchivos(espacio, nodoConfirmar.id);
                      return n === 0 ? " (está vacía)" : n === 1 ? " y el archivo que contiene" : ` y los ${n} archivos que contiene`;
                    })()
                  : ""}
                ? No se puede deshacer.
              </p>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  autoFocus
                  onClick={() => setConfirmar(null)}
                  className="etiqueta border-2 border-tinta-3 px-4 py-2 text-humo-claro hover:text-papel"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => eliminarConfirmado(nodoConfirmar.id)}
                  className="etiqueta bg-fucsia px-4 py-2 text-tinta hover:bg-papel"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
