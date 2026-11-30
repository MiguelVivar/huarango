// Prueba de los ejemplos 14–20 en Edge headless: galería /ejemplos y cada ejemplo abierto y ejecutado en el IDE.
//   node ejemplos_ide.mjs <url> <carpeta-capturas>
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


const NUEVOS = [
  ["Proyecto MVC: sistema de notas", { exito: true, primera: "Hay alumnos que necesitan reforzamiento", vista: "registros" }],
  ["Proyecto integrador: todo junto", { exito: true, primera: "Miguel Vivar", vista: "comparacion" }],
  ["Todos los errores, fase por fase", { exito: false, fase: "Léxico", vista: "problemas" }],
  ["Temporales y cuádruplas", { exito: true, primera: "1", vista: "intermedio" }],
  ["Código muerto en cadena", { exito: true, primera: "final", vista: "optimizacion" }],
  ["Python Bytecode paso a paso", { exito: true, primera: "120", vista: "bytecode" }],
  ["Advertencias semánticas", { exito: true, primera: "17", vista: "semantico" }],
];
const vp = async (w, h = 900, mobile = false) => { await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile }); await esperar(500); };
const foto = async (nombre) => { const { data } = await cdp("Page.captureScreenshot", { format: "png" }); writeFileSync(join(salida, nombre), Buffer.from(data, "base64")); };
try {
  // Galería /ejemplos: tarjetas nuevas presentes y su vista previa ejecuta el programa real.
  await vp(1440);
  await cdp("Page.navigate", { url: base + "/ejemplos" }); await esperar(3000);
  const titulos = await ev(`[...document.querySelectorAll('ul[aria-label=Ejemplos] button')].map(b=>b.innerText.split('\\n')[0].trim())`);
  ok(titulos.length === 21, `la galería muestra ${titulos.length} ejemplos`);
  for (const [t] of NUEVOS) ok(titulos.some((x) => x.toLowerCase() === t.toLowerCase()), `galería: tarjeta «${t}»`);
  await ev(`[...document.querySelectorAll('ul[aria-label=Ejemplos] button')].find(b=>/todo junto/i.test(b.innerText)).click()`);
  await esperar(2500);
  const previa = await ev(`document.body.innerText.includes('Angielina Soto') && document.body.innerText.includes('Hay alumnos por reforzar')`);
  ok(previa, "galería: la vista previa del integrador completo muestra su salida real");
  await foto("galeria-1440.png");
  await vp(390, 844, true); await esperar(500);
  ok((await ev(`document.documentElement.scrollWidth - document.documentElement.clientWidth`)) <= 0, "galería 390px sin desbordamiento horizontal");
  await foto("galeria-390.png");

  // IDE: abrir cada ejemplo desde la vista Ejemplos y ejecutarlo.
  await vp(1440);
  await cdp("Page.navigate", { url: base + "/editor" }); await esperar(1200);
  await ev(`localStorage.clear()`); await cdp("Page.reload"); await esperar(3000);
  let i = 0;
  for (const [titulo, esperado] of NUEVOS) {
    const peticion = await ev(`(async()=>{
      const ir=[...document.querySelectorAll('button,a')].find(b=>(b.getAttribute('aria-label')||b.title||'').startsWith('Ejemplos'));
      if(!document.querySelector('aside[aria-label=Ejemplos]')) ir?.click();
      await new Promise(r=>setTimeout(r,400));
      const item=[...document.querySelectorAll('aside[aria-label=Ejemplos] button, aside[aria-label=Ejemplos] a')].find(b=>b.innerText.trim().toLowerCase().startsWith(${JSON.stringify(titulo.toLowerCase())}));
      if(!item) return 'sin-item';
      item.click(); await new Promise(r=>setTimeout(r,700));
      const run=[...document.querySelectorAll('button')].find(b=>/Ctrl\\+Enter/.test(b.textContent));
      run.click(); await new Promise(r=>setTimeout(r,2500));
      return 'ok';
    })()`);
    ok(peticion === "ok", `IDE: «${titulo}» se abre desde Ejemplos (${peticion})`);
    await ev(`document.getElementById('panel-${esperado.vista}').click()`); await esperar(500);
    const estado = await ev(`(()=>{const p=document.getElementById('panel-contenido').innerText; const t=[...document.querySelectorAll('.view-line')].sort((a,b)=>parseFloat(a.style.top)-parseFloat(b.style.top)).map(l=>l.textContent).join('\\n');
      return {panel:p.slice(0,400), editor:t.slice(0,200)}})()`);
    if (esperado.exito) {
      await ev(`document.getElementById('panel-terminal').click()`); await esperar(300);
      const term = await ev(`document.getElementById('panel-contenido').innerText`);
      ok(term.includes(esperado.primera) && !/Ejecuta el programa/.test(estado.panel), `IDE: «${titulo}» ejecuta y su vista ${esperado.vista} tiene contenido («${estado.panel.slice(0, 50).replace(/\s+/g, " ")}»)`);
      await ev(`document.getElementById('panel-${esperado.vista}').click()`); await esperar(400);
    } else {
      ok(estado.panel.toLowerCase().includes(esperado.fase.toLowerCase()), `IDE: «${titulo}» marca el error de fase ${esperado.fase} («${estado.panel.slice(0, 80).replace(/\s+/g, " ")}»)`);
    }
    await foto(`ide-${++i}-${esperado.vista}.png`);
  }
  ok(errores.length === 0, `sin errores de consola (${errores.length}) ${errores.slice(0, 2).join(" | ")}`);
} catch (err) { ok(false, "excepción: " + err.message); }
process.exit(0);
