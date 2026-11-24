"use client";

/*
 * THESIS: el editor de Huarango es un IDE de verdad, con la anatomía de VS Code (barra de título con menús,
 * barra de actividad, barra lateral, grupo de pestañas, panel inferior, barra lateral secundaria y barra de
 * estado), y rechaza la «página web con un editor dentro». Lo propio no está en la forma sino en la tinta.
 * OWN-WORLD: tinta #120E17 en el marco, tinta-2 en el código, bordes de 1 px tinta-3, esquinas rectas, sin
 * sombras. El flúor solo señala: verde para ejecutar, la pestaña activa y la barra de estado (cinta de la
 * sección Editor); fucsia para errores; cada fase del compilador conserva su tinta en problemas y tokens.
 * STORY: el estudiante abre, escribe, presiona Ctrl+Enter, ve la terminal y los problemas abajo y el árbol a
 * la derecha; quien ya usa VS Code encuentra cada atajo donde lo espera.
 * FIRST VIEWPORT: barra de título de 35 px, actividad de 48 px, explorador de 260 px, editor con minimapa,
 * panel de 260 px con la terminal, barra de estado verde de 22 px.
 */

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import type { ControlEditor, Cursor, Salto } from "@/components/editor-codigo";
import Explorador, { type ControlExplorador } from "@/components/explorador";
import Consola, { useConsola } from "@/components/ide/consola";
import { resumir } from "@/components/terminal";
import Busqueda from "@/components/ide/busqueda";
import Divisor from "@/components/ide/divisor";
import {
  IconoAprende,
  IconoArchivos,
  IconoBarraDerecha,
  IconoBarraLateral,
  IconoBuscar,
  IconoCerrar,
  IconoDocs,
  IconoEjecutar,
  IconoEjemplos,
  IconoError,
  IconoHua,
  IconoOk,
  IconoPanel,
  IconoPantallaCompleta,
  IconoVentana,
} from "@/components/ide/iconos";
import {
  CANAL_COMPILADOR,
  PestanasCompilador,
  abrirVentanaCompilador,
  esVistaCompilador,
  usePantallaCompleta,
  type MensajeCompilador,
  type VistaCompilador,
} from "@/components/ide/compilador";
import BarraMenus, { type Comando, type Menu } from "@/components/ide/menus";
import Paleta from "@/components/ide/paleta";
import Panel, { type PestanaPanel } from "@/components/ide/panel";
import { desdeArrastre, desdeSelector, exportar, exportarZip, leerEntrantes, nombreDeArchivo, type Entrante } from "@/lib/archivos";
import { EJEMPLOS, PROGRAMA_INICIAL, buscarEjemplo } from "@/lib/contenido";
import { borrarLocal, guardarLocal, leerLocal, useEjecucion } from "@/lib/ejecucion";
import * as E from "@/lib/espacio";
import { GRAMATICA } from "@/lib/gramatica";
import * as S from "@/lib/shell";
import { FONDO } from "@/lib/tintas";

const EditorCodigo = dynamic(() => import("@/components/editor-codigo"), { ssr: false });
const Diagramas = dynamic(() => import("@/components/diagramas"), { ssr: false });

const CLAVE_EDITOR = "huarango:editor";
const CLAVE_ESPACIO = "huarango:espacio";
const CLAVE_DISENO = "huarango:ide";

type Vista = "explorador" | "buscar" | "ejemplos";

type Diseno = {
  vista: Vista;
  lateral: boolean;
  anchoLateral: number;
  panel: boolean;
  altoPanel: number;
  pestanaPanel: PestanaPanel;
  compilador: boolean;
  anchoCompilador: number;
  vistaCompilador: VistaCompilador;
  minimapa: boolean;
};

const DISENO_INICIAL: Diseno = {
  vista: "explorador",
  lateral: true,
  anchoLateral: 260,
  panel: true,
  altoPanel: 260,
  pestanaPanel: "terminal",
  compilador: false,
  anchoCompilador: 420,
  vistaCompilador: "arbol",
  minimapa: true,
};

function leerDiseno(): Diseno {
  const ancho = window.innerWidth;
  // En la primera visita, el compilador se abre a la derecha solo si hay espacio para el código.
  const base = { ...DISENO_INICIAL, compilador: ancho >= 1440, lateral: ancho >= 1024, panel: true };
  try {
    const guardado = JSON.parse(leerLocal(CLAVE_DISENO) ?? "null");
    if (!guardado || typeof guardado !== "object") return base;
    const d = { ...base };
    for (const clave of Object.keys(base) as (keyof Diseno)[]) {
      if (typeof guardado[clave] === typeof base[clave]) (d as Record<string, unknown>)[clave] = guardado[clave];
    }
    if (!esVistaCompilador(d.vistaCompilador)) d.vistaCompilador = base.vistaCompilador;
    return d;
  } catch {
    return base;
  }
}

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

/** Almacén mínimo para la posición del cursor: cambia en cada tecla y solo lo lee la barra de estado. */
function crearAlmacen<T>(inicial: T) {
  let valor = inicial;
  const oyentes = new Set<() => void>();
  return {
    leer: () => valor,
    poner: (nuevo: T) => {
      valor = nuevo;
      oyentes.forEach((o) => o());
    },
    suscribir: (o: () => void) => {
      oyentes.add(o);
      return () => {
        oyentes.delete(o);
      };
    },
  };
}

function useEstrecho() {
  return useSyncExternalStore(
    (avisar) => {
      const consulta = window.matchMedia("(max-width: 1023px)");
      consulta.addEventListener("change", avisar);
      return () => consulta.removeEventListener("change", avisar);
    },
    () => window.matchMedia("(max-width: 1023px)").matches,
    () => false,
  );
}

const VISTAS: { id: Vista; titulo: string; atajo?: string; Icono: typeof IconoArchivos }[] = [
  { id: "explorador", titulo: "Explorador", atajo: "Ctrl+Mayús+E", Icono: IconoArchivos },
  { id: "buscar", titulo: "Buscar", atajo: "Ctrl+Mayús+F", Icono: IconoBuscar },
  { id: "ejemplos", titulo: "Ejemplos", Icono: IconoEjemplos },
];


const BOTON_ICONO = "grid place-items-center text-humo-claro outline-offset-[-2px] hover:bg-tinta-3 hover:text-papel";

export default function Ide() {
  const params = useSearchParams();
  const router = useRouter();
  const estrecho = useEstrecho();
  const [espacio, setEspacio] = useState(() => espacioInicial(new URLSearchParams(params.toString())));
  const [diseno, setDiseno] = useState(leerDiseno);
  const [aviso, setAviso] = useState<string | null>(null);
  const [sinEspacio, setSinEspacio] = useState(false);
  const [salto, setSalto] = useState<(Salto & { archivo: string }) | null>(null);
  const [ejecutado, setEjecutado] = useState<string | null>(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [paleta, setPaleta] = useState<string | null>(null);
  const [panelMaximo, setPanelMaximo] = useState(false);
  const [cursor] = useState(() => crearAlmacen<Cursor | null>(null));
  const { respuesta, errorConexion, ejecutando, correr, limpiar } = useEjecucion({ traza: true });
  const ejecutadoRef = useRef<{ id: string; respuesta: typeof respuesta } | null>(null);
  const selectorArchivos = useRef<HTMLInputElement>(null);
  const selectorCarpeta = useRef<HTMLInputElement>(null);
  const espacioRef = useRef(espacio);
  const editor = useRef<ControlEditor | null>(null);
  const explorador = useRef<ControlExplorador>(null);
  const crearPendiente = useRef<E.Tipo | null>(null);
  const [pedidos, setPedidos] = useState(0);
  const consola = useConsola();
  const [focoConsola, setFocoConsola] = useState(0);
  // Si se borró la carpeta en la que estaba la terminal, vuelve a ~.
  const carpetaShell = consola.carpeta && espacio.nodos[consola.carpeta]?.tipo === "carpeta" ? consola.carpeta : null;
  const carpetaRef = useRef(carpetaShell);
  useEffect(() => {
    carpetaRef.current = carpetaShell;
  });

  const activo = espacio.activo ? espacio.nodos[espacio.activo] : undefined;
  const cambiarDiseno = useCallback((cambio: Partial<Diseno>) => setDiseno((d) => ({ ...d, ...cambio })), []);

  useEffect(() => {
    guardarLocal(CLAVE_DISENO, JSON.stringify(diseno));
  }, [diseno]);

  useEffect(() => {
    ejecutadoRef.current = ejecutado ? { id: ejecutado, respuesta } : null;
  }, [ejecutado, respuesta]);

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

  // Como VS Code, la pestaña del navegador nombra el archivo abierto.
  useEffect(() => {
    document.title = activo ? `${activo.nombre} — Huarango` : "Editor · Huarango";
  }, [activo]);

  // Pedir crear desde un menú con la barra lateral cerrada: primero se monta el explorador, luego se crea.
  useEffect(() => {
    if (crearPendiente.current && explorador.current) {
      explorador.current.crear(crearPendiente.current);
      crearPendiente.current = null;
    }
  }, [pedidos, diseno.lateral, diseno.vista]);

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
      // En pantallas angostas la barra lateral tapa el editor: se cierra al abrir otro archivo.
      if (estrecho && nuevo.activo !== espacioRef.current.activo && nuevo.activo) cambiarDiseno({ lateral: false });
      setEspacio(nuevo);
    },
    [ejecutado, limpiar, estrecho, cambiarDiseno],
  );

  const escribir = (codigo: string) => {
    if (!activo) return;
    setEspacio((e) => E.escribir(e, activo.id, codigo));
    if (activo.id === ejecutado) limpiar();
  };

  /**
   * Toda ejecución (botón, Ctrl+Enter o el comando huarango) queda en la terminal como un comando más,
   * con su salida, para que el historial cuente lo que pasó.
   */
  const ejecutarArchivo = useCallback(
    async (id: string, comando?: string) => {
      const e = espacioRef.current;
      const nodo = e.nodos[id];
      if (!nodo || nodo.tipo !== "archivo") return;
      setEjecutado(id);
      // Como al correr un programa en VS Code: el panel aparece con la terminal.
      setDiseno((d) => (d.panel && d.pestanaPanel === "terminal" ? d : { ...d, panel: true, pestanaPanel: "terminal" }));
      const carpeta = carpetaRef.current;
      const bloque = consola.agregar({
        prompt: S.rutaPrompt(e, carpeta),
        comando: comando ?? `huarango ${S.rutaDesde(e, carpeta, id)}`,
        cuerpo: { tipo: "ejecucion", archivo: id, estado: "corriendo" },
      });
      let fallo: string | null = null;
      const r = await correr(nodo.codigo, (mensaje) => (fallo = mensaje));
      consola.actualizar(
        bloque,
        r
          ? { tipo: "ejecucion", archivo: id, estado: "listo", resumen: resumir(r) }
          : fallo
            ? { tipo: "ejecucion", archivo: id, estado: "conexion", mensaje: fallo }
            : { tipo: "ejecucion", archivo: id, estado: "cancelado" },
      );
    },
    [correr, consola],
  );

  const ejecutarActual = useCallback(async () => {
    const id = espacioRef.current.activo;
    if (!id) {
      avisar("Abre un archivo .hua para ejecutarlo.");
      return;
    }
    await ejecutarArchivo(id);
  }, [ejecutarArchivo, avisar]);

  const irA = useCallback(
    (id: string, linea: number, columna?: number) => {
      cambiarEspacio(E.abrir(espacioRef.current, id));
      setSalto((s) => ({ archivo: id, linea, columna, vez: (s?.vez ?? 0) + 1 }));
    },
    [cambiarEspacio],
  );

  // Clic en un nodo del árbol, en un símbolo o en un problema: lleva a la línea del archivo ejecutado.
  const saltar = useCallback(
    (linea: number, columna?: number) => {
      if (ejecutado && espacioRef.current.nodos[ejecutado]) irA(ejecutado, linea, columna);
    },
    [ejecutado, irA],
  );

  const abrirEjemplo = useCallback(
    (id: string) => {
      const ejemplo = buscarEjemplo(id);
      if (!ejemplo) return null;
      const e = espacioRef.current;
      const r = E.crear(e, null, "archivo", E.nombreLibre(e, null, nombreDeArchivo(ejemplo.titulo)), ejemplo.codigo);
      if ("error" in r) {
        avisar(r.error);
        return null;
      }
      cambiarEspacio(E.abrir(r.espacio, r.id));
      avisar(`Ejemplo «${ejemplo.titulo}» abierto como ${r.espacio.nodos[r.id].nombre}.`);
      return r.espacio.nodos[r.id].nombre;
    },
    [avisar, cambiarEspacio],
  );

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
      avisar("El proyecto está vacío: no hay nada que descargar.");
      return;
    }
    exportarZip(entradas, "huarango-proyecto.zip");
    avisar(`Descargado huarango-proyecto.zip con ${entradas.filter((e) => e.codigo !== null).length} archivos.`);
  }, [avisar]);

  const mostrarVista = useCallback(
    (vista: Vista, alternar = false) => {
      setDiseno((d) => (alternar && d.lateral && d.vista === vista ? { ...d, lateral: false } : { ...d, lateral: true, vista }));
      if (vista === "buscar") requestAnimationFrame(() => document.getElementById("campo-busqueda")?.focus());
    },
    [],
  );

  const pedirCrear = useCallback(
    (clase: E.Tipo) => {
      crearPendiente.current = clase;
      mostrarVista("explorador");
      setPedidos((n) => n + 1);
    },
    [mostrarVista],
  );

  const mostrarPanel = useCallback((pestana: PestanaPanel) => {
    setDiseno((d) => ({ ...d, panel: true, pestanaPanel: pestana }));
    if (pestana === "terminal") setFocoConsola((n) => n + 1);
  }, []);

  /* ---------- Terminal ---------- */

  const fastfetch = useCallback(
    async (bloque: number) => {
      const inicio = performance.now();
      let backend: S.DatosFetch["backend"] = { estado: "caido", ms: null };
      try {
        const r = await fetch("/api/salud", { cache: "no-store", signal: AbortSignal.timeout(3_000) });
        if (r.ok) backend = { estado: "ok", ms: Math.round(performance.now() - inicio) };
      } catch {}
      let bytes = 0;
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const clave = localStorage.key(i);
          if (clave?.startsWith("huarango:")) bytes += (clave.length + (localStorage.getItem(clave)?.length ?? 0)) * 2;
        }
      } catch {}
      const { navegador, sistema } = S.describirNavegador(navigator.userAgent);
      const e = espacioRef.current;
      const ultimo = ejecutadoRef.current;
      consola.actualizar(bloque, {
        tipo: "fastfetch",
        datos: {
          proyecto: S.estadisticas(e),
          gramatica: {
            metodo: GRAMATICA.metodo,
            producciones: GRAMATICA.producciones.length - 1,
            estados: GRAMATICA.estados,
            terminales: GRAMATICA.terminales.length,
            noTerminales: GRAMATICA.no_terminales.length,
            conflictos: GRAMATICA.conflictos.desplazamiento_reduccion + GRAMATICA.conflictos.reduccion_reduccion,
            resueltos: GRAMATICA.conflictos_resueltos_por_precedencia,
          },
          backend,
          navegador,
          sistema,
          pantalla: `${screen.width}×${screen.height} · ventana ${window.innerWidth}×${window.innerHeight}`,
          sesion: S.duracion(performance.now()),
          almacenamiento: `${(bytes / 1024).toFixed(1)} KB en localStorage`,
          ultima: ultimo && ultimo.respuesta && e.nodos[ultimo.id] ? `${E.ruta(e, ultimo.id)} · ${ultimo.respuesta.exito ? "✓ bien" : "✗ con errores"} · ${ultimo.respuesta.duracion_ms} ms` : null,
        },
      });
    },
    [consola],
  );

  const enviarComando = (entrada: string) => {
    const e = espacioRef.current;
    const carpeta = carpetaRef.current;
    const prompt = S.rutaPrompt(e, carpeta);
    // Ctrl+C con texto a medio escribir: se descarta la línea, como en bash.
    if (entrada.startsWith("\u0003")) {
      consola.agregar({ prompt, comando: entrada, cuerpo: { tipo: "lineas", lineas: [] } });
      return;
    }
    consola.recordar(entrada);
    const r = S.interpretar(e, carpeta, entrada, { activo: e.activo, ejemplos: EJEMPLOS.map((x) => ({ id: x.id, titulo: x.titulo })) });
    const efecto = r.efecto;
    if (efecto?.tipo === "ejecutar") {
      void ejecutarArchivo(efecto.id, entrada.trim());
      return;
    }
    if (efecto?.tipo === "limpiar") {
      consola.limpiar();
      return;
    }
    if (efecto?.tipo === "fastfetch") {
      void fastfetch(consola.agregar({ prompt, comando: entrada, cuerpo: { tipo: "fastfetch", datos: null } }));
      return;
    }
    let lineas = r.lineas;
    if (efecto?.tipo === "espacio") cambiarEspacio(efecto.espacio);
    else if (efecto?.tipo === "cd") consola.setCarpeta(efecto.carpeta);
    else if (efecto?.tipo === "abrir") cambiarEspacio(E.abrir(e, efecto.id));
    else if (efecto?.tipo === "ejemplo") {
      const nombre = abrirEjemplo(efecto.id);
      if (nombre) lineas = [[{ texto: "Abierto como " }, { texto: nombre, tono: "archivo" }, { texto: " en la raíz del proyecto.", tono: "tenue" }]];
    } else if (efecto?.tipo === "historial") {
      const ancho = String(consola.historial.length + 1).length;
      lineas = [...consola.historial, entrada.trim()].map((c, i) => [{ texto: `${String(i + 1).padStart(ancho)}  `, tono: "tenue" as const }, { texto: c }]);
    } else if (efecto?.tipo === "salir") {
      setPanelMaximo(false);
      cambiarDiseno({ panel: false });
    }
    consola.agregar({ prompt, comando: entrada, cuerpo: { tipo: "lineas", lineas } });
  };
  const mostrarCompilador = useCallback(
    (vista: VistaCompilador) => setDiseno((d) => ({ ...d, compilador: true, vistaCompilador: vista })),
    [],
  );

  /* ---------- Compilador en pantalla completa o en otra ventana ---------- */

  const asideCompilador = useRef<HTMLElement>(null);
  const pantallaCompleta = usePantallaCompleta(asideCompilador);
  const verPantallaCompleta = useCallback(
    (vista: VistaCompilador) => {
      setDiseno((d) => ({ ...d, compilador: true, vistaCompilador: vista }));
      // El panel tiene que estar montado antes de pedir la pantalla completa.
      window.requestAnimationFrame(() => {
        if (!document.fullscreenElement) void asideCompilador.current?.requestFullscreen().catch(() => {});
      });
    },
    [],
  );

  // La ventana /compilador no ejecuta nada: recibe cada resultado por este canal y devuelve los clics en nodos.
  const canal = useRef<BroadcastChannel | null>(null);
  const saltarRef = useRef(saltar);
  const estadoCompilador = useRef<MensajeCompilador>({ tipo: "resultado", respuesta: null, archivo: null, ejecutando: false });
  useEffect(() => {
    saltarRef.current = saltar;
  });
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const c = new BroadcastChannel(CANAL_COMPILADOR);
    canal.current = c;
    c.onmessage = (evento: MessageEvent<MensajeCompilador>) => {
      if (evento.data?.tipo === "pedir") c.postMessage(estadoCompilador.current);
      if (evento.data?.tipo === "saltar") saltarRef.current(evento.data.linea);
    };
    return () => {
      c.close();
      canal.current = null;
    };
  }, []);
  useEffect(() => {
    const archivo = ejecutado && espacioRef.current.nodos[ejecutado] ? E.ruta(espacioRef.current, ejecutado) : null;
    estadoCompilador.current = { tipo: "resultado", respuesta, archivo, ejecutando };
    canal.current?.postMessage(estadoCompilador.current);
  }, [respuesta, ejecutado, ejecutando]);
  const accionEditor = useCallback((id: string) => editor.current?.accion(id), []);
  const conArchivo = !!activo;

  const menus: Menu[] = [
    {
      etiqueta: "Archivo",
      items: [
        { id: "nuevo-archivo", titulo: "Nuevo archivo .hua", atajo: "Ctrl+Alt+N", ejecutar: () => pedirCrear("archivo") },
        { id: "nueva-carpeta", titulo: "Nueva carpeta", ejecutar: () => pedirCrear("carpeta") },
        "-",
        { id: "abrir-ejemplo", titulo: "Abrir un ejemplo…", ejecutar: () => mostrarVista("ejemplos") },
        { id: "importar-archivos", titulo: "Importar archivos .hua…", ejecutar: () => selectorArchivos.current?.click() },
        { id: "importar-carpeta", titulo: "Importar carpeta…", ejecutar: () => selectorCarpeta.current?.click() },
        "-",
        { id: "descargar", titulo: "Descargar archivo .hua", habilitado: conArchivo, ejecutar: () => activo && exportarArchivo(activo.id) },
        { id: "descargar-zip", titulo: "Descargar proyecto .zip", ejecutar: exportarProyecto },
        "-",
        { id: "cerrar", titulo: "Cerrar editor", habilitado: conArchivo, ejecutar: () => activo && cambiarEspacio(E.cerrar(espacio, activo.id)) },
        {
          id: "cerrar-todo",
          titulo: "Cerrar todos los editores",
          habilitado: espacio.abiertos.length > 0,
          ejecutar: () => cambiarEspacio({ ...espacio, abiertos: [], activo: null }),
        },
      ],
    },
    {
      etiqueta: "Editar",
      items: [
        { id: "deshacer", titulo: "Deshacer", atajo: "Ctrl+Z", habilitado: conArchivo, ejecutar: () => accionEditor("undo") },
        { id: "rehacer", titulo: "Rehacer", atajo: "Ctrl+Y", habilitado: conArchivo, ejecutar: () => accionEditor("redo") },
        "-",
        { id: "buscar", titulo: "Buscar", atajo: "Ctrl+F", habilitado: conArchivo, ejecutar: () => accionEditor("actions.find") },
        { id: "reemplazar", titulo: "Reemplazar", atajo: "Ctrl+H", habilitado: conArchivo, ejecutar: () => accionEditor("editor.action.startFindReplaceAction") },
        { id: "buscar-archivos", titulo: "Buscar en archivos", atajo: "Ctrl+Mayús+F", ejecutar: () => mostrarVista("buscar") },
        "-",
        { id: "comentar", titulo: "Comentar o descomentar línea", atajo: "Ctrl+/", habilitado: conArchivo, ejecutar: () => accionEditor("editor.action.commentLine") },
      ],
    },
    {
      etiqueta: "Selección",
      items: [
        { id: "seleccionar-todo", titulo: "Seleccionar todo", atajo: "Ctrl+A", habilitado: conArchivo, ejecutar: () => accionEditor("editor.action.selectAll") },
        { id: "expandir", titulo: "Expandir selección", atajo: "Mayús+Alt+→", habilitado: conArchivo, ejecutar: () => accionEditor("editor.action.smartSelect.expand") },
        "-",
        { id: "copiar-abajo", titulo: "Copiar línea abajo", atajo: "Mayús+Alt+↓", habilitado: conArchivo, ejecutar: () => accionEditor("editor.action.copyLinesDownAction") },
        { id: "mover-arriba", titulo: "Mover línea arriba", atajo: "Alt+↑", habilitado: conArchivo, ejecutar: () => accionEditor("editor.action.moveLinesUpAction") },
        { id: "mover-abajo", titulo: "Mover línea abajo", atajo: "Alt+↓", habilitado: conArchivo, ejecutar: () => accionEditor("editor.action.moveLinesDownAction") },
        "-",
        { id: "cursor-arriba", titulo: "Agregar cursor arriba", atajo: "Ctrl+Alt+↑", habilitado: conArchivo, ejecutar: () => accionEditor("editor.action.insertCursorAbove") },
        { id: "cursor-abajo", titulo: "Agregar cursor abajo", atajo: "Ctrl+Alt+↓", habilitado: conArchivo, ejecutar: () => accionEditor("editor.action.insertCursorBelow") },
      ],
    },
    {
      etiqueta: "Ver",
      items: [
        { id: "paleta", titulo: "Paleta de comandos…", atajo: "Ctrl+Mayús+P", ejecutar: () => setPaleta(">") },
        "-",
        { id: "ver-explorador", titulo: "Explorador", atajo: "Ctrl+Mayús+E", ejecutar: () => mostrarVista("explorador") },
        { id: "ver-buscar", titulo: "Buscar", atajo: "Ctrl+Mayús+F", ejecutar: () => mostrarVista("buscar") },
        { id: "ver-ejemplos", titulo: "Ejemplos", ejecutar: () => mostrarVista("ejemplos") },
        "-",
        { id: "alternar-lateral", titulo: "Barra lateral", atajo: "Ctrl+B", marcado: diseno.lateral, ejecutar: () => cambiarDiseno({ lateral: !diseno.lateral }) },
        { id: "alternar-panel", titulo: "Panel", atajo: "Ctrl+J", marcado: diseno.panel, ejecutar: () => cambiarDiseno({ panel: !diseno.panel }) },
        {
          id: "alternar-compilador",
          titulo: "Vistas del compilador",
          atajo: "Ctrl+Alt+B",
          marcado: diseno.compilador,
          ejecutar: () => cambiarDiseno({ compilador: !diseno.compilador }),
        },
        { id: "alternar-minimapa", titulo: "Minimapa", marcado: diseno.minimapa, ejecutar: () => cambiarDiseno({ minimapa: !diseno.minimapa }) },
        "-",
        { id: "ver-problemas", titulo: "Problemas", atajo: "Ctrl+Mayús+M", ejecutar: () => mostrarPanel("problemas") },
        { id: "ver-terminal", titulo: "Terminal", atajo: "Ctrl+`", ejecutar: () => mostrarPanel("terminal") },
      ],
    },
    {
      etiqueta: "Ir",
      items: [
        { id: "ir-archivo", titulo: "Ir a un archivo…", atajo: "Ctrl+P", ejecutar: () => setPaleta("") },
        { id: "ir-linea", titulo: "Ir a una línea…", atajo: "Ctrl+G", habilitado: conArchivo, ejecutar: () => setPaleta(":") },
        "-",
        { id: "siguiente-problema", titulo: "Siguiente problema", atajo: "F8", habilitado: conArchivo, ejecutar: () => accionEditor("editor.action.marker.next") },
        { id: "anterior-problema", titulo: "Problema anterior", atajo: "Mayús+F8", habilitado: conArchivo, ejecutar: () => accionEditor("editor.action.marker.prev") },
      ],
    },
    {
      etiqueta: "Ejecutar",
      items: [
        { id: "ejecutar", titulo: "Ejecutar programa", atajo: "Ctrl+Enter", habilitado: conArchivo && !ejecutando, ejecutar: () => void ejecutarActual() },
        "-",
        { id: "ver-arbol", titulo: "Ver el árbol sintáctico", ejecutar: () => mostrarCompilador("arbol") },
        { id: "ver-arbol-texto", titulo: "Ver el AST en texto (print_ast)", ejecutar: () => mostrarCompilador("texto") },
        { id: "ver-flujo", titulo: "Ver el diagrama de flujo", ejecutar: () => mostrarCompilador("flujo") },
        { id: "ver-derivacion", titulo: "Ver el árbol de derivación", ejecutar: () => mostrarCompilador("derivacion") },
        { id: "compilador-completo", titulo: "Compilador en pantalla completa", habilitado: pantallaCompleta.disponible, ejecutar: () => verPantallaCompleta(diseno.vistaCompilador) },
        { id: "compilador-ventana", titulo: "Abrir el compilador en otra ventana", ejecutar: () => abrirVentanaCompilador(diseno.vistaCompilador) },
        "-",
        { id: "ver-tokens", titulo: "Ver los tokens", ejecutar: () => mostrarPanel("tokens") },
        { id: "ver-simbolos", titulo: "Ver la tabla de símbolos", ejecutar: () => mostrarPanel("simbolos") },
        { id: "ver-traza", titulo: "Ver la traza LALR", ejecutar: () => mostrarPanel("traza") },
        "-",
        { id: "ver-semantico", titulo: "Ver el análisis semántico", ejecutar: () => mostrarPanel("semantico") },
        { id: "ver-intermedio", titulo: "Ver el código de tres direcciones y las cuádruplas", ejecutar: () => mostrarPanel("intermedio") },
        { id: "ver-optimizacion", titulo: "Ver la optimización paso a paso", ejecutar: () => mostrarPanel("optimizacion") },
        { id: "ver-comparacion", titulo: "Ver la comparación original vs. optimizado", ejecutar: () => mostrarPanel("comparacion") },
        { id: "ver-bytecode", titulo: "Ver el Python Bytecode", ejecutar: () => mostrarPanel("bytecode") },
      ],
    },
    {
      etiqueta: "Ayuda",
      items: [
        { id: "aprende", titulo: "Aprende paso a paso", ejecutar: () => router.push("/aprende") },
        { id: "referencia", titulo: "Referencia del lenguaje", ejecutar: () => router.push("/docs") },
        { id: "como-funciona", titulo: "Cómo funciona el compilador", ejecutar: () => router.push("/docs#como-funciona") },
        { id: "galeria", titulo: "Galería de ejemplos", ejecutar: () => router.push("/ejemplos") },
        "-",
        { id: "inicio", titulo: "Página de inicio de Huarango", ejecutar: () => router.push("/") },
      ],
    },
  ];

  const comandosEjemplos: Comando[] = EJEMPLOS.map((e) => ({ id: `ejemplo-${e.id}`, categoria: "Ejemplo", titulo: e.titulo, ejecutar: () => abrirEjemplo(e.id) }));

  const archivosPaleta = useMemo(
    () =>
      Object.values(espacio.nodos)
        .filter((n) => n.tipo === "archivo")
        .map((n) => ({ id: n.id, nombre: n.nombre, ruta: E.ruta(espacio, n.id) }))
        .sort((a, b) => a.ruta.localeCompare(b.ruta, "es", { numeric: true })),
    [espacio],
  );

  // Atajos de VS Code. Van en captura para adelantarse a Monaco (que usa F1 y Ctrl+G para sus propios cuadros).
  const atajos = useRef<(e: KeyboardEvent) => void>(() => {});
  const manejarAtajo = (e: KeyboardEvent) => {
    const ctrl = e.ctrlKey || e.metaKey;
    const tecla = e.key.toLowerCase();
    let hacer: (() => void) | null = null;
    if (ctrl && e.shiftKey && !e.altKey && tecla === "p") hacer = () => setPaleta(">");
    else if (e.key === "F1") hacer = () => setPaleta(">");
    else if (ctrl && !e.shiftKey && !e.altKey && tecla === "p") hacer = () => setPaleta("");
    else if (ctrl && !e.shiftKey && !e.altKey && tecla === "g" && conArchivo) hacer = () => setPaleta(":");
    else if (ctrl && !e.shiftKey && !e.altKey && tecla === "b") hacer = () => cambiarDiseno({ lateral: !diseno.lateral });
    else if (ctrl && !e.shiftKey && e.altKey && tecla === "b") hacer = () => cambiarDiseno({ compilador: !diseno.compilador });
    else if (ctrl && !e.shiftKey && !e.altKey && tecla === "j") hacer = () => cambiarDiseno({ panel: !diseno.panel });
    else if (ctrl && !e.shiftKey && (e.code === "Backquote" || tecla === "`")) hacer = () => mostrarPanel("terminal");
    else if (ctrl && e.shiftKey && tecla === "e") hacer = () => mostrarVista("explorador");
    else if (ctrl && e.shiftKey && tecla === "f") hacer = () => mostrarVista("buscar");
    else if (ctrl && e.shiftKey && tecla === "m") hacer = () => mostrarPanel("problemas");
    else if (ctrl && e.altKey && tecla === "n") hacer = () => pedirCrear("archivo");
    else if (ctrl && !e.shiftKey && !e.altKey && e.key === "Enter") hacer = () => void ejecutarActual();
    else if (ctrl && !e.shiftKey && !e.altKey && tecla === "s") hacer = () => avisar(sinEspacio ? "No se pudo guardar: descarga el .zip." : "Guardado en este navegador. Se guarda solo mientras escribes.");
    if (!hacer) return;
    e.preventDefault();
    e.stopPropagation();
    hacer();
  };
  useEffect(() => {
    atajos.current = manejarAtajo;
  });
  useEffect(() => {
    const oyente = (e: KeyboardEvent) => atajos.current(e);
    window.addEventListener("keydown", oyente, true);
    return () => window.removeEventListener("keydown", oyente, true);
  }, []);

  // La terminal nombra el archivo cuyo resultado muestra; sin resultado, el archivo que se ejecutaría.
  const conResultado = !!(respuesta || errorConexion || ejecutando) && !!ejecutado && !!espacio.nodos[ejecutado];
  const rutaEjecutada = conResultado ? E.ruta(espacio, ejecutado!) : activo ? E.ruta(espacio, activo.id) : null;
  // Las marcas de error se dibujan solo sobre el archivo que se ejecutó.
  const diagnosticos = activo && activo.id === ejecutado ? (respuesta?.diagnosticos ?? []) : [];
  const errores = (respuesta?.diagnosticos.length ?? 0) + (errorConexion ? 1 : 0);
  const nombresAbiertos = espacio.abiertos.map((id) => espacio.nodos[id]?.nombre);
  const repetidos = new Set(nombresAbiertos.filter((n, i) => nombresAbiertos.indexOf(n) !== i));
  const migas = activo ? E.ruta(espacio, activo.id).split("/") : [];

  /* ---------- Barra lateral ---------- */

  const vistaActual = VISTAS.find((v) => v.id === diseno.vista)!;
  const barraLateral = (
    <aside
      aria-label={vistaActual.titulo}
      className={`flex min-h-0 flex-col border-r border-tinta-3 bg-tinta ${
        estrecho ? "absolute inset-y-0 left-12 z-30 w-[min(20rem,calc(100vw-3rem))]" : "shrink-0"
      }`}
      style={estrecho ? undefined : { width: diseno.anchoLateral }}
    >
      <div className="flex h-[2.1875rem] shrink-0 items-center justify-between pl-5 pr-2">
        <h2 className="etiqueta text-[0.75rem] text-humo-claro">{vistaActual.titulo}</h2>
        {estrecho && (
          <button type="button" aria-label="Cerrar la barra lateral" onClick={() => cambiarDiseno({ lateral: false })} className={`${BOTON_ICONO} size-6`}>
            <IconoCerrar className="size-4" />
          </button>
        )}
      </div>
      {diseno.vista === "explorador" && (
        <Explorador
          ref={explorador}
          espacio={espacio}
          alCambiar={cambiarEspacio}
          alAvisar={avisar}
          alImportarArchivos={() => selectorArchivos.current?.click()}
          alImportarCarpeta={() => selectorCarpeta.current?.click()}
          alSoltarExterno={(datos, destino) => void desdeArrastre(datos).then((lista) => importar(lista, destino))}
          alExportarArchivo={exportarArchivo}
          alExportarProyecto={exportarProyecto}
        />
      )}
      {diseno.vista === "buscar" && <Busqueda espacio={espacio} alIr={irA} />}
      {diseno.vista === "ejemplos" && (
        <div className="min-h-0 flex-1 overflow-y-auto pb-3">
          <p className="px-5 pb-2 text-[0.75rem] leading-relaxed text-humo-claro">Cada ejemplo se abre como un archivo nuevo de tu proyecto.</p>
          <ul>
            {EJEMPLOS.map((ej) => (
              <li key={ej.id}>
                <button
                  type="button"
                  onClick={() => abrirEjemplo(ej.id)}
                  className="group flex w-full items-start gap-3 px-5 py-2 text-left outline-offset-[-2px] hover:bg-tinta-3/50"
                >
                  <span aria-hidden className={`mt-1 size-2.5 shrink-0 ${FONDO[ej.tinta]}`} />
                  <span className="min-w-0">
                    <span className="block text-[0.8125rem] text-papel">{ej.titulo}</span>
                    <span className="block truncate font-codigo text-[0.6875rem] text-humo-claro">{ej.concepto}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <Link href="/ejemplos" className="mx-5 mt-2 inline-block text-[0.75rem] text-celeste underline-offset-4 hover:underline">
            Ver la galería con el resultado de cada uno →
          </Link>
        </div>
      )}
    </aside>
  );

  /* ---------- Grupo de editores ---------- */

  const grupoEditores = (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-tinta-2">
      <div className="flex h-[2.1875rem] shrink-0 bg-tinta">
        <div role="tablist" aria-label="Archivos abiertos" className="sin-barra flex min-w-0 flex-1 overflow-x-auto">
          {espacio.abiertos.map((id) => {
            const nodo = espacio.nodos[id];
            if (!nodo) return null;
            const esActivo = id === espacio.activo;
            const carpeta = nodo.padre ? espacio.nodos[nodo.padre]?.nombre : null;
            const conErrores = id === ejecutado && (respuesta?.diagnosticos.length ?? 0) > 0;
            return (
              <div
                key={id}
                className={`group relative flex shrink-0 items-center border-r border-tinta-3 ${
                  esActivo ? "bg-tinta-2" : "bg-tinta hover:bg-tinta-2/50"
                }`}
                onAuxClick={(e) => {
                  if (e.button === 1) cambiarEspacio(E.cerrar(espacio, id));
                }}
              >
                {esActivo && <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-verde" />}
                <button
                  type="button"
                  role="tab"
                  aria-selected={esActivo}
                  title={E.ruta(espacio, id)}
                  onClick={() => {
                    cambiarEspacio(E.abrir(espacio, id));
                    // Clic en una pestaña: el foco va al editor (en el cuadro siguiente, cuando el botón ya lo tomó).
                    requestAnimationFrame(() => editor.current?.enfocar());
                  }}
                  className={`flex h-full items-center gap-1.5 pl-3 pr-1 text-[0.8125rem] outline-offset-[-3px] ${
                    conErrores ? "text-fucsia" : esActivo ? "text-papel" : "text-humo-claro"
                  }`}
                >
                  <IconoHua className="size-4 text-verde" />
                  {nodo.nombre}
                  {carpeta && repetidos.has(nodo.nombre) && <span className="text-[0.75rem] text-humo-claro">{carpeta}</span>}
                  {conErrores && <span className="font-codigo text-[0.6875rem]">{respuesta!.diagnosticos.length}</span>}
                </button>
                <button
                  type="button"
                  aria-label={`Cerrar ${nodo.nombre}`}
                  title="Cerrar (clic central)"
                  onClick={() => cambiarEspacio(E.cerrar(espacio, id))}
                  className={`${BOTON_ICONO} mr-1.5 size-5 ${esActivo ? "" : "opacity-0 focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"}`}
                >
                  <IconoCerrar className="size-3.5" />
                </button>
              </div>
            );
          })}
        </div>
        <div className="flex shrink-0 items-center gap-1 px-2">
          <button
            type="button"
            onClick={() => void ejecutarActual()}
            disabled={!activo || ejecutando}
            title={activo ? `Ejecutar ${activo.nombre} (Ctrl+Enter)` : "Abre un archivo para ejecutarlo"}
            className="flex h-[1.625rem] items-center gap-1.5 bg-verde pl-2 pr-2.5 text-[0.8125rem] font-bold text-tinta transition-colors duration-150 hover:bg-papel disabled:opacity-50 disabled:hover:bg-verde"
          >
            <IconoEjecutar className="size-3.5" />
            {ejecutando ? "Ejecutando…" : "Ejecutar"}
            <kbd className="hidden font-codigo text-[0.6875rem] font-normal opacity-70 xl:inline">Ctrl+Enter</kbd>
          </button>
        </div>
      </div>
      {activo && (
        <nav aria-label="Ruta del archivo" className="flex h-[1.375rem] shrink-0 items-center gap-1 px-3 text-[0.8125rem] text-humo-claro">
          {migas.map((parte, i) => (
            <span key={i} className="flex items-center gap-1">
              {i > 0 && <span aria-hidden className="text-humo">›</span>}
              {i === migas.length - 1 ? (
                <span className="flex items-center gap-1 text-papel">
                  <IconoHua className="size-3.5 text-verde" />
                  {parte}
                </span>
              ) : (
                parte
              )}
            </span>
          ))}
        </nav>
      )}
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
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center border-2 border-dashed border-celeste bg-tinta/85">
            <p className="text-[0.875rem] text-celeste">Suelta archivos .hua o una carpeta para importarlos</p>
          </div>
        )}
        {activo ? (
          <EditorCodigo
            archivo={activo.id}
            valor={activo.codigo}
            diagnosticos={diagnosticos}
            alCambiar={escribir}
            alEjecutar={ejecutarActual}
            enfocar={!estrecho}
            salto={salto && salto.archivo === activo.id ? salto : null}
            alCursor={cursor.poner}
            control={editor}
            minimapa={diseno.minimapa && !estrecho}
          />
        ) : (
          <Bienvenida acciones={{ nuevo: () => pedirCrear("archivo"), paleta: () => setPaleta(">"), archivo: () => setPaleta(""), ejemplos: () => mostrarVista("ejemplos") }} />
        )}
      </div>
    </div>
  );

  /* ---------- Vistas del compilador (barra lateral secundaria) ---------- */

  const compilador = (
    <aside
      ref={asideCompilador}
      aria-label="Vistas del compilador"
      className={`flex min-h-0 flex-col border-l border-tinta-3 bg-tinta ${estrecho ? "absolute inset-y-0 right-0 z-30 w-[calc(100vw-3rem)]" : "shrink-0"}`}
      style={estrecho ? undefined : { width: diseno.anchoCompilador }}
    >
      <div className="flex h-[2.1875rem] shrink-0 items-center pl-3 pr-1">
        <h2 className="sr-only">Compilador</h2>
        <PestanasCompilador activa={diseno.vistaCompilador} alCambiar={(v) => cambiarDiseno({ vistaCompilador: v })} />
        {!estrecho && (
          <button
            type="button"
            aria-label="Abrir las vistas del compilador en otra ventana"
            title="Abrir en otra ventana"
            onClick={() => abrirVentanaCompilador(diseno.vistaCompilador)}
            className={`${BOTON_ICONO} size-[1.625rem]`}
          >
            <IconoVentana className="size-4" />
          </button>
        )}
        {pantallaCompleta.disponible && (
          <button
            type="button"
            aria-label={pantallaCompleta.activa ? "Salir de pantalla completa (Esc)" : "Ver el compilador en pantalla completa"}
            title={pantallaCompleta.activa ? "Salir de pantalla completa (Esc)" : "Pantalla completa"}
            aria-pressed={pantallaCompleta.activa}
            onClick={pantallaCompleta.alternar}
            className={`${BOTON_ICONO} size-[1.625rem]`}
          >
            <IconoPantallaCompleta activa={pantallaCompleta.activa} className="size-4" />
          </button>
        )}
        <button type="button" aria-label="Ocultar las vistas del compilador (Ctrl+Alt+B)" title="Ocultar (Ctrl+Alt+B)" onClick={() => cambiarDiseno({ compilador: false })} className={`${BOTON_ICONO} size-[1.625rem]`}>
          <IconoCerrar className="size-4" />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col bg-tinta-2">
        <Diagramas
          arbol={respuesta?.arbol ?? null}
          arbolTexto={respuesta?.arbol_texto ?? null}
          derivacion={respuesta?.derivacion ?? null}
          motivoSinDerivacion={respuesta?.traza?.motivo}
          vista={diseno.vistaCompilador}
          alSaltar={(linea) => saltar(linea)}
        />
      </div>
    </aside>
  );

  /* ---------- Composición ---------- */

  const anchoVentana = typeof window === "undefined" ? 1440 : window.innerWidth;
  const panelVisible = diseno.panel;
  const editorVisible = !(panelVisible && panelMaximo);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-tinta text-papel">
      {/* Barra de título */}
      <header className="relative z-40 flex h-[2.1875rem] shrink-0 items-stretch border-b border-tinta-3 bg-tinta">
        <Link href="/" aria-label="Huarango, página de inicio" title="Huarango" className="grid w-12 shrink-0 place-items-center outline-offset-[-3px] hover:bg-tinta-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" className="size-[1.375rem]" />
        </Link>
        <BarraMenus menus={menus} compacta={estrecho} />
        <div className="flex min-w-0 flex-1 items-center justify-center px-2">
          <button
            type="button"
            onClick={() => setPaleta("")}
            title="Buscar archivos (Ctrl+P) · comandos (Ctrl+Mayús+P)"
            className="flex h-6 w-full max-w-[26rem] items-center justify-center gap-2 border border-tinta-3 bg-tinta-2 px-2 text-[0.8125rem] text-humo-claro outline-offset-0 hover:border-humo hover:text-papel"
          >
            <IconoBuscar className="size-3.5 shrink-0" />
            <span className="truncate">{estrecho ? "Buscar" : "Huarango · buscar archivos y comandos"}</span>
          </button>
        </div>
        <div className="flex shrink-0 items-center gap-px pr-1.5">
          <button type="button" aria-pressed={diseno.lateral} title="Barra lateral (Ctrl+B)" aria-label="Mostrar u ocultar la barra lateral" onClick={() => cambiarDiseno({ lateral: !diseno.lateral })} className={`${BOTON_ICONO} size-7`}>
            <IconoBarraLateral activa={diseno.lateral} className="size-4" />
          </button>
          <button type="button" aria-pressed={diseno.panel} title="Panel (Ctrl+J)" aria-label="Mostrar u ocultar el panel" onClick={() => cambiarDiseno({ panel: !diseno.panel })} className={`${BOTON_ICONO} size-7`}>
            <IconoPanel activa={diseno.panel} className="size-4" />
          </button>
          <button
            type="button"
            aria-pressed={diseno.compilador}
            title="Vistas del compilador (Ctrl+Alt+B)"
            aria-label="Mostrar u ocultar las vistas del compilador"
            onClick={() => cambiarDiseno({ compilador: !diseno.compilador })}
            className={`${BOTON_ICONO} size-7`}
          >
            <IconoBarraDerecha activa={diseno.compilador} className="size-4" />
          </button>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1">
        {/* Barra de actividad */}
        <nav aria-label="Barra de actividad" className="z-40 flex w-12 shrink-0 flex-col justify-between border-r border-tinta-3 bg-tinta">
          <div className="flex flex-col">
            {VISTAS.map((v) => {
              const activa = diseno.lateral && diseno.vista === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={activa}
                  aria-label={v.titulo}
                  title={v.atajo ? `${v.titulo} (${v.atajo})` : v.titulo}
                  onClick={() => mostrarVista(v.id, true)}
                  className={`relative grid h-12 place-items-center outline-offset-[-3px] ${activa ? "text-papel" : "text-humo-claro hover:text-papel"}`}
                >
                  {activa && <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-verde" />}
                  <v.Icono className="size-6" />
                </button>
              );
            })}
          </div>
          <div className="flex flex-col pb-1">
            {[
              { href: "/aprende", titulo: "Aprende paso a paso", Icono: IconoAprende, tinta: "hover:text-amarillo" },
              { href: "/docs", titulo: "Documentación", Icono: IconoDocs, tinta: "hover:text-celeste" },
            ].map((l) => (
              <Link key={l.href} href={l.href} title={l.titulo} aria-label={l.titulo} className={`grid h-12 place-items-center text-humo-claro outline-offset-[-3px] ${l.tinta}`}>
                <l.Icono className="size-6" />
              </Link>
            ))}
          </div>
        </nav>

        {diseno.lateral && barraLateral}
        {diseno.lateral && estrecho && <div aria-hidden className="absolute inset-0 left-12 z-20 bg-tinta/60" onClick={() => cambiarDiseno({ lateral: false })} />}
        {diseno.lateral && !estrecho && (
          <Divisor
            orientacion="vertical"
            etiqueta="Ancho de la barra lateral"
            valor={diseno.anchoLateral}
            minimo={170}
            maximo={Math.max(240, Math.round(anchoVentana * 0.4))}
            sentido={1}
            alCambiar={(v) => cambiarDiseno({ anchoLateral: v })}
            alRestaurar={() => cambiarDiseno({ anchoLateral: DISENO_INICIAL.anchoLateral })}
          />
        )}

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {editorVisible && grupoEditores}
          {panelVisible && editorVisible && (
            <Divisor
              orientacion="horizontal"
              etiqueta="Alto del panel"
              valor={diseno.altoPanel}
              minimo={110}
              maximo={Math.max(200, (typeof window === "undefined" ? 900 : window.innerHeight) - 220)}
              sentido={-1}
              alCambiar={(v) => cambiarDiseno({ altoPanel: v })}
              alRestaurar={() => cambiarDiseno({ altoPanel: DISENO_INICIAL.altoPanel })}
            />
          )}
          {panelVisible && (
            <div className={`flex min-h-0 flex-col border-t border-tinta-3 ${editorVisible ? "shrink-0" : "flex-1"}`} style={editorVisible ? { height: estrecho ? "38%" : diseno.altoPanel } : undefined}>
              <Panel
                pestana={diseno.pestanaPanel}
                alCambiarPestana={(p) => {
                  cambiarDiseno({ pestanaPanel: p });
                  if (p === "terminal") setFocoConsola((n) => n + 1);
                }}
                terminal={
                  <Consola
                    bloques={consola.bloques}
                    ruta={S.rutaPrompt(espacio, carpetaShell)}
                    historial={consola.historial}
                    ejecutando={ejecutando}
                    foco={focoConsola}
                    alEnviar={enviarComando}
                    alCompletar={(texto) => S.completar(espacio, carpetaShell, texto)}
                    alCancelar={limpiar}
                    alLimpiar={consola.limpiar}
                    alSaltar={irA}
                  />
                }
                respuesta={respuesta}
                errorConexion={errorConexion}
                archivo={rutaEjecutada}
                alSaltar={saltar}
                alLimpiar={() => {
                  // En la terminal, la papelera limpia la terminal; en el resto, los resultados.
                  if (diseno.pestanaPanel === "terminal") consola.limpiar();
                  else {
                    limpiar();
                    setEjecutado(null);
                  }
                }}
                maximizado={panelMaximo}
                alMaximizar={() => setPanelMaximo((m) => !m)}
                alCerrar={() => {
                  setPanelMaximo(false);
                  cambiarDiseno({ panel: false });
                }}
              />
            </div>
          )}
        </div>

        {diseno.compilador && !estrecho && (
          <Divisor
            orientacion="vertical"
            etiqueta="Ancho de las vistas del compilador"
            valor={diseno.anchoCompilador}
            minimo={280}
            maximo={Math.max(320, Math.round(anchoVentana * 0.55))}
            sentido={-1}
            alCambiar={(v) => cambiarDiseno({ anchoCompilador: v })}
            alRestaurar={() => cambiarDiseno({ anchoCompilador: DISENO_INICIAL.anchoCompilador })}
          />
        )}
        {diseno.compilador && compilador}
      </div>

      {/* Barra de estado: la cinta verde de la sección Editor; fucsia si no se puede guardar. */}
      <footer
        className={`flex h-[1.375rem] shrink-0 items-stretch text-[0.75rem] text-tinta ${sinEspacio ? "bg-fucsia" : "bg-verde"}`}
        aria-label="Barra de estado"
      >
        <button
          type="button"
          onClick={() => mostrarPanel("problemas")}
          title="Ver los problemas (Ctrl+Mayús+M)"
          className="flex shrink-0 items-center gap-1 px-2.5 outline-offset-[-2px] outline-tinta hover:bg-tinta/15"
        >
          {errores > 0 ? <IconoError className="size-3.5" /> : <IconoOk className="size-3.5" />}
          <span className="font-codigo">{errores}</span>
          <span className="sr-only">{errores === 1 ? "problema" : "problemas"}</span>
        </button>
        <p role="status" className="flex min-w-0 items-center truncate px-2">
          {sinEspacio
            ? "No se pudo guardar: el proyecto supera la capacidad del navegador. Descarga el .zip."
            : (aviso ??
              (ejecutando
                ? "Compilando…"
                : respuesta
                  ? respuesta.exito
                    ? `✓ ${rutaEjecutada} terminó bien en ${respuesta.duracion_ms} ms`
                    : `✗ ${rutaEjecutada}: ${errores} ${errores === 1 ? "error" : "errores"}`
                  : ""))}
        </p>
        <div className="ml-auto flex shrink-0 items-stretch">
          {activo && <PosicionCursor almacen={cursor} />}
          {activo && !estrecho && (
            <>
              <span className="flex items-center px-2.5">Espacios: 4</span>
              <span className="flex items-center px-2.5">UTF-8</span>
              <span className="flex items-center px-2.5">LF</span>
              <span className="flex items-center px-2.5 font-bold">Huarango</span>
            </>
          )}
          {!estrecho && <span className="flex items-center px-2.5">Guardado en este navegador</span>}
        </div>
      </footer>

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

      {paleta !== null && (
        <Paleta
          inicial={paleta}
          menus={menus}
          extra={comandosEjemplos}
          archivos={archivosPaleta}
          lineas={activo ? activo.codigo.split("\n").length : 0}
          alAbrirArchivo={(id) => cambiarEspacio(E.abrir(espacioRef.current, id))}
          alIrALinea={(linea) => activo && irA(activo.id, linea, 1)}
          alCerrar={() => {
            setPaleta(null);
            requestAnimationFrame(() => editor.current?.enfocar());
          }}
        />
      )}
    </div>
  );
}

function PosicionCursor({ almacen }: { almacen: ReturnType<typeof crearAlmacen<Cursor | null>> }) {
  const cursor = useSyncExternalStore(almacen.suscribir, almacen.leer, () => null);
  if (!cursor) return null;
  return (
    <span className="flex items-center px-2.5 font-codigo">
      Ln {cursor.linea}, Col {cursor.columna}
      {cursor.seleccionados > 0 && ` (${cursor.seleccionados} sel.)`}
    </span>
  );
}

/** Lo que VS Code muestra con el editor vacío: la marca de agua y los atajos para empezar. */
function Bienvenida({ acciones }: { acciones: { nuevo: () => void; paleta: () => void; archivo: () => void; ejemplos: () => void } }) {
  const filas: [string, string, () => void][] = [
    ["Nuevo archivo .hua", "Ctrl+Alt+N", acciones.nuevo],
    ["Ir a un archivo", "Ctrl+P", acciones.archivo],
    ["Mostrar todos los comandos", "Ctrl+Mayús+P", acciones.paleta],
    ["Abrir un ejemplo", "", acciones.ejemplos],
  ];
  return (
    <div className="flex h-full flex-col items-center justify-center gap-8 p-6">
      <svg aria-hidden viewBox="0 0 48 48" className="size-36 text-tinta-3">
        <path d="M7 8h9v12h16V8h9v32h-9V28H16v12H7z" fill="currentColor" />
      </svg>
      <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-2.5 text-[0.8125rem] pointer-coarse:grid-cols-1 pointer-coarse:[&_dt]:text-center">
        {filas.map(([texto, atajo, hacer]) => (
          <div key={texto} className="contents">
            <dt className="text-right">
              <button type="button" onClick={hacer} className="text-humo-claro hover:text-papel">
                {texto}
              </button>
            </dt>
            <dd className="font-codigo text-[0.75rem] text-humo-claro pointer-coarse:hidden">
              {atajo &&
                atajo.split("+").map((k, i) => (
                  <span key={i}>
                    {i > 0 && <span className="px-0.5">+</span>}
                    <kbd className="border border-tinta-3 bg-tinta px-1.5 py-px text-papel">{k}</kbd>
                  </span>
                ))}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
