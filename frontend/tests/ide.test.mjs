// Pruebas de la búsqueda global y la paleta de comandos del IDE. Se ejecutan con: node --test tests/
import assert from "node:assert/strict";
import { test } from "node:test";

import * as E from "../src/lib/espacio.ts";
import { MAX_COINCIDENCIAS, buscarEnEspacio, filtrar, puntaje } from "../src/lib/ide.ts";

function proyecto() {
  let e = E.espacioInicial('INICIO\nimprimir("Hola");\nFIN\n');
  let r = E.crear(e, null, "carpeta", "tareas");
  e = r.espacio;
  r = E.crear(e, r.id, "archivo", "suma", "INICIO\nx = 1;\nimprimir(x); imprimir(x + 1);\nFIN\n");
  return r.espacio;
}

test("buscar recorre todos los archivos y da línea y columna de cada coincidencia", () => {
  const { resultados, total } = buscarEnEspacio(proyecto(), "imprimir");
  assert.equal(total, 3);
  assert.deepEqual(resultados.map((r) => r.ruta), ["programa.hua", "tareas/suma.hua"]);
  assert.deepEqual(
    resultados[1].coincidencias.map((c) => [c.linea, c.columna]),
    [[3, 1], [3, 14]],
  );
});

test("buscar ignora mayúsculas salvo que se pida distinguirlas", () => {
  assert.equal(buscarEnEspacio(proyecto(), "inicio").total, 2);
  assert.equal(buscarEnEspacio(proyecto(), "inicio", true).total, 0);
  assert.equal(buscarEnEspacio(proyecto(), "").total, 0);
});

test("buscar corta en el máximo de coincidencias", () => {
  const e = E.espacioInicial("a".repeat(MAX_COINCIDENCIAS + 50));
  const r = buscarEnEspacio(e, "a");
  assert.equal(r.total, MAX_COINCIDENCIAS);
  assert.equal(r.recortado, true);
});

test("la paleta filtra en orden, sin tildes y prefiere inicios de palabra", () => {
  assert.equal(puntaje("Ejecutar programa", "xyz"), null);
  assert.ok(puntaje("Mostrar árbol", "arbol"));
  const lista = ["Cerrar pestaña", "Ejecutar programa", "Ejemplo: Tabla del 7"];
  assert.deepEqual(filtrar(lista, "ej", (x) => x).map((x) => x.item)[0], "Ejecutar programa");
  assert.deepEqual(filtrar(lista, "tabla", (x) => x).map((x) => x.item), ["Ejemplo: Tabla del 7"]);
  assert.equal(filtrar(lista, "", (x) => x).length, 3);
});
