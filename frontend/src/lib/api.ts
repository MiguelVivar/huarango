import type { NodoAST } from "@/lib/diagramas";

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

export type Respuesta = {
  exito: boolean;
  etapa: "lexico" | "sintactico" | "ejecucion";
  salida: string[];
  registros: Registro[];
  variables: Record<string, Variable>;
  tokens: Token[];
  arbol: NodoAST | null;
  diagnosticos: Diagnostico[];
  duracion_ms: number;
};

export async function ejecutar(codigo: string, signal?: AbortSignal): Promise<Respuesta> {
  const respuesta = await fetch("/api/ejecutar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ codigo }),
    signal,
  });
  if (!respuesta.ok) {
    throw new Error(`El servidor respondió ${respuesta.status}`);
  }
  return respuesta.json();
}

export function formatearValor(valor: string | number, tipo?: Variable["tipo"]) {
  if (typeof valor === "string") return `"${valor}"`;
  if (tipo === "decimal" && Number.isInteger(valor)) return valor.toFixed(1);
  return String(valor);
}
