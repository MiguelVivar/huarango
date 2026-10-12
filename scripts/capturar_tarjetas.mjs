// Fotografía cada tarjeta HTML de capturas_codigo.py con Edge headless (CDP), recortada exactamente a la tarjeta.
// Uso: node scripts/capturar_tarjetas.mjs <carpeta-html> <carpeta-png> [ruta-de-edge]
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [entrada, salida, edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'] = process.argv.slice(2);
if (!entrada || !salida) throw new Error('Uso: node capturar_tarjetas.mjs <html> <png> [edge]');
const perfil = mkdtempSync(join(tmpdir(), 'huarango-tarjetas-'));
const puerto = 9300 + Math.floor(Math.random() * 500);
const navegador = spawn(edge, ['--headless=new', `--remote-debugging-port=${puerto}`, `--user-data-dir=${perfil}`,
  '--no-first-run', '--disable-extensions', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const esperar = ms => new Promise(r => setTimeout(r, ms));
let ws;
try {
  let pestana;
  for (let n = 0; n < 80 && !pestana; n++) {
    try { pestana = (await (await fetch(`http://127.0.0.1:${puerto}/json`)).json()).find(t => t.type === 'page'); } catch {}
    if (!pestana) await esperar(250);
  }
  if (!pestana) throw new Error('Edge no abrió el puerto de depuración');
  ws = new WebSocket(pestana.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0;
  const pendientes = new Map();
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); pendientes.get(m.id)?.(m); pendientes.delete(m.id); });
  const cdp = (method, params = {}) => new Promise((ok, mal) => {
    const n = ++id;
    pendientes.set(n, m => (m.error ? mal(new Error(JSON.stringify(m.error))) : ok(m.result)));
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 2400, height: 1600, deviceScaleFactor: 2, mobile: false });
  const resultado = {};
  for (const archivo of readdirSync(entrada).filter(a => a.endsWith('.html')).sort()) {
    await cdp('Page.navigate', { url: pathToFileURL(resolve(entrada, archivo)).href });
    let caja;
    for (let n = 0; n < 50 && !caja; n++) {
      await esperar(80);
      const r = await cdp('Runtime.evaluate', { returnByValue: true, expression:
        `document.readyState==='complete'&&document.fonts.status==='loaded'&&(()=>{const b=document.querySelector('.t').getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height};})()` });
      caja = r.result.value || null;
    }
    if (!caja) throw new Error('No se encontró la tarjeta en ' + archivo);
    const foto = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { ...caja, scale: 1 } });
    const nombre = archivo.replace(/\.html$/, '.png');
    writeFileSync(join(salida, nombre), Buffer.from(foto.data, 'base64'));
    resultado[nombre] = { ancho_css: caja.width, alto_css: caja.height };
  }
  console.log(JSON.stringify(resultado));
} finally {
  ws?.close();
  const cerrado = new Promise(r => navegador.once('exit', r));
  spawn('taskkill', ['/PID', String(navegador.pid), '/T', '/F'], { stdio: 'ignore' });
  await Promise.race([cerrado, esperar(5000)]);
  // Los procesos hijos de Edge pueden tardar en soltar el perfil temporal; si queda, no afecta la captura.
  for (let intento = 0; intento < 10; intento++) {
    try { rmSync(perfil, { recursive: true, force: true }); break; } catch { await esperar(500); }
  }
}
