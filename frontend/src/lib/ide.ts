/*
 * Lógica pura del IDE: buscar en todos los archivos y filtrar la paleta de comandos.
 * No importa nada de la aplicación para poder probarse con `node --test`.
 */

import type { Espacio } from "./espacio.ts";

export type Coincidencia = { linea: number; columna: number; longitud: number; texto: string };
export type ResultadoBusqueda = { id: string; ruta: string; coincidencias: Coincidencia[] };

export const MAX_COINCIDENCIAS = 500;

/** Busca un texto literal en todos los archivos. Devuelve los archivos en orden de ruta y las líneas en orden. */
export function buscarEnEspacio(e: Espacio, consulta: string, distinguirMayusculas = false) {
  const resultados: ResultadoBusqueda[] = [];
  let total = 0;
  let recortado = false;
  if (consulta === "") return { resultados, total, recortado };
  const aguja = distinguirMayusculas ? consulta : consulta.toLocaleLowerCase("es");
  const archivos = Object.values(e.nodos)
    .filter((n) => n.tipo === "archivo")
    .map((n) => ({ id: n.id, ruta: rutaDe(e, n.id), codigo: n.codigo }))
    .sort((a, b) => a.ruta.localeCompare(b.ruta, "es", { numeric: true }));
  for (const archivo of archivos) {
    const coincidencias: Coincidencia[] = [];
    archivo.codigo.split("\n").forEach((texto, i) => {
      const pajar = distinguirMayusculas ? texto : texto.toLocaleLowerCase("es");
      for (let desde = pajar.indexOf(aguja); desde !== -1; desde = pajar.indexOf(aguja, desde + aguja.length)) {
        if (total >= MAX_COINCIDENCIAS) {
          recortado = true;
          return;
        }
        coincidencias.push({ linea: i + 1, columna: desde + 1, longitud: consulta.length, texto: texto.replace(/\r$/, "") });
        total += 1;
      }
    });
    if (coincidencias.length > 0) resultados.push({ id: archivo.id, ruta: archivo.ruta, coincidencias });
  }
  return { resultados, total, recortado };
}

function rutaDe(e: Espacio, id: string) {
  const partes: string[] = [];
  for (let n = e.nodos[id] as Espacio["nodos"][string] | undefined; n; n = n.padre ? e.nodos[n.padre] : undefined) partes.unshift(n.nombre);
  return partes.join("/");
}

const sinTildes = (texto: string) => texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * Puntaje de coincidencia difusa al estilo de la paleta de VS Code: las letras de la consulta deben aparecer en
 * orden. Premia los inicios de palabra y las letras seguidas. null si no coincide. Ignora tildes y mayúsculas.
 */
export function puntaje(texto: string, consulta: string): { valor: number; posiciones: number[] } | null {
  const t = sinTildes(texto);
  const q = sinTildes(consulta).replace(/\s+/g, "");
  if (q === "") return { valor: 0, posiciones: [] };
  const posiciones: number[] = [];
  let valor = 0;
  let desde = 0;
  for (const letra of q) {
    const i = t.indexOf(letra, desde);
    if (i === -1) return null;
    const inicioPalabra = i === 0 || /[\s/:._-]/.test(t[i - 1]);
    valor += inicioPalabra ? 8 : 1;
    if (posiciones.length > 0 && posiciones[posiciones.length - 1] === i - 1) valor += 5;
    posiciones.push(i);
    desde = i + 1;
  }
  // A igual coincidencia, gana el texto más corto.
  return { valor: valor - t.length * 0.01, posiciones };
}

export function filtrar<T>(lista: T[], consulta: string, texto: (x: T) => string) {
  return lista
    .map((item, orden) => ({ item, orden, p: puntaje(texto(item), consulta) }))
    .filter((x): x is { item: T; orden: number; p: { valor: number; posiciones: number[] } } => x.p !== null)
    .sort((a, b) => b.p.valor - a.p.valor || a.orden - b.orden)
    .map(({ item, p }) => ({ item, posiciones: p.posiciones }));
}
