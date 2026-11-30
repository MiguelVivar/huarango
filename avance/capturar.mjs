// Capturas reales del IDE para la presentación de avance (Edge headless contra Docker).
//   node avance/capturar.mjs <url> <carpeta-capturas>
// Escribe PNG a 1600×900 (escala 1.5) y capturas.json con lo que se comprobó en cada una.
import { spawn, execSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [base = "http://127.0.0.1:3200", salida = "."] = process.argv.slice(2);
mkdirSync(salida, { recursive: true });
const PUERTO = 9400 + Math.floor(Math.random() * 400);
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
// Perfil temporal de Edge fuera de la carpeta de salida (que puede estar en OneDrive).
const perfil = join(tmpdir(), `huarango-avance-${Date.now()}`);
const edge = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfil}`, "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const resultados = [];
const errores = [];
const ok = (c, m) => resultados.push([m, !!c]);
process.on("exit", () => {
  const fallas = resultados.filter((r) => !r[1]);
  console.log(JSON.stringify({ total: resultados.length, ok: resultados.length - fallas.length, fallas, errores_consola: errores, resultados }, null, 1));
  try { execSync(`taskkill /PID ${edge.pid} /T /F`, { stdio: "ignore" }); } catch {}
  try { rmSync(perfil, { recursive: true, force: true, maxRetries: 5 }); } catch {}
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



const fotos = [];
const vp = async () => { await cdp("Emulation.setDeviceMetricsOverride", { width: 1600, height: 900, deviceScaleFactor: 1.5, mobile: false }); await esperar(500); };
// Rectángulos (px CSS) para recortar en la presentación sin rehacer la captura.
const RECTS = `(()=>{const q=(s)=>document.querySelector(s);const R=(r)=>r&&{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)};
  const panel=q('[aria-label="Panel"]')?.getBoundingClientRect(); const ed=q('.monaco-editor')?.getBoundingClientRect();
  let centro=null; if(panel){const top=ed&&ed.width>50?Math.max(0,ed.top-58):panel.top; centro={x:Math.round(panel.x),y:Math.round(top),w:Math.round(panel.width),h:Math.round(panel.bottom-top)};}
  return {panel:R(panel),centro}})()`;
const foto = async (nombre, descripcion, extra = {}) => {
  extra = { recortes: await ev(RECTS), escala: 1.5, ...extra };
  const { data } = await cdp("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(salida, nombre), Buffer.from(data, "base64"));
  fotos.push({ archivo: nombre, descripcion, ...extra });
};
const abrirEditor = async () => {
  await cdp("Page.navigate", { url: base + "/editor" }); await esperar(1200);
  await ev(`localStorage.clear()`); await cdp("Page.reload"); await esperar(3000);
  await ev(`document.fonts.ready.then(()=>1)`);
};
// Abre un ejemplo desde la vista Ejemplos, lo ejecuta y elige una vista del panel.
const ejemplo = async (titulo, vista, maximizar = false) => {
  await abrirEditor();
  const r = await ev(`(async()=>{
    const ir=[...document.querySelectorAll('button,a')].find(b=>(b.getAttribute('aria-label')||b.title||'').startsWith('Ejemplos'));
    if(!document.querySelector('aside[aria-label=Ejemplos]')) ir?.click();
    await new Promise(r=>setTimeout(r,400));
    const item=[...document.querySelectorAll('aside[aria-label=Ejemplos] button, aside[aria-label=Ejemplos] a')].find(b=>b.innerText.trim().toLowerCase().startsWith(${JSON.stringify(titulo.toLowerCase())}));
    if(!item) return 'sin-item';
    item.click(); await new Promise(r=>setTimeout(r,700));
    [...document.querySelectorAll('button')].find(b=>/Ctrl\\+Enter/.test(b.textContent)).click();
    await new Promise(r=>setTimeout(r,2500));
    return 'ok';
  })()`);
  ok(r === "ok", `«${titulo}» abierto y ejecutado`);
  await ev(`document.getElementById('panel-${vista}').click()`); await esperar(500);
  if (maximizar) { await ev(`document.querySelector('[aria-label="Maximizar el panel"]').click()`); await esperar(700); }
  await ev(`document.activeElement?.blur()`); await esperar(200);
  return ev(`document.getElementById('panel-contenido').innerText`);
};
const contiene = (texto, ...partes) => partes.every((p) => texto.includes(p));

try {
  await vp();
  let txt = await ejemplo("Proyecto MVC: sistema de notas", "terminal");
  ok(contiene(txt, "Cristian Gutierrez", "Angielina Soto", "Hay alumnos que necesitan reforzamiento"), "MVC: la terminal muestra el reporte");
  await foto("a01-mvc-terminal.png", "Proyecto MVC ejecutado: código por capas y reporte en la terminal");
  await ev(`document.getElementById('panel-registros').click()`); await esperar(500);
  txt = await ev(`document.getElementById('panel-contenido').innerText`);
  ok(contiene(txt, "Cristian Gutierrez", "Mario Muñoz", "Juan Diego Pachas", "Angielina Soto", "Miguel Vivar"), "MVC: Registros con los cinco integrantes");
  await foto("a02-mvc-registros.png", "Panel Registros: los cinco integrantes registrados por la Vista");

  txt = await ejemplo("Todos los errores, fase por fase", "problemas");
  ok(/l[ée]xico/i.test(txt), "Errores: primera fase léxica en Problemas");
  await foto("a03-errores-problemas.png", "Todos los errores: el primero es léxico; al corregirlo aparece el de la fase siguiente");

  txt = await ejemplo("Código muerto en cadena", "optimizacion", true);
  ok(/26/.test(txt) && /2/.test(txt), "Código muerto: vista Optimización con 26 → 2");
  await foto("a04-muerto-optimizacion.png", "Optimización por técnica: código muerto en cadena e inalcanzable (26 → 2 cuádruplas)");

  txt = await ejemplo("Python Bytecode paso a paso", "bytecode", true);
  ok(/while etiqueta != 'FIN'/.test(txt) || /LOAD|STORE|RESUME/.test(txt), "Bytecode: despachador o instrucciones dis");
  await foto("a05-bytecode.png", "Python Bytecode generado desde las cuádruplas optimizadas (factorial de 5)");

  txt = await ejemplo("Proyecto integrador: todo junto", "comparacion", true);
  ok(/Mismo resultado observable en las cuatro ejecuciones/.test(txt), "Integrador: comparación con el mismo resultado en las cuatro ejecuciones");
  await foto("a06-integrador-comparacion.png", "Comparación: intérprete, IR original, IR optimizada y bytecode imprimen lo mismo");

  // Barra de vistas con flechas, tras recorrerla hasta el final.
  await abrirEditor();
  await ev(`document.getElementById('panel-terminal').click()`); await esperar(400);
  for (let k = 0; k < 6; k++) {
    const hay = await ev(`!!document.querySelector('button[aria-label="Ver más vistas"]:not([disabled])')`);
    if (!hay) break;
    await ev(`document.querySelector('button[aria-label="Ver más vistas"]').click()`); await esperar(500);
  }
  const barra = await ev(`(()=>{const t=document.querySelector('[aria-label="Vistas del panel"]');const r=t.parentElement.getBoundingClientRect();
    return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),
      flechas:!!document.querySelector('button[aria-label="Ver más vistas"]'), lalr:t.textContent.includes('Traza LALR')}})()`);
  ok(barra.flechas && barra.lalr, "Flechas visibles y fila recorrida hasta Traza LALR");
  await foto("a07-flechas.png", "Barra de vistas del panel con flechas ‹ › recorrida hasta el final", { barra });

  await cdp("Page.navigate", { url: base + "/ejemplos" }); await esperar(3000);
  await ev(`[...document.querySelectorAll('ul[aria-label=Ejemplos] button')].find(b=>/Proyecto MVC/i.test(b.innerText)).click()`); await esperar(2500);
  ok(await ev(`document.body.innerText.includes('Miguel Vivar')`), "Galería: vista previa del MVC con su salida real");
  const tarjetas = await ev(`document.querySelectorAll('ul[aria-label=Ejemplos] button').length`);
  await foto("a08-galeria.png", `Galería de ejemplos (${tarjetas} programas) con la vista previa del Proyecto MVC`, { tarjetas });

  ok(errores.length === 0, `sin errores de consola (${errores.length}) ${errores.slice(0, 2).join(" | ")}`);
} catch (err) { ok(false, "excepción: " + err.message); }
writeFileSync(join(salida, "capturas.json"), JSON.stringify({ base, fecha: new Date().toISOString(), fotos, comprobaciones: resultados }, null, 1));
process.exit(0);
