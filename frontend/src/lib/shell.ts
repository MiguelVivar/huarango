/*
 * Intérprete de la terminal del IDE: comandos tipo Unix sobre el espacio de archivos del navegador.
 * Es puro: recibe el espacio y la carpeta actual, y devuelve líneas para imprimir y efectos que aplica el IDE.
 * No importa nada de la aplicación para poder probarse con `node --test`.
 */

import * as E from "./espacio.ts";

export type Tono = "normal" | "tenue" | "exito" | "error" | "aviso" | "carpeta" | "archivo" | "clave" | "numero" | "cadena";
export type Segmento = { texto: string; tono?: Tono };
export type Linea = Segmento[];

export type Efecto =
  | { tipo: "espacio"; espacio: E.Espacio }
  | { tipo: "cd"; carpeta: string | null }
  | { tipo: "ejecutar"; id: string }
  | { tipo: "abrir"; id: string }
  | { tipo: "ejemplo"; id: string }
  | { tipo: "limpiar" }
  | { tipo: "fastfetch" }
  | { tipo: "historial" }
  | { tipo: "salir" };

export type Resultado = { lineas: Linea[]; efecto?: Efecto };

export type Contexto = {
  /** Archivo abierto en el editor, para `huarango` sin argumentos. */
  activo: string | null;
  ejemplos: { id: string; titulo: string }[];
  ahora?: Date;
};

const t = (texto: string, tono?: Tono): Segmento => ({ texto, tono });
const linea = (...segmentos: (Segmento | string)[]): Linea => segmentos.map((s) => (typeof s === "string" ? t(s) : s));
const error = (comando: string, mensaje: string): Resultado => ({ lineas: [linea(t(`${comando}: `, "error"), mensaje)] });

export const PLANTILLA = "INICIO\n\nFIN\n";

type Ficha = { nombre: string; alias?: string[]; uso: string; descripcion: string };

export const COMANDOS: Ficha[] = [
  { nombre: "huarango", alias: ["ejecutar", "run"], uso: "huarango [archivo.hua]", descripcion: "Compila y ejecuta un programa. Sin archivo, el que está abierto." },
  { nombre: "ls", alias: ["dir"], uso: "ls [-l] [carpeta]", descripcion: "Lista archivos y carpetas." },
  { nombre: "cd", uso: "cd [carpeta]", descripcion: "Entra a una carpeta. «cd ..» sube y «cd» vuelve a ~." },
  { nombre: "pwd", uso: "pwd", descripcion: "Muestra la carpeta actual." },
  { nombre: "tree", alias: ["arbol"], uso: "tree [carpeta]", descripcion: "Dibuja el árbol de carpetas." },
  { nombre: "cat", alias: ["ver"], uso: "cat [-n] archivo.hua", descripcion: "Muestra el código de un archivo (-n numera las líneas)." },
  { nombre: "abrir", alias: ["code"], uso: "abrir archivo.hua", descripcion: "Abre el archivo en el editor." },
  { nombre: "touch", alias: ["nuevo"], uso: "touch archivo.hua", descripcion: "Crea un programa vacío (INICIO … FIN)." },
  { nombre: "mkdir", uso: "mkdir carpeta", descripcion: "Crea una carpeta." },
  { nombre: "mv", uso: "mv origen destino", descripcion: "Mueve o renombra un archivo o carpeta." },
  { nombre: "cp", uso: "cp archivo.hua destino", descripcion: "Copia un archivo." },
  { nombre: "rm", uso: "rm [-r] ruta", descripcion: "Borra un archivo; con -r, una carpeta y todo lo de adentro." },
  { nombre: "ejemplos", uso: "ejemplos [nombre]", descripcion: "Lista los ejemplos o abre uno como archivo nuevo." },
  { nombre: "echo", uso: "echo texto", descripcion: "Repite el texto." },
  { nombre: "historial", alias: ["history"], uso: "historial", descripcion: "Los últimos comandos (↑ y ↓ los recorren)." },
  { nombre: "limpiar", alias: ["clear", "cls"], uso: "limpiar", descripcion: "Limpia la terminal (también Ctrl+L)." },
  { nombre: "fastfetch", alias: ["neofetch"], uso: "fastfetch", descripcion: "Muestra el compilador, el proyecto y el navegador." },
  { nombre: "fecha", alias: ["date"], uso: "fecha", descripcion: "Fecha y hora." },
  { nombre: "quiensoy", alias: ["whoami"], uso: "quiensoy", descripcion: "Quién eres en esta terminal." },
  { nombre: "ayuda", alias: ["help", "man"], uso: "ayuda [comando]", descripcion: "Esta lista, o el uso de un comando." },
  { nombre: "salir", alias: ["exit"], uso: "salir", descripcion: "Oculta el panel de la terminal." },
];

const POR_NOMBRE = new Map<string, Ficha>();
for (const c of COMANDOS) for (const n of [c.nombre, ...(c.alias ?? [])]) POR_NOMBRE.set(n, c);

/* ---------- Análisis de la línea ---------- */

/** Parte la línea en palabras respetando comillas simples y dobles. */
export function dividir(texto: string): { palabras: string[] } | { error: string } {
  const palabras: string[] = [];
  let actual = "";
  let comilla: string | null = null;
  let hay = false;
  for (const c of texto) {
    if (comilla) {
      if (c === comilla) comilla = null;
      else actual += c;
    } else if (c === '"' || c === "'") {
      comilla = c;
      hay = true;
    } else if (/\s/.test(c)) {
      if (hay) palabras.push(actual);
      actual = "";
      hay = false;
    } else {
      actual += c;
      hay = true;
    }
  }
  if (comilla) return { error: "falta cerrar las comillas" };
  if (hay) palabras.push(actual);
  return { palabras };
}

/** Distancia de edición, para sugerir «ls» a quien escribe «sl». */
function distancia(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

function parecido(nombre: string) {
  let mejor: string | null = null;
  let menor = 3;
  for (const n of POR_NOMBRE.keys()) {
    const dist = distancia(nombre.toLowerCase(), n);
    if (dist < menor) {
      menor = dist;
      mejor = n;
    }
  }
  return mejor;
}

/* ---------- Rutas ---------- */

const ORDEN = new Intl.Collator("es", { numeric: true, sensitivity: "base" });

/** «~/parcial» o «~» para mostrar en el prompt. */
export function rutaPrompt(e: E.Espacio, carpeta: string | null) {
  return carpeta && e.nodos[carpeta] ? `~/${E.ruta(e, carpeta)}` : "~";
}

/** Ruta de un nodo como la escribiría alguien parado en `carpeta`: relativa si está debajo, si no desde ~. */
export function rutaDesde(e: E.Espacio, carpeta: string | null, id: string) {
  const completa = E.ruta(e, id);
  if (!carpeta || !e.nodos[carpeta]) return completa;
  const base = E.ruta(e, carpeta) + "/";
  return completa.startsWith(base) ? completa.slice(base.length) : `~/${completa}`;
}

/**
 * Resuelve una ruta escrita por el usuario (relativa, con «..», «.», «~» o «/») a un nodo.
 * `raiz` = la raíz del proyecto; null si no existe.
 */
export function resolver(e: E.Espacio, carpeta: string | null, ruta: string): { id: string | null } | null {
  let actual: string | null = carpeta && e.nodos[carpeta] ? carpeta : null;
  let resto = ruta;
  if (resto === "~" || resto.startsWith("~/") || resto.startsWith("/")) {
    actual = null;
    resto = resto.replace(/^~?\/?/, "");
  }
  for (const parte of resto.split(/[\\/]+/).filter(Boolean)) {
    if (parte === ".") continue;
    if (parte === "..") {
      actual = actual ? e.nodos[actual].padre : null;
      continue;
    }
    if (actual && e.nodos[actual].tipo !== "carpeta") return null;
    const hijo = E.hijos(e, actual).find((n) => ORDEN.compare(n.nombre, parte) === 0);
    // Como al escribir «huarango suma»: si no hay «suma», se prueba con «suma.hua».
    const conExtension = hijo ?? E.hijos(e, actual).find((n) => n.tipo === "archivo" && ORDEN.compare(n.nombre, parte + E.EXTENSION) === 0);
    if (!conExtension) return null;
    actual = conExtension.id;
  }
  return { id: actual };
}

/** Separa «carpeta/sub/nombre» en la carpeta (que debe existir) y el nombre final. */
function padreYNombre(e: E.Espacio, carpeta: string | null, ruta: string) {
  const limpia = ruta.replace(/[\\/]+$/, "");
  const corte = Math.max(limpia.lastIndexOf("/"), limpia.lastIndexOf("\\"));
  const nombre = corte === -1 ? limpia : limpia.slice(corte + 1);
  const dir = corte === -1 ? "." : limpia.slice(0, corte) || "/";
  const padre = resolver(e, carpeta, dir);
  if (!padre || (padre.id && e.nodos[padre.id].tipo !== "carpeta")) return null;
  return { padre: padre.id, nombre };
}

/* ---------- Comandos ---------- */

function listar(e: E.Espacio, carpeta: string | null, args: string[]): Resultado {
  const largo = args.includes("-l") || args.includes("-la") || args.includes("-al");
  const rutas = args.filter((a) => !a.startsWith("-"));
  const destino = rutas[0] ? resolver(e, carpeta, rutas[0]) : { id: carpeta };
  if (!destino) return error("ls", `no existe «${rutas[0]}»`);
  if (destino.id && e.nodos[destino.id].tipo === "archivo") {
    return { lineas: [linea(t(e.nodos[destino.id].nombre, "archivo"))] };
  }
  const lista = E.hijos(e, destino.id);
  if (lista.length === 0) return { lineas: [linea(t("(carpeta vacía)", "tenue"))] };
  if (largo) {
    return {
      lineas: lista.map((n) =>
        n.tipo === "carpeta"
          ? linea(t("d  ", "tenue"), t(`${String(E.contarArchivos(e, n.id)).padStart(4)} arch.  `, "tenue"), t(n.nombre + "/", "carpeta"))
          : linea(t("-  ", "tenue"), t(`${String(n.codigo.split("\n").length).padStart(4)} lín.   `, "tenue"), t(n.nombre, "archivo")),
      ),
    };
  }
  const segmentos: Segmento[] = [];
  lista.forEach((n, i) => {
    if (i > 0) segmentos.push(t("  "));
    segmentos.push(t(n.tipo === "carpeta" ? n.nombre + "/" : n.nombre, n.tipo === "carpeta" ? "carpeta" : "archivo"));
  });
  return { lineas: [segmentos] };
}

function arbol(e: E.Espacio, carpeta: string | null, args: string[]): Resultado {
  const destino = args[0] ? resolver(e, carpeta, args[0]) : { id: carpeta };
  if (!destino || (destino.id && e.nodos[destino.id].tipo !== "carpeta")) return error("tree", `«${args[0]}» no es una carpeta`);
  const lineas: Linea[] = [linea(t(destino.id ? E.ruta(e, destino.id) : "~", "carpeta"))];
  let carpetas = 0;
  let archivos = 0;
  const recorrer = (padre: string | null, prefijo: string) => {
    const lista = E.hijos(e, padre);
    lista.forEach((n, i) => {
      const ultimo = i === lista.length - 1;
      lineas.push(linea(t(prefijo + (ultimo ? "└── " : "├── "), "tenue"), t(n.nombre, n.tipo === "carpeta" ? "carpeta" : "archivo")));
      if (n.tipo === "carpeta") {
        carpetas += 1;
        recorrer(n.id, prefijo + (ultimo ? "    " : "│   "));
      } else archivos += 1;
    });
  };
  recorrer(destino.id, "");
  lineas.push([], linea(t(`${carpetas} ${carpetas === 1 ? "carpeta" : "carpetas"}, ${archivos} ${archivos === 1 ? "archivo" : "archivos"}`, "tenue")));
  return { lineas };
}

/** Colorea una línea de Huarango con las tintas del editor (lo justo para leer código en la terminal). */
export function resaltar(codigo: string): Linea {
  const segmentos: Segmento[] = [];
  const patron = /(\/\/.*$|#.*$)|("(?:[^"\\]|\\.)*"?)|(\b\d+(?:\.\d+)?\b)|(\b(?:INICIO|FIN|MIENTRAS|SINO|SI)\b)|(\b(?:imprimir|registrar|raiz)\b)|([^"#/\d]+|.)/g;
  for (const m of codigo.matchAll(patron)) {
    const [texto, comentario, cadena, numero, clave, funcion] = m;
    const tono: Tono | undefined = comentario ? "tenue" : cadena ? "cadena" : numero ? "numero" : clave ? "clave" : funcion ? "exito" : undefined;
    const anterior = segmentos[segmentos.length - 1];
    if (anterior && anterior.tono === tono) anterior.texto += texto;
    else segmentos.push(t(texto, tono));
  }
  return segmentos;
}

function mostrar(e: E.Espacio, carpeta: string | null, args: string[]): Resultado {
  const numerar = args.includes("-n");
  const ruta = args.find((a) => !a.startsWith("-"));
  if (!ruta) return error("cat", "falta el archivo. Uso: cat [-n] archivo.hua");
  const nodo = resolver(e, carpeta, ruta);
  if (!nodo?.id) return error("cat", `no existe «${ruta}»`);
  if (e.nodos[nodo.id].tipo === "carpeta") return error("cat", `«${ruta}» es una carpeta`);
  const texto = e.nodos[nodo.id].codigo.replace(/\n$/, "");
  const filas = texto === "" ? [] : texto.split("\n");
  const ancho = String(filas.length).length;
  return { lineas: filas.map((f, i) => (numerar ? [t(String(i + 1).padStart(ancho) + "  ", "tenue"), ...resaltar(f)] : resaltar(f))) };
}

function crearArchivo(e: E.Espacio, carpeta: string | null, args: string[]): Resultado {
  if (args.length === 0) return error("touch", "falta el nombre. Uso: touch archivo.hua");
  let espacio = e;
  for (const ruta of args) {
    const existente = resolver(espacio, carpeta, ruta);
    // Como en Unix, touch sobre un archivo que ya existe no lo cambia.
    if (existente?.id && espacio.nodos[existente.id].tipo === "archivo") continue;
    if (existente) return error("touch", `«${ruta}» es una carpeta`);
    const destino = padreYNombre(espacio, carpeta, ruta);
    if (!destino) return error("touch", `no existe la carpeta de «${ruta}»`);
    const r = E.crear(espacio, destino.padre, "archivo", destino.nombre, PLANTILLA);
    if ("error" in r) return error("touch", r.error);
    espacio = r.espacio;
  }
  return { lineas: [], efecto: { tipo: "espacio", espacio } };
}

function crearCarpeta(e: E.Espacio, carpeta: string | null, args: string[]): Resultado {
  const conPadres = args.includes("-p");
  const rutas = args.filter((a) => !a.startsWith("-"));
  if (rutas.length === 0) return error("mkdir", "falta el nombre. Uso: mkdir carpeta");
  let espacio = e;
  for (const ruta of rutas) {
    let actual = /^[~/]/.test(ruta) ? null : carpeta && espacio.nodos[carpeta] ? carpeta : null;
    const partes = ruta.replace(/^~/, "").split(/[\\/]+/).filter(Boolean);
    for (let i = 0; i < partes.length; i++) {
      const parte = partes[i];
      if (parte === "." || parte === "..") {
        if (parte === "..") actual = actual ? espacio.nodos[actual].padre : null;
        continue;
      }
      const ultimo = i === partes.length - 1;
      const existente = E.hijos(espacio, actual).find((n) => ORDEN.compare(n.nombre, parte) === 0);
      if (existente) {
        if (existente.tipo !== "carpeta") return error("mkdir", `«${parte}» es un archivo`);
        if (ultimo && !conPadres) return error("mkdir", `ya existe «${ruta}»`);
        actual = existente.id;
        continue;
      }
      if (!ultimo && !conPadres) return error("mkdir", `no existe «${partes.slice(0, i + 1).join("/")}» (usa mkdir -p)`);
      const r = E.crear(espacio, actual, "carpeta", parte);
      if ("error" in r) return error("mkdir", r.error);
      espacio = r.espacio;
      actual = r.id;
    }
  }
  return { lineas: [], efecto: { tipo: "espacio", espacio } };
}

function moverOCopiar(e: E.Espacio, carpeta: string | null, args: string[], copiar: boolean): Resultado {
  const comando = copiar ? "cp" : "mv";
  const rutas = args.filter((a) => !a.startsWith("-"));
  if (rutas.length !== 2) return error(comando, `uso: ${comando} origen destino`);
  const [desde, hacia] = rutas;
  const origen = resolver(e, carpeta, desde);
  if (!origen?.id) return error(comando, `no existe «${desde}»`);
  const nodo = e.nodos[origen.id];
  if (copiar && nodo.tipo === "carpeta") return error("cp", "solo se copian archivos");
  // «mv a.hua tareas» mete el archivo en la carpeta tareas; «mv a.hua b.hua» lo renombra.
  const destinoExistente = resolver(e, carpeta, hacia);
  let padre: string | null;
  let nombre: string;
  if (destinoExistente && (destinoExistente.id === null || e.nodos[destinoExistente.id].tipo === "carpeta")) {
    padre = destinoExistente.id;
    nombre = nodo.nombre;
  } else {
    const partes = padreYNombre(e, carpeta, hacia);
    if (!partes) return error(comando, `no existe la carpeta de «${hacia}»`);
    ({ padre, nombre } = partes);
  }
  if (copiar) {
    const r = E.crear(e, padre, "archivo", nombre, nodo.codigo);
    return "error" in r ? error("cp", r.error) : { lineas: [], efecto: { tipo: "espacio", espacio: r.espacio } };
  }
  let espacio = e;
  if (padre !== nodo.padre) {
    const r = E.mover(espacio, nodo.id, padre);
    if ("error" in r) return error("mv", r.error);
    espacio = r.espacio;
  }
  if (nombre !== nodo.nombre) {
    const r = E.renombrar(espacio, nodo.id, nombre);
    if ("error" in r) return error("mv", r.error);
    espacio = r.espacio;
  }
  return { lineas: [], efecto: { tipo: "espacio", espacio } };
}

function borrar(e: E.Espacio, carpeta: string | null, args: string[]): Resultado {
  const recursivo = args.some((a) => /^-[a-z]*r/i.test(a));
  const rutas = args.filter((a) => !a.startsWith("-"));
  if (rutas.length === 0) return error("rm", "falta la ruta. Uso: rm [-r] ruta");
  let espacio = e;
  for (const ruta of rutas) {
    const nodo = resolver(espacio, carpeta, ruta);
    if (!nodo) return error("rm", `no existe «${ruta}»`);
    if (nodo.id === null) return error("rm", "no se puede borrar la raíz del proyecto");
    if (espacio.nodos[nodo.id].tipo === "carpeta" && !recursivo) return error("rm", `«${ruta}» es una carpeta (usa rm -r)`);
    espacio = E.eliminar(espacio, nodo.id);
  }
  return { lineas: [], efecto: { tipo: "espacio", espacio } };
}

function ayuda(args: string[]): Resultado {
  if (args[0]) {
    const ficha = POR_NOMBRE.get(args[0]);
    if (!ficha) return error("ayuda", `no conozco «${args[0]}»`);
    return {
      lineas: [
        linea(t(ficha.uso, "clave")),
        linea("  " + ficha.descripcion),
        ...(ficha.alias ? [linea(t(`  También: ${ficha.alias.join(", ")}`, "tenue"))] : []),
      ],
    };
  }
  const ancho = Math.max(...COMANDOS.map((c) => c.uso.length));
  return {
    lineas: [
      linea(t("Comandos de la terminal de Huarango", "clave")),
      [],
      ...COMANDOS.map((c) => linea(t("  " + c.uso.padEnd(ancho + 2), "exito"), c.descripcion)),
      [],
      linea(t("Atajos: ↑ ↓ historial · Tab completa · Ctrl+C cancela · Ctrl+L limpia", "tenue")),
    ],
  };
}

/** Mira si alguien pegó código de Huarango en la terminal en vez de un comando. */
function pareceCodigo(texto: string) {
  return /^(INICIO|FIN|SI|SINO|MIENTRAS|imprimir|registrar|raiz)\b/.test(texto) || /^[A-Za-z_]\w*\s*=[^=]/.test(texto);
}

export function interpretar(e: E.Espacio, carpeta: string | null, entrada: string, ctx: Contexto): Resultado {
  const texto = entrada.trim();
  if (texto === "") return { lineas: [] };
  if (pareceCodigo(texto)) {
    return {
      lineas: [
        linea(t("hsh: ", "error"), "eso parece código de Huarango, no un comando."),
        linea(t("     Escríbelo en un archivo .hua y ejecútalo con: huarango archivo.hua", "tenue")),
      ],
    };
  }
  if (/(^|\s)(\||>|<|&&|;)(\s|$)/.test(texto)) return error("hsh", "esta terminal no admite tuberías ni redirecciones");
  const partes = dividir(texto);
  if ("error" in partes) return error("hsh", partes.error);
  const [nombre, ...args] = partes.palabras;
  const ficha = POR_NOMBRE.get(nombre);
  if (!ficha) {
    const sugerencia = parecido(nombre);
    return {
      lineas: [
        linea(t(`${nombre}: `, "error"), "comando no encontrado."),
        linea(t(sugerencia ? `¿Quisiste decir «${sugerencia}»? Escribe «ayuda» para ver todos.` : "Escribe «ayuda» para ver los comandos.", "tenue")),
      ],
    };
  }
  switch (ficha.nombre) {
    case "huarango": {
      if (args[0] === "--version" || args[0] === "-v") return { lineas: [linea("huarango 1.0 · PLY 3.11 · LALR(1)")] };
      const id = args[0] ? resolver(e, carpeta, args[0])?.id : ctx.activo;
      if (!args[0] && !id) return error("huarango", "no hay un archivo abierto. Uso: huarango archivo.hua");
      if (!id) return error("huarango", `no existe «${args[0]}»`);
      if (e.nodos[id].tipo === "carpeta") return error("huarango", `«${args[0]}» es una carpeta`);
      return { lineas: [], efecto: { tipo: "ejecutar", id } };
    }
    case "ls":
      return listar(e, carpeta, args);
    case "cd": {
      if (!args[0] || args[0] === "~") return { lineas: [], efecto: { tipo: "cd", carpeta: null } };
      const destino = resolver(e, carpeta, args[0]);
      if (!destino) return error("cd", `no existe «${args[0]}»`);
      if (destino.id && e.nodos[destino.id].tipo !== "carpeta") return error("cd", `«${args[0]}» no es una carpeta`);
      return { lineas: [], efecto: { tipo: "cd", carpeta: destino.id } };
    }
    case "pwd":
      return { lineas: [linea(rutaPrompt(e, carpeta))] };
    case "tree":
      return arbol(e, carpeta, args);
    case "cat":
      return mostrar(e, carpeta, args);
    case "abrir": {
      if (!args[0]) return error("abrir", "falta el archivo. Uso: abrir archivo.hua");
      const nodo = resolver(e, carpeta, args[0]);
      if (!nodo?.id) return error("abrir", `no existe «${args[0]}»`);
      if (e.nodos[nodo.id].tipo === "carpeta") return error("abrir", `«${args[0]}» es una carpeta`);
      return { lineas: [], efecto: { tipo: "abrir", id: nodo.id } };
    }
    case "touch":
      return crearArchivo(e, carpeta, args);
    case "mkdir":
      return crearCarpeta(e, carpeta, args);
    case "mv":
      return moverOCopiar(e, carpeta, args, false);
    case "cp":
      return moverOCopiar(e, carpeta, args, true);
    case "rm":
      return borrar(e, carpeta, args);
    case "ejemplos": {
      if (args.length === 0) {
        const ancho = Math.max(...ctx.ejemplos.map((x) => x.id.length));
        return {
          lineas: [
            ...ctx.ejemplos.map((x) => linea(t("  " + x.id.padEnd(ancho + 2), "exito"), x.titulo)),
            [],
            linea(t("Abre uno con: ejemplos <nombre>", "tenue")),
          ],
        };
      }
      const buscado = args.join(" ").toLowerCase();
      const ejemplo = ctx.ejemplos.find((x) => x.id === buscado || x.titulo.toLowerCase() === buscado);
      if (!ejemplo) return error("ejemplos", `no hay un ejemplo «${args.join(" ")}». Escribe «ejemplos» para verlos.`);
      return { lineas: [], efecto: { tipo: "ejemplo", id: ejemplo.id } };
    }
    case "echo":
      return { lineas: [linea(args.join(" "))] };
    case "historial":
      return { lineas: [], efecto: { tipo: "historial" } };
    case "limpiar":
      return { lineas: [], efecto: { tipo: "limpiar" } };
    case "fastfetch":
      return { lineas: [], efecto: { tipo: "fastfetch" } };
    case "fecha": {
      const ahora = ctx.ahora ?? new Date();
      return { lineas: [linea(ahora.toLocaleString("es-PE", { dateStyle: "full", timeStyle: "medium" }))] };
    }
    case "quiensoy":
      return { lineas: [linea("estudiante"), linea(t("Sin cuenta: tus archivos viven solo en este navegador.", "tenue"))] };
    case "ayuda":
      return ayuda(args);
    case "salir":
      return { lineas: [], efecto: { tipo: "salir" } };
  }
  return { lineas: [] };
}

/* ---------- Autocompletado ---------- */

function prefijoComun(lista: string[]) {
  if (lista.length === 0) return "";
  let p = lista[0];
  for (const s of lista) while (!s.toLowerCase().startsWith(p.toLowerCase())) p = p.slice(0, -1);
  return p;
}

/**
 * Completa la última palabra como Tab en bash: el nombre de un comando si es la primera, si no una ruta.
 * Devuelve el texto nuevo y, si hay varias opciones, la lista para mostrarla.
 */
export function completar(e: E.Espacio, carpeta: string | null, texto: string): { texto: string; opciones: string[] } {
  const inicio = texto.search(/\S+$/);
  const palabra = inicio === -1 ? "" : texto.slice(inicio);
  const antes = inicio === -1 ? texto : texto.slice(0, inicio);
  const primera = antes.trim() === "";
  let opciones: string[];
  if (primera) {
    opciones = [...POR_NOMBRE.keys()].filter((n) => n.startsWith(palabra.toLowerCase())).sort();
  } else {
    const corte = Math.max(palabra.lastIndexOf("/"), palabra.lastIndexOf("\\"));
    const dir = corte === -1 ? "" : palabra.slice(0, corte + 1);
    const resto = corte === -1 ? palabra : palabra.slice(corte + 1);
    const base = dir ? resolver(e, carpeta, dir) : { id: carpeta };
    if (!base || (base.id && e.nodos[base.id].tipo !== "carpeta")) return { texto, opciones: [] };
    opciones = E.hijos(e, base.id)
      .filter((n) => n.nombre.toLowerCase().startsWith(resto.toLowerCase()))
      .map((n) => dir + n.nombre + (n.tipo === "carpeta" ? "/" : ""));
  }
  if (opciones.length === 0) return { texto, opciones: [] };
  if (opciones.length === 1) {
    const unica = opciones[0];
    return { texto: antes + unica + (unica.endsWith("/") ? "" : " "), opciones: [] };
  }
  const comun = prefijoComun(opciones);
  return { texto: antes + (comun.length > palabra.length ? comun : palabra), opciones };
}

/* ---------- Historial ---------- */

export const MAX_HISTORIAL = 100;

/** Agrega un comando al historial sin repetir el último (como HISTCONTROL=ignoredups). */
export function anotar(historial: string[], comando: string) {
  const limpio = comando.trim();
  if (!limpio || historial[historial.length - 1] === limpio) return historial;
  return [...historial, limpio].slice(-MAX_HISTORIAL);
}

/* ---------- fastfetch ---------- */

/** Nombre corto del navegador y del sistema a partir del user agent. */
export function describirNavegador(ua: string) {
  const version = (re: RegExp) => ua.match(re)?.[1] ?? "";
  const navegador = /Edg\//.test(ua)
    ? `Edge ${version(/Edg\/(\d+)/)}`
    : /OPR\//.test(ua)
      ? `Opera ${version(/OPR\/(\d+)/)}`
      : /Firefox\//.test(ua)
        ? `Firefox ${version(/Firefox\/(\d+)/)}`
        : /Chrome\//.test(ua)
          ? `Chrome ${version(/Chrome\/(\d+)/)}`
          : /Safari\//.test(ua)
            ? `Safari ${version(/Version\/(\d+)/)}`
            : "Navegador desconocido";
  const sistema = /Android/.test(ua)
    ? "Android"
    : /iPhone|iPad/.test(ua)
      ? "iOS"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac OS X/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "Sistema desconocido";
  return { navegador: navegador.trim(), sistema };
}

export type DatosFetch = {
  proyecto: { archivos: number; carpetas: number; lineas: number };
  gramatica: { metodo: string; producciones: number; estados: number; terminales: number; noTerminales: number; conflictos: number; resueltos: number };
  backend: { estado: "ok" | "caido"; ms: number | null };
  navegador: string;
  sistema: string;
  pantalla: string;
  sesion: string;
  almacenamiento: string;
  ultima: string | null;
};

/**
 * El logotipo de Huarango (la «H» del ícono y su estrella verde) como celdas: «#» se pinta con el degradado del
 * cartel por filas, «*» de verde. Se dibuja con celdas y no con caracteres de bloque porque Atkinson Mono no los
 * tiene y la fuente de reemplazo los desalinearía.
 */
export const LOGO_CELDAS = [
  "###     ###  * ",
  "###     ### ***",
  "###     ###  * ",
  "###     ###    ",
  "###########    ",
  "###########    ",
  "###     ###    ",
  "###     ###    ",
  "###     ###    ",
  "###     ###    ",
];

/** Las filas de información de fastfetch: «Clave: valor», como en el original. */
export function filasFastfetch(d: DatosFetch): [string, string][] {
  return [
    ["Compilador", "huarango 1.0 (PLY 3.11)"],
    ["Análisis", `${d.gramatica.metodo} · ${d.gramatica.estados} estados`],
    ["Gramática", `${d.gramatica.producciones} producciones · ${d.gramatica.terminales} terminales · ${d.gramatica.noTerminales} no terminales`],
    ["Conflictos", `${d.gramatica.conflictos} sin resolver · ${d.gramatica.resueltos} resueltos por precedencia`],
    ["Backend", d.backend.estado === "ok" ? `FastAPI · en línea (${d.backend.ms} ms)` : "FastAPI · sin conexión"],
    ["Límites", "100 000 pasos · 2 s · 20 000 caracteres"],
    ["Proyecto", `${d.proyecto.archivos} ${d.proyecto.archivos === 1 ? "archivo" : "archivos"} · ${d.proyecto.carpetas} ${d.proyecto.carpetas === 1 ? "carpeta" : "carpetas"} · ${d.proyecto.lineas} líneas`],
    ...(d.ultima ? ([["Última ejecución", d.ultima]] as [string, string][]) : []),
    ["Navegador", d.navegador],
    ["Sistema", d.sistema],
    ["Pantalla", d.pantalla],
    ["Sesión", d.sesion],
    ["Almacenamiento", d.almacenamiento],
    ["Terminal", "hsh · el shell de Huarango"],
  ];
}

export function estadisticas(e: E.Espacio) {
  const nodos = Object.values(e.nodos);
  const archivos = nodos.filter((n) => n.tipo === "archivo");
  return {
    archivos: archivos.length,
    carpetas: nodos.length - archivos.length,
    lineas: archivos.reduce((n, a) => n + (a.codigo === "" ? 0 : a.codigo.replace(/\n$/, "").split("\n").length), 0),
  };
}

export function duracion(ms: number) {
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}
