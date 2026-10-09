"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import BotonEjecutar from "@/components/boton-ejecutar";
import type { Salto } from "@/components/editor-codigo";
import Explorador from "@/components/explorador";
import Paneles from "@/components/paneles";
import Resultados from "@/components/resultados";
import { desdeArrastre, desdeSelector, exportar, exportarZip, leerEntrantes, nombreDeArchivo, type Entrante } from "@/lib/archivos";
import { EJEMPLOS, PROGRAMA_INICIAL, buscarEjemplo } from "@/lib/contenido";
import { borrarLocal, guardarLocal, leerLocal, useEjecucion } from "@/lib/ejecucion";
import * as E from "@/lib/espacio";

const EditorCodigo = dynamic(() => import("@/components/editor-codigo"), { ssr: false });

export const CLAVE_EDITOR = "huarango:editor";
const CLAVE_ESPACIO = "huarango:espacio";
const CLAVE_EXPLORADOR = "huarango:explorador";

/** Espacio guardado, o uno nuevo con el borrador de la versión anterior (un solo archivo) si existía. */
function espacioInicial(params: URLSearchParams) {
  let espacio = E.cargar(leerLocal(CLAVE_ESPACIO)) ?? E.espacioInicial(leerLocal(CLAVE_EDITOR) ?? PROGRAMA_INICIAL);
  // Un ejemplo o un fragmento de la documentación llega como archivo nuevo: nunca pisa lo que ya había.
  const ejemplo = buscarEjemplo(params.get("ejemplo"));
  const fragmento = params.get("codigo");
  if (ejemplo || fragmento) {
    const nombre = E.nombreLibre(espacio, null, ejemplo ? nombreDeArchivo(ejemplo.titulo) : "fragmento.hua");
    const r = E.crear(espacio, null, "archivo", nombre, ejemplo ? ejemplo.codigo : fragmento!);
    if (!("error" in r)) espacio = E.abrir(r.espacio, r.id);
  }
  return espacio;
}

function guardar(espacio: E.Espacio) {
  try {
    localStorage.setItem(CLAVE_ESPACIO, JSON.stringify(espacio));
    return true;
  } catch {
    return false;
  }
}

export default function EditorSolo() {
  const params = useSearchParams();
  const [espacio, setEspacio] = useState(() => espacioInicial(new URLSearchParams(params.toString())));
  const [aviso, setAviso] = useState<string | null>(null);
  const [sinEspacio, setSinEspacio] = useState(false);
  const [salto, setSalto] = useState<Salto | null>(null);
  const [verExplorador, setVerExplorador] = useState(() => {
    const guardado = leerLocal(CLAVE_EXPLORADOR);
    return guardado === null ? window.innerWidth >= 1024 : guardado === "1";
  });
  const [ejecutado, setEjecutado] = useState<string | null>(null);
  const [arrastrando, setArrastrando] = useState(false);
  const { respuesta, errorConexion, ejecutando, correr, limpiar } = useEjecucion({ traza: true });
  const zonaResultados = useRef<HTMLDivElement>(null);
  const selectorArchivos = useRef<HTMLInputElement>(null);
  const selectorCarpeta = useRef<HTMLInputElement>(null);
  const espacioRef = useRef(espacio);
  const saltar = useCallback((linea: number) => setSalto((s) => ({ linea, vez: (s?.vez ?? 0) + 1 })), []);

  const activo = espacio.activo ? espacio.nodos[espacio.activo] : undefined;

  // Se guarda poco después del último cambio (no en cada tecla) y siempre al salir de la página.
  useEffect(() => {
    espacioRef.current = espacio;
    const espera = window.setTimeout(() => setSinEspacio(!guardar(espacio)), 300);
    return () => window.clearTimeout(espera);
  }, [espacio]);
  useEffect(() => {
    const alSalir = () => guardar(espacioRef.current);
    window.addEventListener("pagehide", alSalir);
    return () => window.removeEventListener("pagehide", alSalir);
  }, []);

  useEffect(() => {
    if (params.get("ejemplo") || params.get("codigo")) window.history.replaceState(null, "", "/editor");
    // El borrador único de la versión anterior ya quedó dentro del espacio.
    borrarLocal(CLAVE_EDITOR);
  }, [params]);

  useEffect(() => {
    // Permite elegir una carpeta entera; React no conoce este atributo.
    selectorCarpeta.current?.setAttribute("webkitdirectory", "");
  }, []);

  const avisar = useCallback((texto: string, ms = 4000) => {
    setAviso(texto);
    window.setTimeout(() => setAviso((actual) => (actual === texto ? null : actual)), ms);
  }, []);

  const cambiarEspacio = useCallback(
    (nuevo: E.Espacio) => {
      // Si se borró el archivo cuyo resultado se muestra, el resultado ya no corresponde a nada.
      if (ejecutado && !nuevo.nodos[ejecutado]) {
        limpiar();
        setEjecutado(null);
      }
      setEspacio(nuevo);
    },
    [ejecutado, limpiar],
  );

  const escribir = (codigo: string) => {
    if (!activo) return;
    setEspacio((e) => E.escribir(e, activo.id, codigo));
    if (activo.id === ejecutado) limpiar();
  };

  const ejecutarActual = useCallback(async () => {
    const actual = espacioRef.current.activo ? espacioRef.current.nodos[espacioRef.current.activo] : undefined;
    if (!actual) return;
    setEjecutado(actual.id);
    await correr(actual.codigo);
    // En móvil los resultados quedan debajo del editor: se llevan a la vista.
    if (window.matchMedia("(max-width: 1023px)").matches) {
      const movimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      zonaResultados.current?.scrollIntoView({ behavior: movimiento, block: "start" });
    }
  }, [correr]);

  const cargarEjemplo = (id: string) => {
    const ejemplo = buscarEjemplo(id);
    if (!ejemplo) return;
    const r = E.crear(espacio, null, "archivo", E.nombreLibre(espacio, null, nombreDeArchivo(ejemplo.titulo)), ejemplo.codigo);
    if ("error" in r) {
      avisar(r.error);
      return;
    }
    cambiarEspacio(E.abrir(r.espacio, r.id));
    avisar(`Ejemplo «${ejemplo.titulo}» abierto como ${r.espacio.nodos[r.id].nombre}.`);
  };

  const importar = useCallback(
    async (entrantes: Entrante[], destino: string | null) => {
      if (entrantes.length === 0) return;
      const { programas, rechazados, ignorados } = await leerEntrantes(entrantes);
      const { espacio: nuevo, creados, omitidos } = E.importarRutas(espacioRef.current, destino, programas);
      const problemas = [...rechazados, ...omitidos];
      if (creados.length > 0) cambiarEspacio(E.abrir(nuevo, creados[0]));
      const partes = [];
      if (creados.length > 0) partes.push(`${creados.length} ${creados.length === 1 ? "archivo importado" : "archivos importados"}`);
      if (ignorados > 0) partes.push(`${ignorados} sin extensión .hua ignorados`);
      if (problemas.length > 0) partes.push(problemas.length === 1 ? problemas[0] : `${problemas.length} rechazados (${problemas[0]})`);
      avisar(partes.join(" · ") || "No había archivos .hua para importar.", problemas.length ? 8000 : 4000);
    },
    [avisar, cambiarEspacio],
  );

  const exportarArchivo = useCallback(
    (id: string) => {
      const nodo = espacioRef.current.nodos[id];
      if (!nodo || nodo.tipo !== "archivo") return;
      exportar(nodo.codigo, nodo.nombre);
      avisar(`Descargado ${nodo.nombre}.`);
    },
    [avisar],
  );

  const exportarProyecto = useCallback(() => {
    const entradas = E.entradas(espacioRef.current);
    if (entradas.length === 0) {
      avisar("El espacio está vacío: no hay nada que descargar.");
      return;
    }
    exportarZip(entradas, "huarango-proyecto.zip");
    avisar(`Descargado huarango-proyecto.zip con ${entradas.filter((e) => e.codigo !== null).length} archivos.`);
  }, [avisar]);

  const alternarExplorador = useCallback(() => {
    setVerExplorador((v) => {
      guardarLocal(CLAVE_EXPLORADOR, v ? "0" : "1");
      return !v;
    });
  }, []);

  // Atajo de los IDE para mostrar u ocultar el explorador.
  useEffect(() => {
    const atajo = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "b") {
        e.preventDefault();
        alternarExplorador();
      }
    };
    window.addEventListener("keydown", atajo);
    return () => window.removeEventListener("keydown", atajo);
  }, [alternarExplorador]);

  // La terminal nombra el archivo cuyo resultado muestra; sin resultado, el archivo que se ejecutaría.
  const conResultado = !!(respuesta || errorConexion || ejecutando) && !!ejecutado && !!espacio.nodos[ejecutado];
  const rutaEjecutada = conResultado ? E.ruta(espacio, ejecutado!) : activo ? E.ruta(espacio, activo.id) : "sin archivo";
  // Las marcas de error se dibujan solo sobre el archivo que se ejecutó.
  const diagnosticos = activo && activo.id === ejecutado ? (respuesta?.diagnosticos ?? []) : [];
  const nombresAbiertos = espacio.abiertos.map((id) => espacio.nodos[id]?.nombre);
  const repetidos = new Set(nombresAbiertos.filter((n, i) => nombresAbiertos.indexOf(n) !== i));

  const editor = (
    <div key="editor" className="flex h-[60dvh] min-h-[320px] flex-col bg-tinta-2 lg:h-full lg:min-h-0">
      <div role="tablist" aria-label="Archivos abiertos" className="flex shrink-0 overflow-x-auto border-b-2 border-tinta-3 bg-tinta">
        {espacio.abiertos.map((id) => {
          const nodo = espacio.nodos[id];
          if (!nodo) return null;
          const esActivo = id === espacio.activo;
          const carpeta = nodo.padre ? espacio.nodos[nodo.padre]?.nombre : null;
          return (
            <div
              key={id}
              className={`group flex shrink-0 items-center border-r-2 border-tinta-3 ${
                esActivo ? "bg-tinta-2 shadow-[inset_0_2px_0_var(--color-verde)]" : "bg-tinta hover:bg-tinta-2/60"
              }`}
              onAuxClick={(e) => {
                if (e.button === 1) cambiarEspacio(E.cerrar(espacio, id));
              }}
            >
              <button
                type="button"
                role="tab"
                aria-selected={esActivo}
                title={E.ruta(espacio, id)}
                onClick={() => cambiarEspacio(E.abrir(espacio, id))}
                className={`flex items-center gap-1.5 py-2 pl-3 pr-1 font-codigo text-[0.8125rem] ${esActivo ? "text-papel" : "text-humo-claro"}`}
              >
                {nodo.nombre}
                {carpeta && repetidos.has(nodo.nombre) && <span className="text-humo-claro/70">· {carpeta}</span>}
              </button>
              <button
                type="button"
                aria-label={`Cerrar ${nodo.nombre}`}
                title="Cerrar (clic central)"
                onClick={() => cambiarEspacio(E.cerrar(espacio, id))}
                className={`mr-1 grid size-5 place-items-center text-humo-claro hover:bg-tinta-3 hover:text-papel ${
                  esActivo ? "" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                }`}
              >
                ×
              </button>
            </div>
          );
        })}
      </div>
      <div
        className="relative min-h-0 flex-1"
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setArrastrando(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setArrastrando(false);
        }}
        onDrop={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setArrastrando(false);
          void desdeArrastre(e.dataTransfer).then((lista) => importar(lista, null));
        }}
      >
        {arrastrando && (
          <div className="pointer-events-none absolute inset-3 z-20 flex items-center justify-center border-4 border-dashed border-celeste bg-tinta/85">
            <p className="etiqueta text-celeste">Suelta archivos .hua o una carpeta para importarlos</p>
          </div>
        )}
        {activo ? (
          <EditorCodigo
            archivo={activo.id}
            valor={activo.codigo}
            diagnosticos={diagnosticos}
            alCambiar={escribir}
            alEjecutar={ejecutarActual}
            enfocar={window.matchMedia("(min-width: 1024px)").matches}
            salto={activo.id === ejecutado ? salto : null}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="letra-cartel text-[2rem] leading-none text-papel">Ningún archivo abierto</p>
            <p className="max-w-sm text-cuerpo-sm text-humo-claro">Abre un archivo desde el explorador, crea uno nuevo o importa tus programas .hua.</p>
            {!verExplorador && (
              <button type="button" onClick={alternarExplorador} className="etiqueta mt-2 border-2 border-tinta-3 px-4 py-2 text-papel hover:border-celeste">
                Mostrar explorador
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );

  const resultados = (
    <div
      key="resultados"
      ref={zonaResultados}
      className="flex h-[80dvh] min-h-[420px] scroll-mt-2 flex-col border-t-2 border-tinta-3 lg:h-full lg:min-h-0 lg:border-t-0"
    >
      <Resultados respuesta={respuesta} errorConexion={errorConexion} ejecutando={ejecutando} archivo={rutaEjecutada} conDiagramas alSaltar={saltar} />
    </div>
  );

  const explorador = (
    <div key="explorador" className="h-[45dvh] min-h-[260px] border-b-2 border-tinta-3 lg:h-full lg:min-h-0 lg:border-b-0">
      <Explorador
        espacio={espacio}
        alCambiar={cambiarEspacio}
        alAvisar={avisar}
        alImportarArchivos={() => selectorArchivos.current?.click()}
        alImportarCarpeta={() => selectorCarpeta.current?.click()}
        alSoltarExterno={(datos, destino) => void desdeArrastre(datos).then((lista) => importar(lista, destino))}
        alExportarArchivo={exportarArchivo}
        alExportarProyecto={exportarProyecto}
      />
    </div>
  );

  const lineas = activo ? activo.codigo.split("\n").length : 0;

  return (
    <div className="grid min-h-0 flex-1 grid-rows-[auto_auto_auto] lg:grid-rows-[auto_1fr_auto]">
      <div className="flex flex-wrap items-center gap-2 border-b-2 border-tinta-3 bg-tinta px-4 py-2.5 sm:gap-3 lg:px-6">
        <div className="mr-auto flex min-w-0 basis-full items-center gap-3 sm:basis-auto">
          <button
            type="button"
            onClick={alternarExplorador}
            aria-pressed={verExplorador}
            aria-label={verExplorador ? "Ocultar explorador" : "Mostrar explorador"}
            title={`${verExplorador ? "Ocultar" : "Mostrar"} explorador (Ctrl + B)`}
            className={`grid size-9 shrink-0 place-items-center border-2 transition-colors ${
              verExplorador ? "border-amarillo text-amarillo" : "border-tinta-3 text-humo-claro hover:text-papel"
            }`}
          >
            <svg aria-hidden viewBox="0 0 16 16" className="size-4">
              <path fill="currentColor" d="M1 3h5l1.5 1.5H15V13H1zm1.5 3v5.5h11V6z" />
            </svg>
          </button>
          <h1 className="letra-cartel text-[1.75rem] leading-none text-papel">Editor</h1>
          <span className="truncate font-codigo text-cuerpo-sm text-humo-claro">{activo ? E.ruta(espacio, activo.id) : "sin archivo"}</span>
        </div>
        <label className="flex min-w-0 basis-full items-center gap-2 sm:basis-auto">
          <span className="etiqueta text-[0.8125rem] text-humo-claro">Abrir ejemplo</span>
          <select
            value=""
            onChange={(e) => cargarEjemplo(e.target.value)}
            className="min-w-0 flex-1 rounded-sm border-2 border-tinta-3 bg-tinta-2 px-3 py-2 text-cuerpo-sm text-papel hover:border-humo sm:flex-none"
          >
            <option value="" disabled>
              Un ejemplo…
            </option>
            {EJEMPLOS.map((e) => (
              <option key={e.id} value={e.id}>
                {e.titulo}
              </option>
            ))}
          </select>
        </label>
        <input
          ref={selectorArchivos}
          type="file"
          accept=".hua"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            void importar(desdeSelector(e.target.files), null);
            e.target.value = "";
          }}
        />
        <input
          ref={selectorCarpeta}
          type="file"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            void importar(desdeSelector(e.target.files), null);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          disabled={!activo}
          onClick={() => activo && exportarArchivo(activo.id)}
          title={activo ? `Descargar ${activo.nombre}` : "Abre un archivo para descargarlo"}
          className="etiqueta hidden border-2 border-tinta-3 px-4 py-2.5 text-humo-claro transition-colors hover:border-verde hover:text-papel disabled:opacity-40 sm:block"
        >
          Descargar .hua
        </button>
        <div className="w-full sm:w-auto [&>button]:w-full [&>button]:justify-center">
          <BotonEjecutar alPulsar={ejecutarActual} ejecutando={ejecutando} />
        </div>
      </div>

      {verExplorador ? (
        <Paneles id="editor-ide" iniciales={[19, 45, 36]} minimos={[240, 320, 320]} className="min-h-0">
          {explorador}
          {editor}
          {resultados}
        </Paneles>
      ) : (
        <Paneles id="editor" iniciales={[57, 43]} minimos={[320, 340]} className="min-h-0">
          {editor}
          {resultados}
        </Paneles>
      )}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t-2 border-tinta-3 bg-tinta px-4 py-2 text-[0.8125rem] text-humo-claro lg:px-6">
        {activo && <span className="font-codigo">{lineas} líneas</span>}
        <span role="status" className={sinEspacio ? "text-fucsia" : ""}>
          {sinEspacio
            ? "No se pudo guardar: el proyecto supera la capacidad del navegador. Descarga el .zip para no perder cambios."
            : (aviso ?? "Tus archivos se guardan solo en este navegador.")}
        </span>
        <Link href="/docs" className="ml-auto hover:text-celeste">
          ¿Dudas con la sintaxis? Ver la referencia →
        </Link>
      </div>
    </div>
  );
}
