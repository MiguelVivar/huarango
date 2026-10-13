/*
 * Autocompletado del editor: palabras clave, funciones, plantillas de bloques y variables del programa.
 * Funciones puras (sin Monaco) para poder probarlas con node --test; editor-codigo.tsx las conecta a Monaco.
 */

export type TipoSugerencia = "palabra" | "funcion" | "plantilla" | "variable";

export type Sugerencia = {
  etiqueta: string;
  tipo: TipoSugerencia;
  /** Texto a insertar; las plantillas usan la sintaxis de snippets de Monaco (${1:x}, $0). */
  insertar: string;
  plantilla: boolean;
  detalle: string;
  documentacion?: string;
  /** Orden en la lista: 0 primero. */
  orden: number;
};

export const PALABRAS_CLAVE = ["INICIO", "FIN", "SI", "SINO", "MIENTRAS"];
const FUNCIONES = ["imprimir", "registrar", "raiz"];
const RESERVADAS = new Set([...PALABRAS_CLAVE, ...FUNCIONES]);

const FIJAS: Sugerencia[] = [
  { etiqueta: "programa", tipo: "plantilla", insertar: "INICIO\n\t$0\nFIN", plantilla: true, detalle: "INICIO … FIN", documentacion: "Todo programa empieza con INICIO y termina con FIN.", orden: 3 },
  { etiqueta: "SI", tipo: "plantilla", insertar: "SI (${1:condicion}) {\n\t$0\n}", plantilla: true, detalle: "SI (…) { … }", documentacion: "Ejecuta el bloque solo si la condición se cumple.", orden: 1 },
  {
    etiqueta: "SI SINO",
    tipo: "plantilla",
    insertar: "SI (${1:condicion}) {\n\t$2\n}\nSINO {\n\t$0\n}",
    plantilla: true,
    detalle: "SI (…) { … } SINO { … }",
    documentacion: "Elige entre dos bloques según la condición.",
    orden: 1,
  },
  { etiqueta: "MIENTRAS", tipo: "plantilla", insertar: "MIENTRAS (${1:condicion}) {\n\t$0\n}", plantilla: true, detalle: "MIENTRAS (…) { … }", documentacion: "Repite el bloque mientras la condición se cumpla.", orden: 1 },
  { etiqueta: "imprimir", tipo: "funcion", insertar: "imprimir(${1:valor});", plantilla: true, detalle: "imprimir(valor);", documentacion: "Muestra un texto o un número en la salida.", orden: 1 },
  {
    etiqueta: "registrar",
    tipo: "funcion",
    insertar: 'registrar(${1:"texto"}, ${2:0}, ${3:0.0});',
    plantilla: true,
    detalle: "registrar(cadena, entero, decimal);",
    documentacion: "Agrega una fila a la tabla de registros: exactamente una cadena, un entero y un decimal.",
    orden: 1,
  },
  { etiqueta: "raiz", tipo: "funcion", insertar: "raiz(${1:numero})", plantilla: true, detalle: "raiz(numero)", documentacion: "Raíz cuadrada de un número no negativo.", orden: 2 },
  { etiqueta: "SINO", tipo: "plantilla", insertar: "SINO {\n\t$0\n}", plantilla: true, detalle: "SINO { … }", documentacion: "Bloque que se ejecuta cuando la condición del SI no se cumple. Va justo después de la } del SI.", orden: 1 },
  // SI, SINO y MIENTRAS ya llegan como plantillas: repetirlos como palabra sola solo duplicaría la lista.
  ...["INICIO", "FIN"].map((p) => ({ etiqueta: p, tipo: "palabra" as const, insertar: p, plantilla: false, detalle: "palabra clave", orden: 2 })),
];

export type Contexto = "codigo" | "cadena" | "comentario";

/** Dónde está el cursor: dentro de una cadena o de un comentario no se sugiere nada. */
export function contextoEn(texto: string, posicion: number): Contexto {
  let i = 0;
  while (i < posicion) {
    const c = texto[i];
    if (c === '"') {
      i++;
      while (i < texto.length && texto[i] !== '"' && texto[i] !== "\n") i += texto[i] === "\\" ? 2 : 1;
      if (i >= posicion) return "cadena";
      i++;
    } else if (c === "#" || (c === "/" && texto[i + 1] === "/" && !esDivisionEntera(texto, i))) {
      const fin = texto.indexOf("\n", i);
      if (fin === -1 || fin >= posicion) return "comentario";
      i = fin + 1;
    } else if (c === "/" && texto[i + 1] === "*") {
      const fin = texto.indexOf("*/", i + 2);
      if (fin === -1 || fin + 2 > posicion) return "comentario";
      i = fin + 2;
    } else {
      i++;
    }
  }
  return "codigo";
}

/** Como en el lexer: '//' justo después de un valor (nombre, número, ')' o cadena) es división entera. */
function esDivisionEntera(texto: string, i: number) {
  let j = i - 1;
  while (j >= 0 && (texto[j] === " " || texto[j] === "\t")) j--;
  return j >= 0 && /[A-Za-z0-9_)"]/.test(texto[j]);
}

/** Las variables que el programa asigna, en el orden en que aparecen por primera vez. */
export function variablesDe(texto: string): string[] {
  const vistas = new Set<string>();
  for (const m of texto.matchAll(/(?:^|[;{}\n])\s*([A-Za-z_][A-Za-z_0-9]*)\s*=(?!=)/g)) {
    if (!RESERVADAS.has(m[1])) vistas.add(m[1]);
  }
  return [...vistas];
}

export function sugerir(texto: string, posicion: number): Sugerencia[] {
  if (contextoEn(texto, posicion) !== "codigo") return [];
  // La palabra que se está escribiendo todavía no es una variable del programa.
  const escribiendo = /[A-Za-z_][A-Za-z_0-9]*$/.exec(texto.slice(0, posicion))?.[0];
  const variables = variablesDe(texto.slice(0, posicion - (escribiendo?.length ?? 0)) + texto.slice(posicion))
    .map((v): Sugerencia => ({ etiqueta: v, tipo: "variable", insertar: v, plantilla: false, detalle: "variable", orden: 0 }));
  return [...variables, ...FIJAS];
}
