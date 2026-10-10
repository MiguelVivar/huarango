// Pruebas del shell de la terminal del IDE. Se ejecutan con: node --test tests/
import assert from "node:assert/strict";
import { test } from "node:test";

import * as E from "../src/lib/espacio.ts";
import * as S from "../src/lib/shell.ts";

const ctx = { activo: null, ejemplos: [{ id: "hola", titulo: "Hola, mundo" }, { id: "tabla", titulo: "Tabla del 7" }] };
const texto = (r) => r.lineas.map((l) => l.map((s) => s.texto).join("")).join("\n");

function proyecto() {
  let e = E.espacioInicial('INICIO\nimprimir("Hola");\nFIN\n');
  let r = E.crear(e, null, "carpeta", "parcial");
  e = r.espacio;
  const parcial = r.id;
  r = E.crear(e, parcial, "archivo", "suma", "INICIO\nx = 1;\nFIN\n");
  return { e: r.espacio, parcial, suma: r.id, programa: Object.keys(e.nodos)[0] };
}

/** Aplica el efecto de espacio de un resultado; falla si el comando no cambió el espacio. */
function aplicar(r) {
  assert.equal(r.efecto?.tipo, "espacio", texto(r));
  return r.efecto.espacio;
}

test("dividir respeta comillas y avisa si quedan abiertas", () => {
  assert.deepEqual(S.dividir('mv "mi programa.hua" otro.hua').palabras, ["mv", "mi programa.hua", "otro.hua"]);
  assert.deepEqual(S.dividir("echo 'a  b'").palabras, ["echo", "a  b"]);
  assert.ok("error" in S.dividir('echo "sin cerrar'));
});

test("ls lista carpetas con / y archivos; cd y pwd cambian de carpeta", () => {
  const { e, parcial } = proyecto();
  assert.equal(texto(S.interpretar(e, null, "ls", ctx)), "parcial/  programa.hua");
  const cd = S.interpretar(e, null, "cd parcial", ctx);
  assert.deepEqual(cd.efecto, { tipo: "cd", carpeta: parcial });
  assert.equal(texto(S.interpretar(e, parcial, "pwd", ctx)), "~/parcial");
  assert.equal(texto(S.interpretar(e, parcial, "ls", ctx)), "suma.hua");
  assert.deepEqual(S.interpretar(e, parcial, "cd ..", ctx).efecto, { tipo: "cd", carpeta: null });
  assert.match(texto(S.interpretar(e, null, "cd nada", ctx)), /no existe/);
  assert.match(texto(S.interpretar(e, null, "cd programa.hua", ctx)), /no es una carpeta/);
});

test("las rutas aceptan .., ~, / y el nombre sin .hua", () => {
  const { e, parcial, suma, programa } = proyecto();
  assert.equal(S.resolver(e, parcial, "../programa.hua").id, programa);
  assert.equal(S.resolver(e, parcial, "~/parcial/suma").id, suma);
  assert.equal(S.resolver(e, null, "/parcial/SUMA.hua").id, suma);
  assert.equal(S.resolver(e, parcial, "..").id, null);
  assert.equal(S.resolver(e, null, "parcial/nada"), null);
});

test("huarango ejecuta el archivo pedido o el abierto", () => {
  const { e, parcial, suma, programa } = proyecto();
  assert.deepEqual(S.interpretar(e, parcial, "huarango suma.hua", ctx).efecto, { tipo: "ejecutar", id: suma });
  assert.deepEqual(S.interpretar(e, null, "huarango", { ...ctx, activo: programa }).efecto, { tipo: "ejecutar", id: programa });
  assert.match(texto(S.interpretar(e, null, "huarango", ctx)), /no hay un archivo abierto/);
  assert.match(texto(S.interpretar(e, null, "huarango parcial", ctx)), /es una carpeta/);
  assert.equal(S.interpretar(e, null, "run programa", ctx).efecto?.tipo, "ejecutar");
});

test("touch crea con la plantilla y no pisa uno existente; mkdir -p crea la cadena", () => {
  const { e, parcial } = proyecto();
  let n = aplicar(S.interpretar(e, parcial, "touch resta", ctx));
  const resta = E.hijos(n, parcial).find((x) => x.nombre === "resta.hua");
  assert.equal(resta.codigo, S.PLANTILLA);
  n = aplicar(S.interpretar(n, parcial, "touch suma.hua", ctx));
  assert.equal(E.hijos(n, parcial).find((x) => x.nombre === "suma.hua").codigo, "INICIO\nx = 1;\nFIN\n");
  assert.match(texto(S.interpretar(e, null, "touch notas.txt", ctx)), /terminan en \.hua/);
  assert.match(texto(S.interpretar(e, null, "mkdir a/b", ctx)), /usa mkdir -p/);
  n = aplicar(S.interpretar(e, null, "mkdir -p a/b/c", ctx));
  assert.ok(S.resolver(n, null, "a/b/c").id);
  assert.match(texto(S.interpretar(n, null, "mkdir a", ctx)), /ya existe/);
});

test("mv renombra o mueve a una carpeta; cp copia; rm pide -r para carpetas", () => {
  const { e, parcial, programa } = proyecto();
  let n = aplicar(S.interpretar(e, null, "mv programa.hua parcial", ctx));
  assert.equal(n.nodos[programa].padre, parcial);
  n = aplicar(S.interpretar(n, parcial, "mv programa.hua hola.hua", ctx));
  assert.equal(n.nodos[programa].nombre, "hola.hua");
  n = aplicar(S.interpretar(n, parcial, "cp hola.hua ../copia.hua", ctx));
  assert.equal(E.hijos(n, null).find((x) => x.nombre === "copia.hua").codigo, 'INICIO\nimprimir("Hola");\nFIN\n');
  assert.match(texto(S.interpretar(n, null, "rm parcial", ctx)), /usa rm -r/);
  n = aplicar(S.interpretar(n, null, "rm -rf parcial", ctx));
  assert.equal(S.resolver(n, null, "parcial"), null);
  assert.match(texto(S.interpretar(n, null, "rm ..", ctx)), /raíz/);
});

test("cat muestra el código y tree dibuja el árbol con el conteo", () => {
  const { e } = proyecto();
  assert.equal(texto(S.interpretar(e, null, "cat parcial/suma", ctx)), "INICIO\nx = 1;\nFIN");
  assert.match(texto(S.interpretar(e, null, "cat -n parcial/suma.hua", ctx)), /^1 {2}INICIO\n2 {2}x = 1;/);
  const arbol = texto(S.interpretar(e, null, "tree", ctx));
  assert.match(arbol, /├── parcial\n│ {3}└── suma\.hua\n└── programa\.hua/);
  assert.match(arbol, /1 carpeta, 2 archivos/);
});

test("comandos desconocidos sugieren el parecido; el código pegado se reconoce", () => {
  const { e } = proyecto();
  assert.match(texto(S.interpretar(e, null, "sl", ctx)), /comando no encontrado[\s\S]*«ls»/);
  assert.match(texto(S.interpretar(e, null, 'imprimir("hola");', ctx)), /parece código de Huarango/);
  assert.match(texto(S.interpretar(e, null, "ls | grep x", ctx)), /tuberías/);
  assert.equal(S.interpretar(e, null, "clear", ctx).efecto.tipo, "limpiar");
  assert.equal(S.interpretar(e, null, "neofetch", ctx).efecto.tipo, "fastfetch");
  assert.deepEqual(S.interpretar(e, null, "ejemplos tabla", ctx).efecto, { tipo: "ejemplo", id: "tabla" });
});

test("Tab completa comandos, rutas y el prefijo común", () => {
  const { e, parcial } = proyecto();
  assert.equal(S.completar(e, null, "hua").texto, "huarango ");
  assert.equal(S.completar(e, null, "cd par").texto, "cd parcial/");
  assert.equal(S.completar(e, null, "cat parcial/s").texto, "cat parcial/suma.hua ");
  const n = aplicar(S.interpretar(e, parcial, "touch sumar", ctx));
  const r = S.completar(n, parcial, "cat su");
  assert.equal(r.texto, "cat suma");
  assert.deepEqual(r.opciones, ["suma.hua", "sumar.hua"]);
});

test("el historial no repite el último y tiene un tope", () => {
  let h = [];
  h = S.anotar(h, "ls");
  h = S.anotar(h, "ls");
  h = S.anotar(h, "  ");
  assert.deepEqual(h, ["ls"]);
  for (let i = 0; i < S.MAX_HISTORIAL + 20; i++) h = S.anotar(h, `echo ${i}`);
  assert.equal(h.length, S.MAX_HISTORIAL);
});

test("fastfetch describe el navegador y cuenta el proyecto", () => {
  const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36 Edg/141.0.0.0";
  assert.deepEqual(S.describirNavegador(ua), { navegador: "Edge 141", sistema: "Windows" });
  const { e } = proyecto();
  assert.deepEqual(S.estadisticas(e), { archivos: 2, carpetas: 1, lineas: 6 });
  assert.equal(S.duracion(3_725_000), "1 h 2 min");
});
