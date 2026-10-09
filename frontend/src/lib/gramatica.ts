import datos from "@/lib/gramatica.json";

/** Gramática y reglas del lexer exportadas desde el backend (`uv run python exportar_gramatica.py`). */
export type Produccion = { numero: number; izquierda: string; derecha: string[] };

export type ReglaLexer = { nombre: string; patron: string; produce_token: boolean; descripcion: string | null };

export type Gramatica = {
  metodo: string;
  simbolo_inicial: string;
  producciones: Produccion[];
  no_terminales: string[];
  terminales: string[];
  precedencia: { asociatividad: "left" | "right" | "nonassoc"; tokens: string[] }[];
  estados: number;
  conflictos: { desplazamiento_reduccion: number; reduccion_reduccion: number };
  conflictos_resueltos_por_precedencia: number;
  lexer: ReglaLexer[];
  ignorados: string;
};

export const GRAMATICA = datos as Gramatica;

export function ladoDerecho(p: Produccion) {
  return p.derecha.length ? p.derecha.join(" ") : "ε";
}

export function textoRegla(numero: number) {
  const p = GRAMATICA.producciones[numero];
  return p ? `${p.izquierda} → ${ladoDerecho(p)}` : `regla ${numero}`;
}

/** Producciones agrupadas por no terminal, en el orden en que aparecen en la gramática. */
export function produccionesAgrupadas() {
  const grupos = new Map<string, Produccion[]>();
  for (const p of GRAMATICA.producciones.slice(1)) {
    grupos.set(p.izquierda, [...(grupos.get(p.izquierda) ?? []), p]);
  }
  return [...grupos.entries()];
}
