import type { Categoria } from "@/lib/api";
import type { Tinta } from "@/lib/contenido";

export const FONDO: Record<Tinta, string> = {
  amarillo: "bg-amarillo",
  celeste: "bg-celeste",
  naranja: "bg-naranja",
  verde: "bg-verde",
  fucsia: "bg-fucsia",
};

export const TEXTO: Record<Tinta, string> = {
  amarillo: "text-amarillo",
  celeste: "text-celeste",
  naranja: "text-naranja",
  verde: "text-verde",
  fucsia: "text-fucsia",
};

export const FASES: Record<Categoria, { nombre: string; tinta: Tinta; explicacion: string }> = {
  lexico: {
    nombre: "Léxico",
    tinta: "amarillo",
    explicacion: "Al leer los caracteres y agruparlos en tokens.",
  },
  sintactico: {
    nombre: "Sintáctico",
    tinta: "celeste",
    explicacion: "Al revisar que los tokens sigan la gramática.",
  },
  semantico: {
    nombre: "Semántico",
    tinta: "naranja",
    explicacion: "Al comprobar que los valores tengan sentido.",
  },
  ejecucion: {
    nombre: "Ejecución",
    tinta: "verde",
    explicacion: "Mientras el programa se ejecutaba.",
  },
  limite: {
    nombre: "Límite",
    tinta: "fucsia",
    explicacion: "El programa se detuvo para proteger la ejecución.",
  },
  conexion: {
    nombre: "Conexión",
    tinta: "fucsia",
    explicacion: "El navegador no pudo hablar con el compilador.",
  },
};

const PALABRAS = new Set(["INICIO", "FIN", "MIENTRAS", "SI", "SINO"]);
const FUNCIONES = new Set(["IMPRIMIR", "REGISTRAR", "RAIZ"]);

export function tintaDeToken(tipo: string): Tinta | null {
  if (PALABRAS.has(tipo)) return "amarillo";
  if (FUNCIONES.has(tipo)) return "verde";
  if (tipo === "ENTERO" || tipo === "DECIMAL") return "celeste";
  if (tipo === "CADENA") return "naranja";
  if (tipo === "IDENTIFICADOR") return null;
  return "fucsia";
}
