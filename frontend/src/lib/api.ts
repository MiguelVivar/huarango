import type { NodoAST, NodoDerivacion } from "@/lib/diagramas";

export type { NodoDerivacion };

export type Categoria = "lexico" | "sintactico" | "semantico" | "ejecucion" | "limite" | "conexion";

export type Diagnostico = {
  categoria: Categoria;
  mensaje: string;
  linea: number | null;
  columna: number | null;
  longitud: number;
};

export type Token = {
  tipo: string;
  valor: string | number;
  linea: number;
  columna: number;
};

export type Registro = {
  cadena: string;
  entero: number;
  decimal: number;
};

export type Variable = { tipo: "cadena" | "entero" | "decimal"; valor: string | number };

/** Entrada de la tabla de símbolos que arma el análisis léxico. */
export type Simbolo = {
  nombre: string;
  linea: number;
  columna: number;
  apariciones: number;
  lineas: number[];
};

export type AccionLALR = "desplazar" | "reducir" | "aceptar" | "error";

/** Un paso del analizador LALR: configuración (pilas + entrada) y la acción que tomó. */
export type PasoTraza = {
  estado: number;
  estados: number[];
  simbolos: string[];
  entrada: (string | null)[];
  accion: AccionLALR;
  ir_a?: number;
  regla?: number;
};

export type Traza = {
  pasos: PasoTraza[];
  completa: boolean;
  motivo: string | null;
};


export type Respuesta = {
  exito: boolean;
  etapa: "lexico" | "sintactico" | "ejecucion";
  salida: string[];
  registros: Registro[];
  variables: Record<string, Variable>;
  tokens: Token[];
  simbolos: Simbolo[];
  arbol: NodoAST | null;
  /** El AST en texto indentado, como print_ast de la Sesión 6. */
  arbol_texto: string | null;
  traza: Traza | null;
  derivacion: NodoDerivacion | null;
  diagnosticos: Diagnostico[];
  duracion_ms: number;
};

export type Opciones = {
  /** Pide la traza LALR y el árbol de derivación (más pesados; solo los usa el editor completo). */
  traza?: boolean;
};

export async function ejecutar(codigo: string, signal?: AbortSignal, opciones: Opciones = {}): Promise<Respuesta> {
  const respuesta = await fetch("/api/ejecutar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ codigo, traza: opciones.traza ?? false }),
    signal,
  });
  if (!respuesta.ok) {
    throw new Error(`El servidor respondió ${respuesta.status}`);
  }
  return respuesta.json();
}

export function formatearValor(valor: string | number, tipo?: Variable["tipo"]) {
  // JSON.stringify vuelve a escribir las secuencias de escape (\" \n) tal como se escriben en Huarango.
  if (typeof valor === "string") return JSON.stringify(valor);
  if (tipo === "decimal" && Number.isInteger(valor)) return valor.toFixed(1);
  return String(valor);
}
