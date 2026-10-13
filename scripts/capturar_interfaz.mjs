// Capturas reales de la interfaz de Huarango para la presentación (Edge headless por CDP).
//
//   node scripts/capturar_interfaz.mjs <repo> <salida> [http://127.0.0.1:3200]
//
// Necesita la demo Docker arriba. Cada escenario ejecuta un programa de verdad, comprueba la respuesta del
// backend (salida, promedio, categoría del error) y lo que se ve en pantalla antes de fotografiar.
// Las capturas se toman con deviceScaleFactor 2; las de un área usan el rectángulo del elemento en el DOM,
// no coordenadas escritas a mano. Escribe <salida>/navegador.json y <salida>/capturas/*.png; falla si un
// escenario no se cumple o si hubo errores de consola.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [repo, salida, base = "http://127.0.0.1:3200"] = process.argv.slice(2);
if (!repo || !salida) throw new Error("Uso: node capturar_interfaz.mjs REPO SALIDA [URL]");
const carpeta = join(salida, "capturas");
mkdirSync(carpeta, { recursive: true });
const PUERTO = Number(process.env.PUERTO_CDP ?? 9471);
const ANCHO = 1600;
const ALTO = 900;
const ESCALA = 2;
const EDGE = process.env.EDGE ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const perfil = join(process.env.TMPDIR ?? salida, `huarango-perfil-${Date.now()}`);
const navegador = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfil}`,
  "--no-first-run", "--hide-scrollbars", `--window-size=${ANCHO},${ALTO}`, "about:blank"], { stdio: "ignore" });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const errores = [];
const escenarios = [];
const imagenes = [];
const comprobar = (condicion, mensaje) => { if (!condicion) throw new Error(mensaje); };
const ejemplo = (archivo) => readFileSync(join(repo, "ejemplos", archivo), "utf8").replace(/\r\n/g, "\n");

async function pestana(url) {
  const t = await (await fetch(`http://127.0.0.1:${PUERTO}/json/new?${url}`, { method: "PUT" })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  let id = 0;
  const pendientes = new Map();
  const peticiones = [];
  const cdp = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id;
    const reloj = setTimeout(() => { pendientes.delete(n); reject(new Error(`Timeout ${method}`)); }, 30000);
    pendientes.set(n, (m) => { clearTimeout(reloj); m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result); });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pendientes.has(m.id)) { pendientes.get(m.id)(m); pendientes.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") errores.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errores.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
    if (m.method === "Network.requestWillBeSent" && m.params.request.url.endsWith("/api/ejecutar")) peticiones.push({ id: m.params.requestId, ...m.params.request });
    if (m.method === "Page.javascriptDialogOpening") cdp("Page.handleJavaScriptDialog", { accept: true });
  });
  await cdp("Page.enable"); await cdp("Runtime.enable"); await cdp("Network.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: ANCHO, height: ALTO, deviceScaleFactor: ESCALA, mobile: false });
  const ev = async (expression) => {
    const r = await cdp("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`${r.exceptionDetails.text}: ${expression.slice(0, 120)}`);
    return r.result.value;
  };
  const rect = (expr) => ev(`(() => { const e = ${expr}; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`);
  const clic = async (expr) => {
    const b = await rect(expr);
    comprobar(b && b.width > 0 && b.height > 0, `Control no visible: ${expr}`);
    const p = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    await cdp("Input.dispatchMouseEvent", { type: "mousePressed", ...p, button: "left", clickCount: 1 });
    await cdp("Input.dispatchMouseEvent", { type: "mouseReleased", ...p, button: "left", clickCount: 1 });
    await esperar(250);
  };
  const boton = (texto) => `[...document.querySelectorAll("button,[role=tab]")].find((b) => b.getBoundingClientRect().height > 0 && (b.getAttribute("aria-label") === ${JSON.stringify(texto)} || b.textContent.trim() === ${JSON.stringify(texto)}))`;
  /** Fotografía la página o el rectángulo de un elemento (con margen opcional en px CSS). */
  const foto = async (nombre, expr = null, margen = 0, caja = null) => {
    await cdp("Page.bringToFront"); // Una pestaña de fondo no pinta: la captura quedaría esperando.
    await esperar(300);
    const params = { format: "png" };
    let area = caja;
    if (expr) {
      const b = await rect(expr);
      comprobar(b && b.width > 0, `Área no encontrada: ${expr}`);
      area = { x: Math.max(0, b.x - margen), y: Math.max(0, b.y - margen), width: b.width + 2 * margen, height: b.height + 2 * margen };
    }
    if (area) params.clip = { ...area, scale: 1 };
    const r = await cdp("Page.captureScreenshot", params);
    writeFileSync(join(carpeta, `${nombre}.png`), Buffer.from(r.data, "base64"));
    imagenes.push({ archivo: `${nombre}.png`, area: expr ?? (caja ? "rectángulo calculado en el DOM" : null), rectangulo_css: area, url: await ev("location.href") });
  };
  const ir = async (destino) => {
    await cdp("Page.bringToFront");
    await cdp("Page.navigate", { url: destino });
    for (let n = 0; n < 80; n++) { if ((await ev("document.readyState")) === "complete") break; await esperar(100); }
    await esperar(900);
  };
  const monaco = async () => {
    for (let n = 0; n < 100; n++) { if (await ev(`!!document.querySelector(".monaco-editor .view-lines .view-line")`)) { await esperar(500); return; } await esperar(100); }
    throw new Error("Monaco no cargó");
  };
  /** Pulsa Ejecutar y devuelve el código enviado y la respuesta real del backend. */
  const ejecutar = async () => {
    const antes = peticiones.length;
    // En el editor, el botón de la barra (title "Ejecutar … (Ctrl+Enter)"), no el menú Ejecutar; en Aprende, el botón Ejecutar.
    await clic(`(() => { const v = [...document.querySelectorAll("button")].filter((b) => b.getBoundingClientRect().height > 0);
      const menu = document.querySelector('[aria-label="Menú de la aplicación"]');
      return v.find((b) => (b.title ?? "").startsWith("Ejecutar ") && b.title.includes("Ctrl+Enter"))
        ?? v.find((b) => b.textContent.trim().startsWith("Ejecutar") && !menu?.contains(b)); })()`);
    for (let n = 0; n < 100 && peticiones.length === antes; n++) await esperar(100);
    comprobar(peticiones.length > antes, "No se envió el código al backend");
    const peticion = peticiones.at(-1);
    let respuesta;
    for (let n = 0; n < 100 && !respuesta; n++) {
      try { respuesta = JSON.parse((await cdp("Network.getResponseBody", { requestId: peticion.id })).body); } catch { await esperar(100); }
    }
    comprobar(respuesta, "Sin respuesta del backend");
    await esperar(700);
    return { codigo: JSON.parse(peticion.postData).codigo, respuesta };
  };
  const tecla = async (key, code, vk, modifiers = 0) => {
    await cdp("Input.dispatchKeyEvent", { type: "rawKeyDown", key, code, windowsVirtualKeyCode: vk, modifiers });
    await cdp("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: vk, modifiers });
    await esperar(150);
  };
  /** Monaco 0.57 recibe el texto por EditContext: hay que mandar teclas reales, no insertText. */
  const escribir = async (texto) => {
    for (const c of texto) {
      await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: c, text: c, unmodifiedText: c });
      await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: c });
      await esperar(70);
    }
    await esperar(600);
  };
  const clicLinea = async (numero) => {
    const p = await ev(`(() => { const n = [...document.querySelectorAll(".monaco-editor .line-numbers")].find((e) => e.textContent.trim() === "${numero}"); if (!n) return null; const r = n.getBoundingClientRect(); return { x: r.right + 260, y: r.top + r.height / 2 }; })()`);
    comprobar(p, `Línea ${numero} no visible`);
    for (const type of ["mousePressed", "mouseReleased"]) await cdp("Input.dispatchMouseEvent", { type, ...p, button: "left", clickCount: 1 });
    await esperar(300);
  };
  /** Rectángulo de las líneas del editor desde..hasta, con el número de línea incluido. */
  const lineas = (desde, hasta, ancho = 560) => ev(`(() => {
    const nums = [...document.querySelectorAll(".monaco-editor .line-numbers")].filter((e) => { const n = +e.textContent.trim(); return n >= ${desde} && n <= ${hasta}; });
    if (!nums.length) return null;
    const ed = document.querySelector(".monaco-editor").getBoundingClientRect();
    const tops = nums.map((e) => e.getBoundingClientRect());
    const y = Math.min(...tops.map((r) => r.top)) - 6, y2 = Math.max(...tops.map((r) => r.bottom)) + 6;
    return { x: ed.x, y, width: Math.min(${ancho}, ed.width), height: y2 - y };
  })()`);
  return { cdp, ev, rect, clic, boton, foto, ir, monaco, ejecutar, tecla, escribir, clicLinea, lineas, cerrar: () => ws.close() };
}

let editor;
let ventana;
try {
  for (let n = 0; n < 80; n++) { try { await fetch(`http://127.0.0.1:${PUERTO}/json/version`); break; } catch { await esperar(250); } }
  editor = await pestana("about:blank");
  // Se borra el proyecto guardado antes de abrir cada programa, desde una página sin editor (el editor vuelve a
  // guardar al salir): así no se acumulan fragmentos en el explorador.
  const abrir = async (codigo) => {
    await editor.ir(`${base}/docs`);
    await editor.ev("localStorage.clear(); sessionStorage.clear()");
    await editor.ir(`${base}/editor?codigo=${encodeURIComponent(codigo)}`);
    await editor.monaco();
  };
  const ajustar = (p) => p.clic(`[...document.querySelectorAll("button")].find((b) => b.getBoundingClientRect().height > 0 && b.textContent.trim() === "Ajustar")`);
  const panel = async (p) => { await editor.clic(`document.getElementById("panel-${p}")`); await esperar(250); };
  const contenidoPanel = () => editor.ev(`document.getElementById("panel-contenido").innerText`);

  // 1. Las tres páginas.
  await editor.ir(`${base}/`);
  comprobar((await editor.ev("document.body.innerText")).includes("HUARANGO"), "No es Huarango");
  await editor.foto("landing");
  escenarios.push({ nombre: "landing", ok: true });
  await editor.ir(`${base}/aprende`); await editor.monaco();
  const hola = await editor.ejecutar();
  comprobar(hola.respuesta.salida[0] === "Hola, mundo", "Aprende: Hola, mundo falló");
  await editor.foto("aprende");
  escenarios.push({ nombre: "aprende", ok: true, salida: hola.respuesta.salida });
  await editor.ir(`${base}/docs`);
  comprobar((await editor.ev("document.body.innerText")).toLowerCase().includes("documentación"), "Docs no cargó");
  await editor.foto("docs");
  escenarios.push({ nombre: "docs", ok: true });

  // 2. Los tres casos del Word en el editor.
  const oficiales = [["01-aprobado.hua", "aprobado", "APROBADO", 15.5], ["02-desaprobado.hua", "desaprobado", "DESAPROBADO", 8.5],
    ["03-desaprobado-adicional.hua", "adicional", "DESAPROBADO", 9.5]];
  for (const [archivo, nombre, esperado, promedio] of oficiales) {
    await abrir(ejemplo(archivo));
    const r = await editor.ejecutar();
    comprobar(r.respuesta.exito && r.respuesta.salida.join() === esperado, `Salida distinta en ${nombre}`);
    comprobar(r.respuesta.variables.promedio.valor === promedio, `Promedio distinto en ${nombre}`);
    await panel("terminal");
    comprobar((await contenidoPanel()).includes(esperado), `La terminal no muestra ${esperado}`);
    await editor.foto(nombre);
    await editor.foto(`${nombre}-notas`, null, 0, await editor.lineas(7, 12, 640));
    await editor.foto(`${nombre}-terminal`, `document.getElementById("panel-contenido")`);
    escenarios.push({ nombre, ok: true, salida: r.respuesta.salida, promedio: r.respuesta.variables.promedio.valor });
  }

  // 3. Las pestañas del panel con el programa aprobado, a pantalla de panel completa.
  await abrir(ejemplo("01-aprobado.hua"));
  const aprobado = await editor.ejecutar();
  await ajustar(editor);
  await esperar(500);
  await editor.foto("editor");
  await editor.clic(editor.boton("Maximizar el panel"));
  for (const p of ["tokens", "simbolos", "variables", "traza"]) {
    await panel(p);
    const texto = await contenidoPanel();
    comprobar(texto.length > 30, `Panel vacío: ${p}`);
    if (p === "variables") comprobar(texto.includes("15.5") && texto.includes("continuar"), "Variables no visibles");
    await editor.foto(`panel-${p}`, `document.getElementById("panel-contenido").parentElement`);
    writeFileSync(join(salida, `panel-${p}.txt`), texto, "utf8");
  }
  const caja = await editor.rect(`document.getElementById("panel-contenido")`);
  await editor.cdp("Input.dispatchMouseEvent", { type: "mouseWheel", x: caja.x + caja.width / 2, y: caja.y + caja.height / 2, deltaX: 0, deltaY: 100000 });
  await esperar(400);
  comprobar((await contenidoPanel()).toLowerCase().includes("aceptar"), "La traza no muestra la aceptación");
  await editor.foto("panel-traza-aceptar", `document.getElementById("panel-contenido").parentElement`);
  await editor.clic(editor.boton("Restaurar el tamaño del panel"));
  escenarios.push({ nombre: "paneles", ok: true, tokens: aprobado.respuesta.tokens.length });

  // 4. El compilador a pantalla completa, desde el editor.
  await editor.clic(editor.boton("Ver el compilador en pantalla completa"));
  await esperar(900);
  comprobar(await editor.ev("!!document.fullscreenElement"), "No entró en pantalla completa");
  await editor.foto("pantalla-completa");
  await editor.ev("document.exitFullscreen()");
  await esperar(600);
  escenarios.push({ nombre: "pantalla-completa", ok: true });

  // 5. La ventana /compilador: recibe cada resultado del editor por BroadcastChannel.
  ventana = await pestana("about:blank");
  await ventana.ir(`${base}/compilador`);
  await editor.cdp("Page.bringToFront");
  await abrir(ejemplo("01-aprobado.hua"));
  await editor.ejecutar();
  await esperar(800);
  const enVentana = (texto) => ventana.ev(`document.body.innerText.includes(${JSON.stringify(texto)})`);
  comprobar(await enVentana("terminó bien"), "La ventana del compilador no recibió el resultado");
  const vista = async (nombre) => { await ventana.clic(ventana.boton(nombre)); await esperar(700); };
  const PRE = `document.querySelector('[aria-label="Árbol de sintaxis abstracta en texto"]')`;
  /** Solo el texto del árbol (sin el fondo vacío del panel); la ventana se alarga para que quepa entero. */
  const fotoTexto = async (nombre) => {
    await ventana.cdp("Emulation.setDeviceMetricsOverride", { width: ANCHO, height: 1500, deviceScaleFactor: ESCALA, mobile: false });
    await esperar(700);
    // El borde derecho sale de los nodos de texto (las líneas son bloques de ancho completo).
    const caja = await ventana.ev(`(() => { const pre = ${PRE}; const p = pre.getBoundingClientRect();
      const w = document.createTreeWalker(pre, NodeFilter.SHOW_TEXT); let derecha = p.x, abajo = p.y;
      for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim()) continue; const r = document.createRange(); r.selectNodeContents(n);
        const b = r.getBoundingClientRect(); derecha = Math.max(derecha, b.right); abajo = Math.max(abajo, b.bottom); }
      return { x: p.x, y: p.y, width: Math.min(p.width, derecha - p.x + 40), height: Math.min(p.height, abajo - p.y + 16) }; })()`);
    await ventana.foto(nombre, null, 0, caja);
    await ventana.cdp("Emulation.setDeviceMetricsOverride", { width: ANCHO, height: ALTO, deviceScaleFactor: ESCALA, mobile: false });
    await esperar(500);
  };
  await vista("Árbol");
  const nodos = await ventana.ev(`document.querySelectorAll("[data-saltable]").length`);
  comprobar(nodos > 20, `Árbol con pocos nodos: ${nodos}`);
  await ventana.foto("ventana-arbol-zoom");
  await ajustar(ventana);
  await esperar(700);
  await ventana.foto("ventana-arbol");
  await ventana.clic(ventana.boton("Plegar"));
  await esperar(700);
  const plegados = await ventana.ev(`document.querySelectorAll("[data-saltable]").length`);
  comprobar(plegados < nodos, "Plegar no ocultó ramas");
  await ajustar(ventana);
  await esperar(700);
  await ventana.foto("ventana-arbol-plegado");
  await ventana.clic(ventana.boton("Desplegar"));
  await vista("Texto");
  const texto = await ventana.ev(`document.querySelector('[aria-label="Árbol de sintaxis abstracta en texto"]').innerText`);
  writeFileSync(join(salida, "vista-texto.txt"), texto, "utf8");
  comprobar(texto.includes("Programa") && texto.includes("SentenciaMientras") && texto.includes("Comparacion(>=)"), `Vista Texto incompleta: ${texto.slice(0, 200)}`);
  await fotoTexto("ventana-texto");
  await vista("Flujo");
  await ventana.foto("ventana-flujo");
  await vista("Derivación");
  await ventana.foto("ventana-derivacion");
  escenarios.push({ nombre: "ventana-compilador", ok: true, nodos, plegados });

  // 6. Los ejemplos de la Sesión 6: 2 + (z - 1) y 3 + 4 * 2, en el árbol y en texto.
  // El mismo programa que PROGRAMA_SESION6 en capturas_codigo.py.
  const sesion6 = "INICIO\nz = 4;\nx = 2 + (z - 1);\ny = 3 + 4 * 2;\nFIN\n";
  await abrir(sesion6);
  const s6 = await editor.ejecutar();
  const v6 = Object.fromEntries(Object.entries(s6.respuesta.variables).map(([n, d]) => [n, d.valor]));
  comprobar(JSON.stringify(v6) === JSON.stringify({ z: 4, x: 5, y: 11 }), `Sesión 6: variables ${JSON.stringify(v6)}`);
  comprobar(s6.respuesta.arbol_texto.includes("OperacionBinaria(+)"), "arbol_texto sin OperacionBinaria(+)");
  await esperar(800);
  await vista("Árbol");
  await ajustar(ventana);
  await esperar(700);
  await ventana.foto("sesion6-arbol");
  await vista("Texto");
  await fotoTexto("sesion6-texto");
  writeFileSync(join(salida, "sesion6-arbol_texto.txt"), s6.respuesta.arbol_texto, "utf8");
  await vista("Árbol");
  escenarios.push({ nombre: "sesion6", ok: true, variables: v6 });
  await ventana.cerrar();
  ventana = null;

  // 7. Autocompletado con teclado real.
  await abrir("INICIO\nnota = 15;\n\nFIN\n");
  await editor.clicLinea(3);
  const lista = () => editor.ev(`(() => { const w = document.querySelector(".suggest-widget"); if (!w || !w.classList.contains("visible")) return null; return [...w.querySelectorAll(".monaco-list-row")].map((r) => r.getAttribute("aria-label")?.split(",")[0]); })()`);
  const zonaSugerencias = () => editor.ev(`(() => { const ed = document.querySelector(".monaco-editor").getBoundingClientRect(); const w = document.querySelector(".suggest-widget").getBoundingClientRect(); const d = document.querySelector(".suggest-details-container .suggest-details"); const dr = d && d.getBoundingClientRect().width > 0 ? d.getBoundingClientRect() : w; const x2 = Math.max(w.right, dr.right) + 16, y2 = Math.max(w.bottom, dr.bottom) + 16; return { x: ed.x, y: ed.y, width: x2 - ed.x, height: y2 - ed.y }; })()`);
  await editor.escribir("no");
  comprobar((await lista())?.[0] === "nota", `Autocompletado de variables: ${JSON.stringify(await lista())}`);
  await editor.foto("autocompletado-variables", null, 0, await zonaSugerencias());
  await editor.tecla("Escape", "Escape", 27);
  await editor.tecla("Backspace", "Backspace", 8); await editor.tecla("Backspace", "Backspace", 8);
  await editor.escribir("si");
  const plantillas = await lista();
  comprobar(plantillas?.includes("SI SINO"), `Autocompletado de plantillas: ${JSON.stringify(plantillas)}`);
  for (let i = 0; i < plantillas.indexOf("SI SINO"); i++) await editor.tecla("ArrowDown", "ArrowDown", 40);
  await esperar(500);
  await editor.foto("autocompletado-plantillas", null, 0, await zonaSugerencias());
  await editor.tecla("Enter", "Enter", 13);
  await editor.escribir("nota >= 11");
  await editor.tecla("Tab", "Tab", 9);
  await editor.escribir("imp");
  comprobar((await lista())?.[0] === "imprimir", "No sugiere imprimir dentro del SI");
  await editor.foto("autocompletado-dentro", null, 0, await zonaSugerencias());
  escenarios.push({ nombre: "autocompletado", ok: true, plantillas });

  // 8. Errores: el diagnóstico del backend en Problemas y subrayado en el editor.
  for (const [archivo, nombre, categoria] of [["06-error-lexico.hua", "error-lexico", "lexico"], ["07-error-sintactico.hua", "error-sintactico", "sintactico"], ["08-bucle-infinito.hua", "bucle-limite", "limite"]]) {
    await abrir(ejemplo(archivo));
    const r = await editor.ejecutar();
    comprobar(!r.respuesta.exito && r.respuesta.diagnosticos[0].categoria === categoria, `Error no detectado: ${nombre}`);
    await panel("problemas");
    comprobar((await contenidoPanel()).includes(r.respuesta.diagnosticos[0].mensaje), `Diagnóstico no visible: ${nombre}`);
    await editor.foto(nombre);
    await editor.foto(`${nombre}-problemas`, `document.getElementById("panel-contenido")`);
    if (nombre === "error-sintactico") {
      comprobar(await editor.ev(`!!document.querySelector(".monaco-editor .squiggly-error")`), "Sin subrayado del error");
      await editor.foto("error-marca", null, 0, await editor.lineas(1, 5, 560));
    }
    escenarios.push({ nombre, ok: true, diagnostico: r.respuesta.diagnosticos[0] });
  }

  // 9. El editor en un celular.
  await editor.cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: ESCALA, mobile: true });
  await abrir(ejemplo("01-aprobado.hua"));
  const medidas = await editor.ev("({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })");
  comprobar(medidas.sw <= medidas.cw, "El editor desborda a 390 px");
  await editor.foto("editor-390");
  escenarios.push({ nombre: "editor-390", ok: true, medidas });

  comprobar(errores.length === 0, `Errores de consola: ${JSON.stringify(errores)}`);
  const resumen = { base, ancho: ANCHO, alto: ALTO, escala: ESCALA, total: escenarios.length, aprobados: escenarios.filter((e) => e.ok).length,
    errores_consola: errores, escenarios, capturas: imagenes };
  writeFileSync(join(salida, "navegador.json"), JSON.stringify(resumen, null, 2), "utf8");
  console.log(JSON.stringify({ total: resumen.total, aprobados: resumen.aprobados, capturas: imagenes.length, errores_consola: errores }));
} catch (e) {
  writeFileSync(join(salida, "fallo-capturas.txt"), String(e.stack), "utf8");
  console.error(e);
  process.exitCode = 1;
} finally {
  editor?.cerrar();
  ventana?.cerrar();
  spawn("taskkill", ["/PID", String(navegador.pid), "/T", "/F"], { stdio: "ignore" });
  setTimeout(() => process.exit(), 500);
}
