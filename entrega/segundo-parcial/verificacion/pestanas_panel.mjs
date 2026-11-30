// Prueba del panel inferior de Huarango en Edge headless: flechas de pestañas, teclado, rueda y flujo.
//   node pestanas_panel.mjs <url> <carpeta-capturas>
import { spawn, execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [base = "http://127.0.0.1:3200", salida = "."] = process.argv.slice(2);
mkdirSync(salida, { recursive: true });
const PUERTO = 9400 + Math.floor(Math.random() * 400);
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const perfil = join(salida, `perfil-${Date.now()}`);
const edge = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfil}`, "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const resultados = [];
const errores = [];
const ok = (c, m) => resultados.push([m, !!c]);
process.on("exit", () => {
  const fallas = resultados.filter((r) => !r[1]);
  console.log(JSON.stringify({ total: resultados.length, ok: resultados.length - fallas.length, fallas, errores_consola: errores, resultados }, null, 1));
  try { execSync(`taskkill /PID ${edge.pid} /T /F`, { stdio: "ignore" }); } catch {}
});

let ws, n = 0;
const pend = new Map();
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = ++n;
  const t = setTimeout(() => rej(new Error("timeout " + method)), 30000);
  pend.set(id, (m) => { clearTimeout(t); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); });
  ws.send(JSON.stringify({ id, method, params }));
});
const ev = async (expression) => {
  const r = await cdp("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};

for (let i = 0; i < 50; i++) {
  try { await fetch(`http://127.0.0.1:${PUERTO}/json/version`); break; } catch { await esperar(200); }
}
const tab = await (await fetch(`http://127.0.0.1:${PUERTO}/json/new?about:blank`, { method: "PUT" })).json();
ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") errores.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errores.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
});
await cdp("Page.enable"); await cdp("Runtime.enable"); await cdp("Page.bringToFront");

const Q = '[role=tablist][aria-label="Vistas del panel"]';
const EST = `(()=>{const t=document.querySelector('${Q}'); const r=t.getBoundingClientRect();
const nombre=b=>b.childNodes[0].textContent.trim();
const tabs=[...t.querySelectorAll('[role=tab]')]; const vis=tabs.filter(b=>{const x=b.getBoundingClientRect();return x.right<=r.right+0.5&&x.left>=r.left-0.5}).map(nombre);
const L=document.querySelector('button[aria-label="Ver las vistas anteriores"]'),D=document.querySelector('button[aria-label="Ver más vistas"]');
return {cw:t.clientWidth,sw:t.scrollWidth,sl:Math.round(t.scrollLeft),visibles:vis,flechas:!!(L&&D),izq:!!L&&!L.disabled,der:!!D&&!D.disabled,
activa:nombre(t.querySelector('[aria-selected=true]')),winY:Math.round(scrollY),docOver:document.documentElement.scrollWidth-document.documentElement.clientWidth}})()`;
const est = () => ev(EST);
// Espera a que la barra deje de cambiar (transiciones y ResizeObserver) antes de medir.
const estable = async () => {
  let a = await est();
  for (let i = 0; i < 15; i++) {
    await esperar(200);
    const b = await est();
    if (b.cw === a.cw && b.sw === a.sw && b.flechas === a.flechas && b.visibles.length === a.visibles.length) return b;
    a = b;
  }
  return a;
};
// En Windows, Input.* puede quedarse sin respuesta si la pestaña pierde el foco: se reintenta.
const raton = async (params) => {
  for (let k = 0; ; k++) {
    try { return await cdp("Input.dispatchMouseEvent", params); } catch (err) {
      if (k === 2 || !/timeout/.test(err.message)) throw err;
      await cdp("Page.bringToFront"); await esperar(300);
    }
  }
};
const vp = async (w, h = 900, mobile = false) => { await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile }); await esperar(600); };
const centro = (sel) => ev(`(()=>{const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
const clic = async (sel) => {
  await cdp("Page.bringToFront");
  const [x, y] = await centro(sel);
  for (const type of ["mousePressed", "mouseReleased"]) await raton({ type, x, y, button: "left", clickCount: 1 });
  await esperar(700);
};
const tecla = async (key, vk) => { for (const type of ["keyDown", "keyUp"]) await cdp("Input.dispatchKeyEvent", { type, key, code: key, windowsVirtualKeyCode: vk }); await esperar(400); };
const foto = async (nombre) => {
  const { data } = await cdp("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(salida, nombre), Buffer.from(data, "base64"));
};
const abrir = async () => {
  await cdp("Page.navigate", { url: base + "/editor" });
  await esperar(1200);
  await ev(`localStorage.clear()`);
  await cdp("Page.reload"); await esperar(3000);
  await ev(`document.fonts.ready.then(()=>1)`);
};

const FLECHA_D = 'button[aria-label="Ver más vistas"]';
const FLECHA_I = 'button[aria-label="Ver las vistas anteriores"]';

try {
  // 1) Diseño por defecto: explorador y vistas del compilador abiertos; el panel queda angosto.
  await vp(1440); await abrir();
  await clic("#panel-terminal");
  for (const w of [1440, 1100, 768, 1440, 1280, 1920]) {
    await vp(w); const e = await estable();
    ok(e.flechas === (e.visibles.length < 12) && e.docOver <= 0, `por defecto ${w}px: flechas solo si faltan vistas (${e.visibles.length}/12, flechas=${e.flechas})`);
  }
  await vp(1440); await foto("01-defecto-1440.png");
  const e0 = await estable();
  ok(e0.flechas && !e0.izq && e0.der, "1440 por defecto: izquierda atenuada y derecha activa");
  await clic(FLECHA_D); const e1 = await est();
  ok(e1.sl > 0 && e1.izq && e1.visibles.some((v) => !e0.visibles.includes(v)), `flecha derecha muestra vistas ocultas: ${e1.visibles.join(", ")}`);
  for (let i = 0; i < 5 && (await est()).der; i++) await clic(FLECHA_D);
  const e2 = await est();
  ok(e2.visibles.includes("Traza LALR") && !e2.der && e2.izq, "al final se ve Traza LALR y la derecha se atenúa");
  ok(e2.cw === e1.cw, "la fila conserva su ancho mientras se recorre");
  await foto("02-flecha-final.png");
  await clic(FLECHA_I); ok((await est()).sl < e2.sl, "flecha izquierda retrocede");
  const [x, y] = await centro(Q);
  for (let i = 0; i < 12; i++) { await raton({ type: "mouseWheel", x, y, deltaX: 0, deltaY: -150 }); await esperar(60); }
  await esperar(300); const e3 = await est(); ok(e3.sl === 0 && !e3.izq, "rueda vertical recorre la fila hasta el inicio");
  await clic("#panel-problemas"); await ev(`document.getElementById('panel-problemas').focus()`);
  await tecla("ArrowLeft", 37); let e = await est();
  ok(e.activa === "Traza LALR" && e.visibles.includes("Traza LALR"), `teclado ← desde Problemas: ${e.activa} activa y visible`);
  await tecla("ArrowRight", 39); e = await est();
  ok(e.activa === "Problemas" && e.visibles.includes("Problemas"), "teclado → vuelve a Problemas visible");

  // 2) Flujo real: ejecutar el programa y recorrer cada vista desde la barra.
  const etiquetaEjecutar = await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>/Ejecutar programa/i.test(b.getAttribute('aria-label')||b.title||'')||/Ctrl\\+Enter/.test(b.textContent)); b?.click(); return b?(b.getAttribute('aria-label')||b.textContent.trim()):null})()`);
  await esperar(3000);
  ok(etiquetaEjecutar, `se pulsó el botón de ejecutar («${etiquetaEjecutar}»)`);
  const vistas = ["problemas", "terminal", "tokens", "simbolos", "semantico", "intermedio", "optimizacion", "comparacion", "bytecode", "variables", "registros", "traza"];
  await ev(`document.querySelector('${Q}').scrollLeft=0`); await esperar(300);
  let usoFlecha = 0;
  for (const v of vistas) {
    // Como un usuario: si la pestaña está oculta, se avanza con la flecha hasta verla y se pulsa.
    const nombre = await ev(`document.getElementById('panel-${v}').childNodes[0].textContent.trim()`);
    for (let i = 0; i < 6 && !(await est()).visibles.includes(nombre); i++) { await clic(FLECHA_D); usoFlecha++; }
    if (!(await est()).visibles.includes(nombre)) console.error("NO VISIBLE", nombre, JSON.stringify(await est()), JSON.stringify(await ev(`[...document.querySelectorAll('${Q} [role=tab]')].map(b=>b.childNodes[0].textContent)`)));
    await clic(`#panel-${v}`);
    const d = await ev(`(()=>{const c=document.getElementById('panel-contenido');return {texto:c.innerText.trim(), sel:document.getElementById('panel-${v}').getAttribute('aria-selected')}})()`);
    e = await est();
    ok(d.sel === "true" && d.texto.length > 0 && !/^(Ejecuta|Aún no)/.test(d.texto) && e.visibles.includes(e.activa), `vista ${v}: elegida con el mouse, entera en la barra y con resultado («${d.texto.slice(0, 40).replace(/\s+/g, " ")}»)`);
  }
  ok(usoFlecha > 0, `las vistas ocultas se alcanzaron con la flecha (${usoFlecha} pulsaciones)`);
  await clic("#panel-optimizacion"); await foto("03-flujo-optimizacion.png");

  // 3) Panel ancho (vistas laterales ocultas).
  await vp(1440); await abrir();
  await ev(`document.querySelector('[aria-label="Ocultar las vistas del compilador (Ctrl+Alt+B)"]')?.click()`); await esperar(500);
  await ev(`document.querySelector('[aria-label*="Ocultar la barra lateral"],[aria-label*="Ocultar el explorador"]')?.click()`); await esperar(500);
  e = await estable();
  if (e.flechas !== (e.visibles.length < 12)) {
    // Tras ocultar dos paneles el diseño puede tardar en asentarse: se mide otra vez.
    await esperar(2000); const antes = e; e = await estable();
    console.error("medición repetida en panel ancho:", JSON.stringify({ antes, despues: e }));
  }
  ok(e.flechas === (e.visibles.length < 12), `panel ancho 1440: flechas=${e.flechas} con ${e.visibles.length}/12 visibles`);
  await foto("05-panel-ancho-1440.png");

  // 4) Móvil: elegir una vista no hace saltar la página y la pestaña entra completa.
  for (const v of ["bytecode", "traza", "problemas", "comparacion", "semantico"]) {
    await vp(390, 844, true); await ev("scrollTo(0,0)");
    await ev(`document.getElementById('panel-${v}').click()`); await esperar(500);
    e = await est();
    ok(e.visibles.includes(e.activa) && e.winY === 0 && e.docOver <= 0, `390px: ${e.activa} entra completa; la página no salta`);
  }
  await foto("04-movil-390.png");
  await vp(390, 844, true); await abrir(); await esperar(500);
  const lateral = await ev(`(()=>{const a=document.querySelector('aside[aria-label="Explorador"]');return a?a.getBoundingClientRect().width:0})()`);
  ok(lateral === 0, `primera visita 390px: el explorador empieza cerrado (ancho ${lateral})`);
  await foto("06-primera-visita-390.png");
  ok(errores.length === 0, `sin errores de consola (${errores.length})`);
} catch (err) {
  ok(false, "excepción: " + err.message);
}
process.exit(0);
