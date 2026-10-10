"use client";

import { useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";

import { IconoCarpeta, IconoChevron, IconoContraer, IconoDescargarZip, IconoHua, IconoImportar, IconoNuevaCarpeta, IconoNuevoArchivo } from "@/components/ide/iconos";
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
  /** El menú Archivo y la paleta de comandos piden desde fuera crear un archivo o una carpeta. */
  ref?: React.Ref<ControlExplorador>;
};

export type ControlExplorador = { crear: (clase: E.Tipo) => void };

const TIPO_ARRASTRE = "application/x-huarango-nodo";

function Icono({ tipo, abierta }: { tipo: E.Tipo; abierta?: boolean }) {
  return tipo === "carpeta" ? (
    <IconoCarpeta abierta={abierta} className="size-4 shrink-0 text-amarillo" />
  ) : (
    <IconoHua className="size-4 shrink-0 text-verde" />
  );
}

function BotonBarra({ titulo, onClick, children }: { titulo: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={titulo}
      aria-label={titulo}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="grid size-[1.375rem] place-items-center text-humo-claro outline-offset-[-2px] hover:bg-tinta-3 hover:text-papel [&>svg]:size-4"
    >
      {children}
    </button>
  );
}

/** Guías verticales de sangría, como las de VS Code, una por nivel. */
function Guias({ nivel }: { nivel: number }) {
  return (
    <>
      {Array.from({ length: nivel }, (_, k) => (
        <span key={k} aria-hidden className="absolute inset-y-0 w-px bg-tinta-3" style={{ left: 12 + k * 14 }} />
      ))}
    </>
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
    <div className="py-px pr-2" style={{ paddingLeft: sangria }}>
      <div className="flex items-center gap-1.5">
        <span aria-hidden className="w-3 shrink-0" />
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
          className={`h-5 min-w-0 flex-1 border bg-tinta px-1 font-codigo text-[0.8125rem] text-papel outline-none ${
            error ? "border-fucsia" : "border-celeste"
          }`}
        />
      </div>
      {error && (
        <p role="alert" className="ml-[2.125rem] mt-px border border-fucsia bg-tinta px-2 py-1 text-[0.75rem] leading-snug text-papel">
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
  ref,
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
  const [plegado, setPlegado] = useState(false);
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

  useImperativeHandle(ref, () => ({
    crear: (clase) => {
      setPlegado(false);
      empezarCrear(clase);
    },
  }));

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
        sangria={6 + nivel * 14}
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
      const sangria = 6 + nivel * 14;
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
            className={`group relative flex h-[1.375rem] cursor-pointer select-none items-center gap-1.5 pr-1 text-[0.8125rem] ${
              esDestino
                ? "bg-celeste/25 outline outline-1 -outline-offset-1 outline-celeste"
                : esSeleccionado
                  ? "bg-tinta-3 text-papel"
                  : "text-papel/85 hover:bg-tinta-3/50 hover:text-papel"
            }`}
            style={{ paddingLeft: sangria }}
          >
            <Guias nivel={nivel} />
            <span aria-hidden className="grid w-3 shrink-0 place-items-center text-humo-claro">
              {nodo.tipo === "carpeta" && <IconoChevron abierto={abierta} className="size-3" />}
            </span>
            <Icono tipo={nodo.tipo} abierta={abierta} />
            <span className={`min-w-0 flex-1 truncate ${esActivo ? "font-bold text-papel" : ""}`}>{nodo.nombre}</span>
            {nodo.tipo === "carpeta" && !abierta && E.contarArchivos(espacio, nodo.id) > 0 && (
              <span className="font-codigo text-[0.6875rem] text-humo-claro">{E.contarArchivos(espacio, nodo.id)}</span>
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
              className={`grid size-5 shrink-0 place-items-center text-humo-claro hover:bg-tinta-2 hover:text-papel ${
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
    <section aria-label="Explorador de archivos" data-conservar-foco className="group/seccion flex h-full min-h-0 flex-col">
      {/* Cabecera de sección como la de VS Code: se pliega y muestra sus acciones al pasar el cursor. */}
      <div className="flex h-[1.375rem] shrink-0 items-center pr-1">
        <button
          type="button"
          aria-expanded={!plegado}
          onClick={() => setPlegado((p) => !p)}
          className="flex h-full min-w-0 flex-1 items-center gap-0.5 pl-0.5 text-left outline-offset-[-2px]"
        >
          <IconoChevron abierto={!plegado} className="size-4 shrink-0 text-papel" />
          <span className="etiqueta truncate text-[0.75rem] text-papel">Proyecto</span>
        </button>
        <div className="flex gap-px opacity-0 transition-opacity duration-100 focus-within:opacity-100 group-hover/seccion:opacity-100 pointer-coarse:opacity-100">
          <BotonBarra titulo="Nuevo archivo" onClick={() => empezarCrear("archivo")}>
            <IconoNuevoArchivo />
          </BotonBarra>
          <BotonBarra titulo="Nueva carpeta" onClick={() => empezarCrear("carpeta")}>
            <IconoNuevaCarpeta />
          </BotonBarra>
          <BotonBarra titulo="Importar archivos .hua" onClick={alImportarArchivos}>
            <IconoImportar />
          </BotonBarra>
          <BotonBarra titulo="Descargar proyecto .zip" onClick={alExportarProyecto}>
            <IconoDescargarZip />
          </BotonBarra>
          <BotonBarra titulo="Contraer carpetas" onClick={() => alCambiar({ ...espacio, expandidas: [] })}>
            <IconoContraer />
          </BotonBarra>
        </div>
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
        hidden={plegado}
        className={`min-h-0 flex-1 overflow-y-auto pb-2 outline-none focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-celeste ${
          destinoArrastre === "raiz" ? "bg-celeste/10" : ""
        }`}
      >
        {renderNivel(null, 0)}
        {Object.keys(espacio.nodos).length === 0 && !accion && (
          <div className="px-5 py-3 text-[0.8125rem] leading-relaxed text-humo-claro">
            <p>El proyecto está vacío.</p>
            <button
              type="button"
              onClick={() => empezarCrear("archivo")}
              className="mt-3 w-full bg-celeste px-3 py-1.5 text-[0.8125rem] font-bold text-tinta hover:bg-papel"
            >
              Nuevo archivo .hua
            </button>
            <button
              type="button"
              onClick={alImportarArchivos}
              className="mt-2 w-full border border-tinta-3 px-3 py-1.5 text-[0.8125rem] text-papel hover:border-humo-claro"
            >
              Importar archivos
            </button>
          </div>
        )}
      </div>

      {menu && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Acciones del explorador"
          className="fixed z-50 min-w-56 border border-humo bg-tinta-2 py-1"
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
                className={`mx-1 flex w-[calc(100%-0.5rem)] items-center justify-between gap-6 px-2.5 py-[0.3rem] text-left text-[0.8125rem] outline-none hover:bg-tinta-3 focus-visible:bg-tinta-3 ${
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
