/*
 * Espacio de trabajo del editor: un árbol de carpetas y archivos .hua que vive en el navegador.
 * Todas las operaciones son puras: reciben un espacio y devuelven uno nuevo o un error para el usuario.
 * No importa nada de la aplicación para poder probarse con `node --test`.
 */

export const EXTENSION = ".hua";
export const MAX_NODOS = 300;
export const MAX_PROFUNDIDAD = 8;
export const MAX_NOMBRE = 60;
const PROHIBIDOS = /[\\/:*?"<>|\u0000-\u001f]/;

export type Tipo = "archivo" | "carpeta";

export type Nodo = {
  id: string;
  tipo: Tipo;
  nombre: string;
  padre: string | null;
  /** Solo los archivos tienen código; las carpetas guardan "". */
  codigo: string;
};

export type Espacio = {
  version: 1;
  nodos: Record<string, Nodo>;
  /** Pestañas abiertas, en orden. */
  abiertos: string[];
  activo: string | null;
  expandidas: string[];
};

export type Resultado = { espacio: Espacio; id: string } | { error: string };

let contador = 0;
export function nuevoId() {
  contador += 1;
  return `n${Date.now().toString(36)}${contador.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function espacioInicial(codigo: string): Espacio {
  const id = nuevoId();
  return {
    version: 1,
    nodos: { [id]: { id, tipo: "archivo", nombre: "programa.hua", padre: null, codigo } },
    abiertos: [id],
    activo: id,
    expandidas: [],
  };
}

/* ---------- Consultas ---------- */

const ORDEN = new Intl.Collator("es", { numeric: true, sensitivity: "base" });

/** Hijos de una carpeta (null = raíz): primero carpetas, luego archivos, cada grupo en orden natural. */
export function hijos(e: Espacio, padre: string | null) {
  return Object.values(e.nodos)
    .filter((n) => n.padre === padre)
    .sort((a, b) => (a.tipo === b.tipo ? ORDEN.compare(a.nombre, b.nombre) : a.tipo === "carpeta" ? -1 : 1));
}

export function ruta(e: Espacio, id: string) {
  const partes: string[] = [];
  for (let n: Nodo | undefined = e.nodos[id]; n; n = n.padre ? e.nodos[n.padre] : undefined) partes.unshift(n.nombre);
  return partes.join("/");
}

export function profundidad(e: Espacio, id: string | null) {
  let nivel = 0;
  for (let n = id ? e.nodos[id] : undefined; n; n = n.padre ? e.nodos[n.padre] : undefined) nivel += 1;
  return nivel;
}

/** El nodo y todos sus descendientes. */
export function descendientes(e: Espacio, id: string) {
  const resultado = [id];
  for (let i = 0; i < resultado.length; i++) {
    for (const n of Object.values(e.nodos)) if (n.padre === resultado[i]) resultado.push(n.id);
  }
  return resultado;
}

export function contarArchivos(e: Espacio, id: string) {
  return descendientes(e, id).filter((d) => e.nodos[d].tipo === "archivo").length;
}

/** La carpeta donde se crea algo según lo seleccionado: la propia carpeta o la del archivo. */
export function carpetaDestino(e: Espacio, seleccionado: string | null) {
  const nodo = seleccionado ? e.nodos[seleccionado] : undefined;
  if (!nodo) return null;
  return nodo.tipo === "carpeta" ? nodo.id : nodo.padre;
}

/* ---------- Nombres ---------- */

/** Comprueba un nombre y, en archivos, añade .hua si falta. Devuelve el nombre final o un error. */
export function normalizarNombre(nombre: string, tipo: Tipo): { nombre: string } | { error: string } {
  let limpio = nombre.trim();
  if (!limpio) return { error: "El nombre no puede quedar vacío." };
  if (limpio === "." || limpio === "..") return { error: `«${limpio}» no es un nombre válido.` };
  if (PROHIBIDOS.test(limpio)) return { error: 'El nombre no puede llevar \\ / : * ? " < > |.' };
  if (tipo === "archivo") {
    if (!limpio.toLowerCase().endsWith(EXTENSION)) {
      if (/\.[a-z0-9]{1,5}$/i.test(limpio)) return { error: `Los programas de Huarango terminan en ${EXTENSION}.` };
      limpio += EXTENSION;
    }
    if (limpio.length === EXTENSION.length) return { error: "Falta el nombre antes de .hua." };
  }
  if (limpio.length > MAX_NOMBRE) return { error: `El nombre admite hasta ${MAX_NOMBRE} caracteres.` };
  return { nombre: limpio };
}

/**
 * Qué hace Enter (o salir del campo) con el nombre escrito. Al crear, el nombre propuesto se acepta tal cual;
 * al renombrar, dejarlo igual o vacío solo cierra el campo.
 */
export function confirmacionNombre(modo: "crear" | "renombrar", valor: string, inicial: string): "confirmar" | "cancelar" {
  if (valor.trim() === "") return "cancelar";
  if (modo === "renombrar" && valor === inicial) return "cancelar";
  return "confirmar";
}

function chocaCon(e: Espacio, padre: string | null, nombre: string, excepto?: string) {
  return hijos(e, padre).find((n) => n.id !== excepto && ORDEN.compare(n.nombre, nombre) === 0);
}

/** «programa.hua» → «programa-2.hua» si ya existe en esa carpeta. */
export function nombreLibre(e: Espacio, padre: string | null, nombre: string) {
  if (!chocaCon(e, padre, nombre)) return nombre;
  const punto = nombre.toLowerCase().endsWith(EXTENSION) ? nombre.length - EXTENSION.length : nombre.length;
  const base = nombre.slice(0, punto);
  const extension = nombre.slice(punto);
  for (let i = 2; ; i++) {
    const candidato = `${base}-${i}${extension}`;
    if (!chocaCon(e, padre, candidato)) return candidato;
  }
}

/* ---------- Operaciones ---------- */

export function crear(e: Espacio, padre: string | null, tipo: Tipo, nombre: string, codigo = ""): Resultado {
  if (padre !== null && e.nodos[padre]?.tipo !== "carpeta") return { error: "La carpeta de destino ya no existe." };
  if (Object.keys(e.nodos).length >= MAX_NODOS) return { error: `El espacio admite hasta ${MAX_NODOS} archivos y carpetas.` };
  if (profundidad(e, padre) >= MAX_PROFUNDIDAD) return { error: `Las carpetas se anidan hasta ${MAX_PROFUNDIDAD} niveles.` };
  const normal = normalizarNombre(nombre, tipo);
  if ("error" in normal) return normal;
  const choque = chocaCon(e, padre, normal.nombre);
  if (choque) return { error: `Ya hay ${choque.tipo === "carpeta" ? "una carpeta" : "un archivo"} «${choque.nombre}» aquí.` };
  const id = nuevoId();
  const nodo: Nodo = { id, tipo, nombre: normal.nombre, padre, codigo: tipo === "archivo" ? codigo : "" };
  const expandidas = padre && !e.expandidas.includes(padre) ? [...e.expandidas, padre] : e.expandidas;
  return { espacio: { ...e, nodos: { ...e.nodos, [id]: nodo }, expandidas }, id };
}

export function renombrar(e: Espacio, id: string, nombre: string): Resultado {
  const nodo = e.nodos[id];
  if (!nodo) return { error: "Ese elemento ya no existe." };
  const normal = normalizarNombre(nombre, nodo.tipo);
  if ("error" in normal) return normal;
  if (normal.nombre === nodo.nombre) return { espacio: e, id };
  const choque = chocaCon(e, nodo.padre, normal.nombre, id);
  if (choque) return { error: `Ya hay ${choque.tipo === "carpeta" ? "una carpeta" : "un archivo"} «${choque.nombre}» aquí.` };
  return { espacio: { ...e, nodos: { ...e.nodos, [id]: { ...nodo, nombre: normal.nombre } } }, id };
}

export function mover(e: Espacio, id: string, destino: string | null): Resultado {
  const nodo = e.nodos[id];
  if (!nodo) return { error: "Ese elemento ya no existe." };
  if (destino !== null && e.nodos[destino]?.tipo !== "carpeta") return { error: "Solo se puede mover dentro de una carpeta." };
  if (nodo.padre === destino) return { espacio: e, id };
  if (destino !== null && descendientes(e, id).includes(destino)) {
    return { error: "Una carpeta no se puede mover dentro de sí misma." };
  }
  const niveles = Math.max(...descendientes(e, id).map((d) => profundidad(e, d) - profundidad(e, id)));
  if (profundidad(e, destino) + niveles + 1 > MAX_PROFUNDIDAD) {
    return { error: `Las carpetas se anidan hasta ${MAX_PROFUNDIDAD} niveles.` };
  }
  const choque = chocaCon(e, destino, nodo.nombre);
  if (choque) return { error: `Ya hay ${choque.tipo === "carpeta" ? "una carpeta" : "un archivo"} «${choque.nombre}» en el destino.` };
  const expandidas = destino && !e.expandidas.includes(destino) ? [...e.expandidas, destino] : e.expandidas;
  return { espacio: { ...e, nodos: { ...e.nodos, [id]: { ...nodo, padre: destino } }, expandidas }, id };
}

export function eliminar(e: Espacio, id: string): Espacio {
  if (!e.nodos[id]) return e;
  const borrar = new Set(descendientes(e, id));
  const nodos = Object.fromEntries(Object.entries(e.nodos).filter(([clave]) => !borrar.has(clave)));
  const abiertos = e.abiertos.filter((a) => !borrar.has(a));
  let activo = e.activo;
  if (activo && borrar.has(activo)) {
    // Como en un IDE: se activa la pestaña vecina de la que se cerró.
    const posicion = e.abiertos.indexOf(activo);
    activo = abiertos[Math.min(posicion, abiertos.length - 1)] ?? null;
  }
  return { ...e, nodos, abiertos, activo, expandidas: e.expandidas.filter((x) => !borrar.has(x)) };
}

export function abrir(e: Espacio, id: string): Espacio {
  const nodo = e.nodos[id];
  if (!nodo || nodo.tipo !== "archivo") return e;
  // Se despliegan las carpetas que lo contienen para que se vea en el árbol.
  const padres: string[] = [];
  for (let p = nodo.padre; p; p = e.nodos[p]?.padre ?? null) padres.push(p);
  const expandidas = [...new Set([...e.expandidas, ...padres])];
  const abiertos = e.abiertos.includes(id) ? e.abiertos : [...e.abiertos, id];
  return { ...e, abiertos, activo: id, expandidas };
}

export function cerrar(e: Espacio, id: string): Espacio {
  const posicion = e.abiertos.indexOf(id);
  if (posicion === -1) return e;
  const abiertos = e.abiertos.filter((a) => a !== id);
  const activo = e.activo === id ? (abiertos[Math.min(posicion, abiertos.length - 1)] ?? null) : e.activo;
  return { ...e, abiertos, activo };
}

export function escribir(e: Espacio, id: string, codigo: string): Espacio {
  const nodo = e.nodos[id];
  if (!nodo || nodo.tipo !== "archivo" || nodo.codigo === codigo) return e;
  return { ...e, nodos: { ...e.nodos, [id]: { ...nodo, codigo } } };
}

export function alternar(e: Espacio, id: string, abierta?: boolean): Espacio {
  const esta = e.expandidas.includes(id);
  const quiere = abierta ?? !esta;
  if (quiere === esta) return e;
  return { ...e, expandidas: quiere ? [...e.expandidas, id] : e.expandidas.filter((x) => x !== id) };
}

/**
 * Agrega archivos con su ruta relativa («tareas/semana1/suma.hua»), creando las carpetas que falten.
 * Si un nombre ya existe se guarda como «suma-2.hua»: importar nunca sobrescribe.
 */
export function importarRutas(e: Espacio, padre: string | null, archivos: { ruta: string; codigo: string }[]) {
  let espacio = e;
  const creados: string[] = [];
  const omitidos: string[] = [];
  for (const { ruta: completa, codigo } of archivos) {
    const partes = completa.split(/[\\/]+/).filter(Boolean);
    const nombre = partes.pop();
    if (!nombre) continue;
    let carpeta = padre;
    let fallo: string | null = null;
    for (const parte of partes) {
      const existente = hijos(espacio, carpeta).find((n) => n.tipo === "carpeta" && ORDEN.compare(n.nombre, parte) === 0);
      if (existente) {
        carpeta = existente.id;
        continue;
      }
      const hecho = crear(espacio, carpeta, "carpeta", nombreLibre(espacio, carpeta, parte));
      if ("error" in hecho) {
        fallo = hecho.error;
        break;
      }
      espacio = hecho.espacio;
      carpeta = hecho.id;
    }
    if (fallo) {
      omitidos.push(`${completa}: ${fallo}`);
      continue;
    }
    const hecho = crear(espacio, carpeta, "archivo", nombreLibre(espacio, carpeta, nombre), codigo);
    if ("error" in hecho) {
      omitidos.push(`${completa}: ${hecho.error}`);
      continue;
    }
    espacio = hecho.espacio;
    creados.push(hecho.id);
  }
  return { espacio, creados, omitidos };
}

/** Archivos y carpetas vacías con su ruta, para empaquetar el proyecto. */
export function entradas(e: Espacio) {
  const lista: { ruta: string; codigo: string | null }[] = [];
  for (const nodo of Object.values(e.nodos)) {
    if (nodo.tipo === "archivo") lista.push({ ruta: ruta(e, nodo.id), codigo: nodo.codigo });
    else if (!Object.values(e.nodos).some((n) => n.padre === nodo.id)) lista.push({ ruta: ruta(e, nodo.id) + "/", codigo: null });
  }
  return lista.sort((a, b) => ORDEN.compare(a.ruta, b.ruta));
}

/* ---------- Persistencia ---------- */

/** Lee un espacio guardado; si está dañado devuelve null para que la página empiece uno nuevo. */
export function cargar(texto: string | null): Espacio | null {
  if (!texto) return null;
  try {
    const datos = JSON.parse(texto);
    if (datos?.version !== 1 || typeof datos.nodos !== "object" || datos.nodos === null) return null;
    const nodos: Record<string, Nodo> = {};
    for (const [id, n] of Object.entries(datos.nodos as Record<string, Partial<Nodo>>)) {
      if (n?.id !== id || (n.tipo !== "archivo" && n.tipo !== "carpeta") || typeof n.nombre !== "string") return null;
      nodos[id] = { id, tipo: n.tipo, nombre: n.nombre, padre: typeof n.padre === "string" ? n.padre : null, codigo: typeof n.codigo === "string" ? n.codigo : "" };
    }
    for (const n of Object.values(nodos)) if (n.padre && nodos[n.padre]?.tipo !== "carpeta") return null;
    // Un ciclo de padres (a dentro de b dentro de a) colgaría el árbol: se descarta el espacio.
    for (const n of Object.values(nodos)) {
      let pasos = 0;
      for (let p = n.padre; p; p = nodos[p].padre) if (++pasos > Object.keys(nodos).length) return null;
    }
    const existentes = (lista: unknown) => (Array.isArray(lista) ? lista.filter((x): x is string => typeof x === "string" && x in nodos) : []);
    const abiertos = existentes(datos.abiertos).filter((x) => nodos[x].tipo === "archivo");
    const activo = typeof datos.activo === "string" && abiertos.includes(datos.activo) ? datos.activo : (abiertos[0] ?? null);
    return { version: 1, nodos, abiertos, activo, expandidas: existentes(datos.expandidas) };
  } catch {
    return null;
  }
}
