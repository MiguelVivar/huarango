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
    .slice(0, 60);
  return (base || "programa") + EXTENSION;
}

export function exportar(codigo: string, nombre: string) {
  // Final de línea al cerrar el archivo, como esperan los editores de texto.
  const contenido = codigo.endsWith("\n") ? codigo : codigo + "\n";
  const url = URL.createObjectURL(new Blob([contenido], { type: "text/plain;charset=utf-8" }));
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}

export type Importado = { codigo: string; nombre: string } | { error: string };

export function esHuarango(nombre: string) {
  return nombre.toLowerCase().endsWith(EXTENSION);
}

export async function importar(archivo: File): Promise<Importado> {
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
  if (texto.trim() === "") {
    return { error: `«${archivo.name}» está vacío.` };
  }
  return { codigo: texto, nombre: archivo.name };
}
