import { crearZip } from "@/lib/zip";

export const EXTENSION = ".hua";
/** Mismo tope que el backend (MAX_CARACTERES): un archivo más grande no se podría ejecutar. */
export const MAX_CARACTERES = 20_000;
const MAX_BYTES = MAX_CARACTERES * 4;

/** Nombre de archivo seguro a partir del título del programa: «Tabla del 7» → «tabla-del-7.hua». */
export function nombreDeArchivo(titulo: string | null) {
  const base = (titulo ?? "programa")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
  return (base || "programa") + EXTENSION;
}

function descargarBlob(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}

/** Final de línea al cerrar el archivo, como esperan los editores de texto. */
function conFinal(codigo: string) {
  return codigo === "" || codigo.endsWith("\n") ? codigo : codigo + "\n";
}

export function exportar(codigo: string, nombre: string) {
  descargarBlob(new Blob([conFinal(codigo)], { type: "text/plain;charset=utf-8" }), nombre);
}

export function exportarZip(entradas: { ruta: string; codigo: string | null }[], nombre: string) {
  const bytes = crearZip(entradas.map((e) => ({ ruta: e.ruta, codigo: e.codigo === null ? null : conFinal(e.codigo) })));
  descargarBlob(new Blob([bytes.buffer as ArrayBuffer], { type: "application/zip" }), nombre);
}

export function esHuarango(nombre: string) {
  return nombre.toLowerCase().endsWith(EXTENSION);
}

export type Leido = { codigo: string } | { error: string };

/** Lee un programa .hua: valida extensión, tamaño y UTF-8, y normaliza BOM y finales de línea. */
export async function leerPrograma(archivo: File): Promise<Leido> {
  // El filtro del diálogo se puede saltar («Todos los archivos») y al arrastrar no existe: se valida aquí.
  if (!esHuarango(archivo.name)) {
    return { error: `«${archivo.name}» no es un programa de Huarango: solo se pueden importar archivos ${EXTENSION}.` };
  }
  if (archivo.size > MAX_BYTES) {
    return { error: `«${archivo.name}» es demasiado grande: un programa admite hasta ${MAX_CARACTERES.toLocaleString("es")} caracteres.` };
  }
  const bytes = new Uint8Array(await archivo.arrayBuffer());
  let texto: string;
  try {
    texto = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return { error: `«${archivo.name}» no se puede leer como texto (UTF-8): guárdalo de nuevo como texto plano.` };
  }
  // Se quitan la marca BOM y los finales de línea de Windows para que las columnas de los errores coincidan.
  texto = texto.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (texto.includes("\u0000")) {
    return { error: `«${archivo.name}» parece un archivo binario, no un programa.` };
  }
  if (texto.length > MAX_CARACTERES) {
    return { error: `«${archivo.name}» tiene ${texto.length.toLocaleString("es")} caracteres; el máximo es ${MAX_CARACTERES.toLocaleString("es")}.` };
  }
  return { codigo: texto };
}

export type Entrante = { ruta: string; archivo: File };

/** Archivos elegidos en un selector; con «Importar carpeta» traen su ruta relativa (webkitRelativePath). */
export function desdeSelector(lista: FileList | null): Entrante[] {
  return Array.from(lista ?? [], (archivo) => ({ ruta: archivo.webkitRelativePath || archivo.name, archivo }));
}

/** Archivos y carpetas soltados desde el sistema, recorriendo las carpetas para conservar su estructura. */
export async function desdeArrastre(datos: DataTransfer): Promise<Entrante[]> {
  const raices = Array.from(datos.items)
    .filter((item) => item.kind === "file")
    .map((item) => item.webkitGetAsEntry?.())
    .filter((entrada): entrada is FileSystemEntry => !!entrada);
  if (raices.length === 0) return Array.from(datos.files, (archivo) => ({ ruta: archivo.name, archivo }));

  const resultado: Entrante[] = [];
  const recorrer = async (entrada: FileSystemEntry, prefijo: string): Promise<void> => {
    if (resultado.length > 1000) return;
    if (entrada.isFile) {
      const archivo = await new Promise<File>((ok, mal) => (entrada as FileSystemFileEntry).file(ok, mal));
      resultado.push({ ruta: prefijo + entrada.name, archivo });
      return;
    }
    const lector = (entrada as FileSystemDirectoryEntry).createReader();
    // readEntries entrega los hijos por tandas: se llama hasta que devuelve una tanda vacía.
    for (;;) {
      const tanda = await new Promise<FileSystemEntry[]>((ok, mal) => lector.readEntries(ok, mal));
      if (tanda.length === 0) break;
      for (const hijo of tanda) await recorrer(hijo, `${prefijo}${entrada.name}/`);
    }
  };
  for (const raiz of raices) await recorrer(raiz, "");
  return resultado;
}

/**
 * Lee todos los entrantes: los .hua válidos van a `programas` con su ruta y los demás a `rechazados`
 * con el motivo. Los que no son .hua se ignoran en silencio si vienen dentro de una carpeta importada.
 */
export async function leerEntrantes(entrantes: Entrante[]) {
  const programas: { ruta: string; codigo: string }[] = [];
  const rechazados: string[] = [];
  let ignorados = 0;
  for (const { ruta, archivo } of entrantes) {
    if (!esHuarango(archivo.name) && ruta.includes("/")) {
      ignorados += 1;
      continue;
    }
    const leido = await leerPrograma(archivo);
    if ("error" in leido) rechazados.push(leido.error);
    else programas.push({ ruta, codigo: leido.codigo });
  }
  return { programas, rechazados, ignorados };
}
