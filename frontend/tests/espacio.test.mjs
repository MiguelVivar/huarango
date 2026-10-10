// Pruebas del espacio de trabajo y del ZIP. Se ejecutan con: node --test tests/
import assert from "node:assert/strict";
import { test } from "node:test";

import * as E from "../src/lib/espacio.ts";
import { crc32, crearZip } from "../src/lib/zip.ts";

const ok = (r) => {
  assert.ok(!("error" in r), r.error);
  return r;
};
const nombres = (e, padre) => E.hijos(e, padre).map((n) => n.nombre);

function base() {
  let e = E.espacioInicial("INICIO\nFIN");
  let r = ok(E.crear(e, null, "carpeta", "tareas"));
  e = r.espacio;
  const tareas = r.id;
  r = ok(E.crear(e, tareas, "archivo", "suma", "INICIO\nimprimir(1);\nFIN"));
  return { e: r.espacio, tareas, suma: r.id, programa: Object.keys(e.nodos)[0] };
}

test("crear añade .hua, despliega la carpeta y ordena carpetas primero", () => {
  const { e, tareas, suma } = base();
  assert.equal(e.nodos[suma].nombre, "suma.hua");
  assert.ok(e.expandidas.includes(tareas));
  assert.deepEqual(nombres(e, null), ["tareas", "programa.hua"]);
  assert.equal(E.ruta(e, suma), "tareas/suma.hua");
});

test("orden natural: archivo2 antes que archivo10", () => {
  let e = E.espacioInicial("");
  for (const n of ["b10", "b2", "a"]) e = ok(E.crear(e, null, "archivo", n)).espacio;
  assert.deepEqual(nombres(e, null), ["a.hua", "b2.hua", "b10.hua", "programa.hua"]);
});

test("nombres inválidos y duplicados se rechazan sin tocar el espacio", () => {
  const { e, tareas } = base();
  for (const malo of ["", "   ", "a/b", "x:y", "..", "notas.txt", ".hua", "x".repeat(61)]) {
    assert.ok("error" in E.crear(e, null, "archivo", malo), `debió rechazar «${malo}»`);
  }
  assert.match(E.crear(e, tareas, "archivo", "SUMA.HUA").error, /Ya hay un archivo/);
  assert.match(E.crear(e, null, "carpeta", "Tareas").error, /Ya hay una carpeta/);
  // Un archivo y una carpeta con el mismo nombre en lugares distintos sí conviven.
  assert.ok(!("error" in E.crear(e, null, "archivo", "suma")));
});

test("renombrar valida, conserva la extensión y detecta choques", () => {
  let { e, suma, programa, tareas } = base();
  assert.equal(ok(E.renombrar(e, suma, "total")).espacio.nodos[suma].nombre, "total.hua");
  // «tareas» como archivo es «tareas.hua»: no choca con la carpeta «tareas».
  assert.equal(ok(E.renombrar(e, programa, "tareas")).espacio.nodos[programa].nombre, "tareas.hua");
  e = ok(E.crear(e, null, "archivo", "otro")).espacio;
  e = ok(E.crear(e, null, "carpeta", "libros")).espacio;
  assert.match(E.renombrar(e, programa, "OTRO").error, /Ya hay un archivo/);
  assert.match(E.renombrar(e, tareas, "Libros").error, /Ya hay una carpeta/);
  assert.match(E.renombrar(e, suma, "total.py").error, /terminan en \.hua/);
  assert.equal(E.renombrar(e, suma, "suma.hua").espacio, e);
});

test("mover impide meter una carpeta dentro de sí misma o de su hija", () => {
  let { e, tareas } = base();
  const r = ok(E.crear(e, tareas, "carpeta", "semana1"));
  e = r.espacio;
  assert.match(E.mover(e, tareas, tareas).error, /dentro de sí misma/);
  assert.match(E.mover(e, tareas, r.id).error, /dentro de sí misma/);
  const movido = ok(E.mover(e, r.id, null)).espacio;
  assert.equal(movido.nodos[r.id].padre, null);
});

test("mover rechaza si en el destino ya hay uno con ese nombre", () => {
  let { e, suma } = base();
  e = ok(E.crear(e, null, "archivo", "suma")).espacio;
  assert.match(E.mover(e, suma, null).error, /en el destino/);
});

test("eliminar una carpeta borra todo lo de adentro y cierra sus pestañas", () => {
  let { e, tareas, suma, programa } = base();
  e = E.abrir(e, suma);
  assert.deepEqual(e.abiertos, [programa, suma]);
  assert.equal(e.activo, suma);
  e = E.eliminar(e, tareas);
  assert.deepEqual(Object.keys(e.nodos), [programa]);
  assert.deepEqual(e.abiertos, [programa]);
  assert.equal(e.activo, programa);
  assert.deepEqual(e.expandidas, []);
});

test("cerrar la pestaña activa activa la vecina; cerrar la última deja ninguna", () => {
  let e = E.espacioInicial("");
  const ids = [Object.keys(e.nodos)[0]];
  for (const n of ["b", "c"]) {
    const r = ok(E.crear(e, null, "archivo", n));
    e = E.abrir(r.espacio, r.id);
    ids.push(r.id);
  }
  e = E.abrir(e, ids[1]);
  e = E.cerrar(e, ids[1]);
  assert.equal(e.activo, ids[2]);
  e = E.cerrar(E.cerrar(e, ids[2]), ids[0]);
  assert.deepEqual(e.abiertos, []);
  assert.equal(e.activo, null);
});

test("abrir un archivo anidado despliega sus carpetas", () => {
  let e = E.espacioInicial("");
  let r = ok(E.crear(e, null, "carpeta", "a"));
  const a = r.id;
  r = ok(E.crear(r.espacio, a, "carpeta", "b"));
  const b = r.id;
  r = ok(E.crear(E.alternar(E.alternar(r.espacio, a, false), b, false), b, "archivo", "x"));
  e = E.alternar(E.alternar(r.espacio, a, false), b, false);
  e = E.abrir(e, r.id);
  assert.ok(e.expandidas.includes(a) && e.expandidas.includes(b));
});

test("límites de profundidad y cantidad", () => {
  let e = E.espacioInicial("");
  let padre = null;
  for (let i = 0; i < E.MAX_PROFUNDIDAD; i++) {
    const r = ok(E.crear(e, padre, "carpeta", `n${i}`));
    e = r.espacio;
    padre = r.id;
  }
  assert.match(E.crear(e, padre, "archivo", "hondo").error, /niveles/);

  let lleno = E.espacioInicial("");
  for (let i = 1; i < E.MAX_NODOS; i++) lleno = ok(E.crear(lleno, null, "archivo", `f${i}`)).espacio;
  assert.match(E.crear(lleno, null, "archivo", "uno-mas").error, /hasta 300/);
});

test("importarRutas crea carpetas, reutiliza las existentes y nunca sobrescribe", () => {
  const { e, tareas } = base();
  const { espacio, creados, omitidos } = E.importarRutas(e, null, [
    { ruta: "tareas/suma.hua", codigo: "nuevo" },
    { ruta: "tareas\\semana1\\resta.hua", codigo: "r" },
    { ruta: "suelto.hua", codigo: "s" },
  ]);
  assert.equal(creados.length, 3);
  assert.deepEqual(omitidos, []);
  assert.deepEqual(nombres(espacio, tareas).sort(), ["semana1", "suma-2.hua", "suma.hua"]);
  assert.equal(E.hijos(espacio, tareas)[0].nombre, "semana1");
  assert.equal(E.hijos(espacio, tareas).find((n) => n.nombre === "suma-2.hua").codigo, "nuevo");
  const original = E.hijos(espacio, tareas).find((n) => n.nombre === "suma.hua");
  assert.equal(original.codigo, "INICIO\nimprimir(1);\nFIN");
});

test("entradas lista archivos con ruta y carpetas vacías con /", () => {
  let { e } = base();
  e = ok(E.crear(e, null, "carpeta", "vacia")).espacio;
  assert.deepEqual(E.entradas(e).map((x) => x.ruta), ["programa.hua", "tareas/suma.hua", "vacia/"]);
});

test("cargar recupera un espacio y descarta los dañados", () => {
  const { e, suma } = base();
  const recuperado = E.cargar(JSON.stringify(E.abrir(e, suma)));
  assert.equal(recuperado.activo, suma);
  assert.equal(E.cargar("{no es json"), null);
  assert.equal(E.cargar(JSON.stringify({ version: 2, nodos: {} })), null);
  const huerfano = structuredClone(e);
  huerfano.nodos[suma].padre = "no-existe";
  assert.equal(E.cargar(JSON.stringify(huerfano)), null);
  const ciclo = structuredClone(e);
  const [x, y] = ["c1", "c2"];
  ciclo.nodos[x] = { id: x, tipo: "carpeta", nombre: "x", padre: y, codigo: "" };
  ciclo.nodos[y] = { id: y, tipo: "carpeta", nombre: "y", padre: x, codigo: "" };
  assert.equal(E.cargar(JSON.stringify(ciclo)), null);
  // Pestañas que apuntan a nodos borrados o a carpetas se limpian.
  const sucio = { ...structuredClone(e), abiertos: ["fantasma", suma, Object.keys(e.nodos).find((k) => e.nodos[k].tipo === "carpeta")], activo: "fantasma" };
  const limpio = E.cargar(JSON.stringify(sucio));
  assert.deepEqual(limpio.abiertos, [suma]);
  assert.equal(limpio.activo, suma);
});

test("crc32 coincide con el valor de referencia", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
});

test("crearZip produce la estructura esperada", () => {
  const zip = crearZip([{ ruta: "a/año.hua", codigo: "INICIO\nFIN\n" }, { ruta: "vacia/", codigo: null }]);
  const v = new DataView(zip.buffer);
  assert.equal(v.getUint32(0, true), 0x04034b50);
  assert.equal(v.getUint32(zip.length - 22, true), 0x06054b50);
  assert.equal(v.getUint16(zip.length - 22 + 10, true), 2);
});

test("Enter al crear acepta el nombre propuesto; al renombrar, dejarlo igual solo cierra", () => {
  assert.equal(E.confirmacionNombre("crear", "nuevo.hua", "nuevo.hua"), "confirmar");
  assert.equal(E.confirmacionNombre("crear", "suma", "nuevo.hua"), "confirmar");
  assert.equal(E.confirmacionNombre("crear", "   ", "nuevo.hua"), "cancelar");
  assert.equal(E.confirmacionNombre("renombrar", "suma.hua", "suma.hua"), "cancelar");
  assert.equal(E.confirmacionNombre("renombrar", "resta.hua", "suma.hua"), "confirmar");
  assert.equal(E.confirmacionNombre("renombrar", "", "suma.hua"), "cancelar");
});
