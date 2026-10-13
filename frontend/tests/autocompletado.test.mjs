// Pruebas del autocompletado del editor: contexto del cursor, variables del programa y sugerencias.
import assert from "node:assert/strict";
import { test } from "node:test";

import { contextoEn, sugerir, variablesDe } from "../src/lib/autocompletado.ts";

const al = (texto, marca = "|") => ({ texto: texto.replace(marca, ""), posicion: texto.indexOf(marca) });

test("no sugiere dentro de cadenas ni comentarios", () => {
  for (const caso of ['imprimir("ho|la");', "x = 1; # nota|", "// comentario|", "/* bloque| */", 'imprimir("a\\"b|");']) {
    const { texto, posicion } = al(caso);
    assert.notEqual(contextoEn(texto, posicion), "codigo", caso);
    assert.deepEqual(sugerir(texto, posicion), [], caso);
  }
});

test("sí sugiere en código, también después de cerrar cadenas y comentarios", () => {
  for (const caso of ['imprimir("hola"); |', "/* fin */ |", "# nota\n|", "x = 8 // 2;\n|"]) {
    const { texto, posicion } = al(caso);
    assert.equal(contextoEn(texto, posicion), "codigo", caso);
  }
});

test("// después de un valor es división entera, no comentario", () => {
  const { texto, posicion } = al("x = total //| 2;");
  assert.equal(contextoEn(texto, posicion), "codigo");
  const comentario = al("x = 1;\n// nota|");
  assert.equal(contextoEn(comentario.texto, comentario.posicion), "comentario");
});

test("las variables son las que el programa asigna, sin repetir ni palabras reservadas", () => {
  const programa = "INICIO\nnota1 = 15;\nnota2 = 14; promedio = (nota1 + nota2) / 2;\nSI (promedio >= 11) { nota1 = 0; }\nSI (x == 1) { }\nFIN";
  assert.deepEqual(variablesDe(programa), ["nota1", "nota2", "promedio"]);
  assert.deepEqual(variablesDe("imprimir = 1;\nINICIO = 2;\nraiz = 3;\nx = 4;"), ["x"]);
});

test("ofrece variables primero, plantillas y funciones; la palabra a medio escribir no es variable", () => {
  const { texto, posicion } = al("INICIO\ntotal = 1;\npro|\nFIN");
  const lista = sugerir(texto, posicion);
  assert.equal(lista[0].etiqueta, "total");
  assert.ok(!lista.some((s) => s.etiqueta === "pro"));
  // Escribiendo el nombre de una asignación nueva: lo que va escrito no se sugiere a sí mismo.
  const nueva = al("INICIO\nnotaFinal = 1;\nno| = 2;\nFIN");
  const nombres = sugerir(nueva.texto, nueva.posicion).filter((s) => s.tipo === "variable").map((s) => s.etiqueta);
  assert.deepEqual(nombres, ["notaFinal"]);
  const etiquetas = lista.map((s) => s.etiqueta);
  for (const e of ["SI", "SI SINO", "SINO", "MIENTRAS", "imprimir", "registrar", "raiz", "programa", "INICIO", "FIN"]) assert.ok(etiquetas.includes(e), e);
  assert.equal(new Set(etiquetas).size, etiquetas.length);
});

test("las plantillas insertan la forma exacta del lenguaje", () => {
  const lista = sugerir("", 0);
  const por = (e) => lista.find((s) => s.etiqueta === e).insertar;
  assert.equal(por("SI SINO"), "SI (${1:condicion}) {\n\t$2\n}\nSINO {\n\t$0\n}");
  assert.equal(por("registrar"), 'registrar(${1:"texto"}, ${2:0}, ${3:0.0});');
  assert.equal(por("programa"), "INICIO\n\t$0\nFIN");
  assert.ok(lista.filter((s) => s.tipo !== "palabra").every((s) => s.plantilla));
});
