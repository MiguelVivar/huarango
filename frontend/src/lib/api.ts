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

export type Variable = { tipo: "cadena" | "entero" | "decimal" | "logico"; valor: string | number | boolean };

/** Entrada de la tabla de símbolos que arma el análisis léxico. */
export type Simbolo = {
  nombre: string;
  linea: number;
  columna: number;
  apariciones: number;
  lineas: number[];
};

/** Entrada de la tabla de símbolos del análisis semántico (Etapa 1). */
export type SimboloSemantico = {
  nombre: string;
  categoria: string;
  tipo: string;
  linea: number;
  columna: number;
  asignaciones: number;
  usos: number;
  lineas_asignacion: number[];
  lineas_uso: number[];
  estado: "correcta" | "sin uso" | "no declarada";
};

export type Semantico = {
  simbolos: SimboloSemantico[];
  errores: Diagnostico[];
  advertencias: Diagnostico[];
  arbol_anotado: string;
};

/** (operador, argumento 1, argumento 2, resultado), como en la Sesión 9. */
export type Cuadrupla = [string, string, string, string];

export type Intermedio = {
  tac: string[];
  cuadruplas: Cuadrupla[];
  temporales: string[];
  etiquetas: string[];
};

export type CambioOptimizacion = {
  accion: "plegada" | "propagada" | "propagada y plegada" | "simplificada" | "eliminada";
  antes: string;
  despues: string | null;
  regla: string;
};

export type EtapaOptimizacion = {
  clave: "plegado" | "propagacion" | "algebraica" | "saltos" | "inalcanzable" | "muerto";
  tecnica: string;
  ronda: number;
  cuadruplas: Cuadrupla[];
  tac: string[];
  cambios: CambioOptimizacion[];
};

export type ResumenOptimizacion = {
  originales: number;
  optimizadas: number;
  eliminadas: number;
  simplificadas: number;
  plegadas: number;
  propagaciones: number;
  simplificaciones_algebraicas: number;
  simplificaciones_saltos: number;
  porcentaje_reduccion: number;
  rondas: number;
  por_tecnica: { tecnica: string; cambios: number; eliminadas: number }[];
};

export type Optimizacion = {
  etapas: EtapaOptimizacion[];
  cuadruplas: Cuadrupla[];
  tac: string[];
  resumen: ResumenOptimizacion;
};

export type InstruccionBytecode = {
  offset: number;
  linea: number | null;
  opcode: string;
  argumento: number | null;
  detalle: string;
};

export type Bytecode = {
  codigo_python: string;
  desensamblado: string;
  instrucciones: InstruccionBytecode[];
  informacion: string;
  version_python: string;
  total_instrucciones: number;
};

export type EjecucionCuadruplas = {
  salida: string[];
  registros: Registro[];
  instrucciones_ejecutadas: number;
  error: string | null;
};

export type Comparacion = {
  interprete: { salida: string[]; registros: Registro[] };
  original: EjecucionCuadruplas;
  optimizado: EjecucionCuadruplas;
  bytecode: {
    salida: string[];
    registros: Registro[];
    variables: Record<string, Variable>;
    lineas_ejecutadas: number;
    error: string | null;
  };
  iguales: boolean;
  instrucciones_ahorradas: number;
  porcentaje_ejecucion: number;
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


export type Etapa = "lexico" | "sintactico" | "semantico" | "intermedio" | "optimizacion" | "bytecode" | "ejecucion";

export type Respuesta = {
  exito: boolean;
  etapa: Etapa;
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
  /** Etapas del 2.º parcial: análisis semántico, código intermedio, optimización, bytecode y comparación. */
  semantico: Semantico | null;
  intermedio: Intermedio | null;
  optimizacion: Optimizacion | null;
  bytecode: Bytecode | null;
  comparacion: Comparacion | null;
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

export function formatearValor(valor: string | number | boolean, tipo?: Variable["tipo"]) {
  if (typeof valor === "boolean") return valor ? "True" : "False";
  // JSON.stringify vuelve a escribir las secuencias de escape (\" \n) tal como se escriben en Huarango.
  if (typeof valor === "string") return JSON.stringify(valor);
  if (tipo === "decimal" && Number.isInteger(valor)) return valor.toFixed(1);
  return String(valor);
}
