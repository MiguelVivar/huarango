// Pruebas del árbol visual: tarjetas con la clase y sus atributos, aristas con el nombre del atributo y ramas plegables.
import assert from "node:assert/strict";
import { test } from "node:test";

import { aFlujo, aVisual, altoNodo, colocarArbol, contarNodos, plegar, ramasPrincipales, textoDe } from "../src/lib/diagramas.ts";

const n = (tipo, linea, columna, campos) => ({ tipo, linea, columna, ...campos });

// Lo que devuelve /api/ejecutar para: INICIO / x = 3 + 4 * 2; / SI (x > 5) { imprimir(-x); } / FIN
const PROGRAMA = n("Programa", 1, 1, {
  sentencias: [
    n("Asignacion", 2, 1, {
      variable: n("Variable", 2, 1, { nombre: "x" }),
      expresion: n("OperacionBinaria", 2, 7, {
        izquierda: n("Numero", 2, 5, { valor: 3 }),
        operador: "+",
        derecha: n("OperacionBinaria", 2, 11, {
          izquierda: n("Numero", 2, 9, { valor: 4 }),
          operador: "*",
          derecha: n("Numero", 2, 13, { valor: 2 }),
        }),
      }),
    }),
    n("SentenciaSi", 3, 1, {
      condicion: n("Comparacion", 3, 7, {
        izquierda: n("Variable", 3, 5, { nombre: "x" }),
        operador: ">",
        derecha: n("Numero", 3, 9, { valor: 5 }),
      }),
      cuerpo_si: [
        n("Imprimir", 3, 14, {
          expresion: n("OperacionUnaria", 3, 23, { operador: "-", operando: n("Variable", 3, 24, { nombre: "x" }) }),
        }),
      ],
      cuerpo_sino: null,
    }),
  ],
});

test("cada nodo es una tarjeta con su clase y sus atributos", () => {
  const raiz = aVisual(PROGRAMA);
  const [asignacion] = raiz.hijos;
  assert.equal(asignacion.etiqueta, "Asignacion");
  assert.deepEqual(asignacion.filas, []);
  const [variable, suma] = asignacion.hijos;
  assert.deepEqual([variable.etiqueta, variable.filas, variable.rol], ["Variable", [{ clave: "nombre", valor: "x" }], "variable"]);
  assert.deepEqual([suma.etiqueta, suma.filas, suma.rol], ["OperacionBinaria", [{ clave: "operador", valor: '"+"' }], "expresion"]);
  assert.deepEqual(suma.hijos.map((h) => h.rol), ["izquierda", "derecha"]);
  assert.deepEqual(suma.hijos[0].filas, [{ clave: "valor", valor: "3" }]);
});

test("las listas de sentencias son nodos punteados con el nombre del atributo", () => {
  const si = aVisual(PROGRAMA).hijos[1];
  assert.deepEqual(si.hijos.map((h) => [h.etiqueta, h.familia]), [["Comparacion", "operador"], ["cuerpo_si", "lista"]]);
  assert.equal(si.hijos[1].hijos[0].etiqueta, "Imprimir");
  const vacio = aVisual(n("SentenciaMientras", 1, 1, { condicion: n("Numero", 1, 1, { valor: 1 }), cuerpo: [] }));
  assert.deepEqual(vacio.hijos[1].filas, [{ valor: "vacío" }]);
});

test("plegar esconde los hijos y cuenta cuántos nodos quedan ocultos", () => {
  const raiz = aVisual(PROGRAMA);
  const total = contarNodos(raiz);
  const claves = ramasPrincipales(raiz);
  assert.equal(claves.length, 2);
  const plegado = plegar(raiz, new Set(claves));
  assert.equal(contarNodos(plegado), 3);
  assert.equal(plegado.hijos[0].ocultos + plegado.hijos[1].ocultos, total - 3);
  assert.equal(contarNodos(plegar(raiz, new Set())), total);
});

test("cada nivel toma la altura de su tarjeta más alta y ningún nodo se superpone", () => {
  const { nodos } = colocarArbol(aVisual(PROGRAMA));
  for (const nodo of nodos) {
    // Debajo de cada tarjeta queda espacio para el botón de plegar y la etiqueta de la arista.
    if (nodo.padre) assert.ok(nodo.y >= nodo.padre.y + nodo.padre.alto + 60, `${nodo.clave} pegado a su padre`);
    assert.equal(nodo.alto, altoNodo(nodo));
  }
  const porNivel = Map.groupBy(nodos, (x) => x.profundidad);
  for (const nivel of porNivel.values()) {
    const ordenados = [...nivel].sort((a, b) => a.x - b.x);
    for (let i = 1; i < ordenados.length; i++) {
      const a = ordenados[i - 1];
      const b = ordenados[i];
      assert.ok(a.x + a.ancho / 2 <= b.x - b.ancho / 2, `${a.clave} se cruza con ${b.clave}`);
    }
  }
});

test("el diagrama de flujo lee los nodos nuevos", () => {
  assert.equal(textoDe(PROGRAMA.sentencias[0].expresion), "3 + 4 * 2");
  assert.equal(textoDe(n("LlamadaFuncion", 1, 1, { nombre: "raiz", argumentos: [n("Numero", 1, 1, { valor: 16 })] })), "raiz(16)");
  const pasos = aFlujo(PROGRAMA.sentencias);
  assert.equal(pasos[0].texto, "x = 3 + 4 * 2");
  assert.equal(pasos[1].tipo, "si");
  assert.equal(pasos[1].condicion, "x > 5");
  assert.equal(pasos[1].entonces[0].texto, "imprimir -x");
  assert.equal(pasos[1].sino, null);
});
