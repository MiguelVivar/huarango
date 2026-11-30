// Capturas reales del IDE de Huarango para el informe del 2.º parcial (Edge headless por CDP, escala 2).
//
//   node capturar.mjs <repo> <salida> [http://127.0.0.1:3100]
//
// Cada escenario abre un ejemplo, pulsa Ejecutar, lee la respuesta real de /api/ejecutar y comprueba
// lo esperado (salida, etapa, número de cuádruplas, errores) antes de fotografiar. Falla si algo no cuadra
// o si hubo errores de consola. Escribe <salida>/capturas/*.png y <salida>/capturas.json.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [repo, salida, base = "http://127.0.0.1:3100"] = process.argv.slice(2);
if (!repo || !salida) throw new Error("Uso: node capturar.mjs REPO SALIDA [URL]");
const carpeta = join(salida, "capturas");
mkdirSync(carpeta, { recursive: true });
const PUERTO = Number(process.env.PUERTO_CDP ?? 9473);
const ANCHO = 1100;
const ALTO = 800;
const EDGE = process.env.EDGE ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const perfil = join(process.env.TMPDIR ?? salida, `huarango2p-perfil-${Date.now()}`);
const navegador = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfil}`,
  "--no-first-run", "--hide-scrollbars", `--window-size=${ANCHO},${ALTO}`, "about:blank"], { stdio: "ignore" });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const errores = [];
const imagenes = [];
const comprobar = (condicion, mensaje) => { if (!condicion) throw new Error(mensaje); };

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
  const tamano = async (alto = ALTO) => cdp("Emulation.setDeviceMetricsOverride", { width: ANCHO, height: alto, deviceScaleFactor: 2, mobile: false });
  await tamano();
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
    await esperar(300);
  };
  const boton = (texto) => `[...document.querySelectorAll("button")].find((b) => b.getBoundingClientRect().height > 0 && (b.getAttribute("aria-label") === ${JSON.stringify(texto)} || b.textContent.trim().toLocaleUpperCase("es").startsWith(${JSON.stringify(texto.toLocaleUpperCase("es"))})))`;
  const foto = async (nombre, descripcion, caja = null) => {
    await cdp("Page.bringToFront");
    await ev("document.activeElement && document.activeElement.blur && document.activeElement.blur()");
    await esperar(400);
    const params = { format: "png" };
    if (caja) params.clip = { ...caja, scale: 1 };
    const r = await cdp("Page.captureScreenshot", params);
    const datos = Buffer.from(r.data, "base64");
    writeFileSync(join(carpeta, `${nombre}.png`), datos);
    imagenes.push({ archivo: `${nombre}.png`, descripcion, sha256: createHash("sha256").update(datos).digest("hex"),
      rectangulo_css: caja, url: await ev("location.href") });
  };
  const ir = async (destino) => {
    await cdp("Page.bringToFront");
    await cdp("Page.navigate", { url: destino });
    for (let n = 0; n < 80; n++) { if ((await ev("document.readyState")) === "complete") break; await esperar(100); }
    for (let n = 0; n < 150; n++) { if (await ev(`!!document.querySelector(".monaco-editor .view-lines .view-line")`)) break; await esperar(100); }
    await esperar(1200);
    // Las vistas del compilador (árbol, flujo) ocupan la derecha y estrechan el panel: se ocultan.
    const visible = `!!document.querySelector('[aria-label="Ocultar las vistas del compilador (Ctrl+Alt+B)"]')`;
    if (await ev(visible)) {
      await ev(`document.querySelector('[aria-label="Ocultar las vistas del compilador (Ctrl+Alt+B)"]').click()`);
      await esperar(700);
      comprobar(!(await ev(visible)), "no se pudieron ocultar las vistas del compilador");
    }
    // El explorador también se oculta: así el editor y el panel usan todo el ancho de la captura.
    const explorador = `[...document.querySelectorAll("*")].some((e) => e.children.length === 0 && e.textContent.trim() === "Explorador" && e.getBoundingClientRect().width > 0)`;
    if (await ev(explorador)) {
      await ev(`document.querySelector('[aria-label="Mostrar u ocultar la barra lateral"]').click()`);
      await esperar(600);
      comprobar(!(await ev(explorador)), "no se pudo ocultar el explorador");
    }
  };
  const ejecutar = async () => {
    const antes = peticiones.length;
    await clic(`[...document.querySelectorAll("button")].find((b) => b.getBoundingClientRect().height > 0 && (b.title ?? "").startsWith("Ejecutar ") && b.title.includes("Ctrl+Enter"))`);
    for (let n = 0; n < 100 && peticiones.length === antes; n++) await esperar(100);
    comprobar(peticiones.length > antes, "No se envió el código al backend");
    const peticion = peticiones.at(-1);
    let respuesta;
    for (let n = 0; n < 100 && !respuesta; n++) {
      try { respuesta = JSON.parse((await cdp("Network.getResponseBody", { requestId: peticion.id })).body); } catch { await esperar(100); }
    }
    comprobar(respuesta, "Sin respuesta del backend");
    await esperar(900);
    return { codigo: JSON.parse(peticion.postData).codigo, respuesta };
  };
  const panel = async (nombre, esperado = null) => {
    const b = await rect(boton(nombre));
    comprobar(b && b.width > 0 && b.x + b.width <= ANCHO, `Pestaña fuera de la vista: ${nombre}`);
    await ev(`${boton(nombre)}.click()`);
    await esperar(800);
    if (esperado) {
      comprobar(await ev(`document.body.innerText.toLocaleLowerCase("es").includes(${JSON.stringify(esperado.toLocaleLowerCase("es"))})`), `${nombre}: no aparece «${esperado}»`);
    }
  };
  const maximizado = async (si) => {
    const max = await ev(`!!${boton("Maximizar el panel")}`);
    if (si && max) await clic(boton("Maximizar el panel"));
    if (!si && !max) await clic(`[...document.querySelectorAll("button")].find((b) => /Restaurar el panel|Restaurar/.test(b.getAttribute("aria-label") ?? ""))`);
    await esperar(600);
  };
  const desplegar = async (texto) => {
    await ev(`[...document.querySelectorAll("details")].forEach((d) => { d.open = d.querySelector("summary").textContent.includes(${JSON.stringify(texto)}); })`);
    await esperar(400);
  };
  return { cdp, ev, foto, ir, ejecutar, panel, maximizado, tamano, desplegar, rect };
}

const resultado = { base, escenarios: [] };
try {
  for (let n = 0; n < 100; n++) { try { await fetch(`http://127.0.0.1:${PUERTO}/json/version`); break; } catch { await esperar(100); } }
  const p = await pestana("about:blank");
  const ejemplo = (archivo) => readFileSync(join(repo, "ejemplos", archivo), "utf8").replace(/\r\n/g, "\n");

  const caso = async (id, archivo, comprobaciones) => {
    await p.ir(`${base}/editor?ejemplo=${id}`);
    const { codigo, respuesta } = await p.ejecutar();
    const sinVacias = (t) => t.split("\n").filter((l) => l.trim()).join("\n");
    comprobar(sinVacias(codigo) === sinVacias(ejemplo(archivo)), `${id}: el editor no tiene el contenido de ${archivo}`);
    comprobaciones(respuesta);
    resultado.escenarios.push({ id, archivo, exito: respuesta.exito, etapa: respuesta.etapa, salida: respuesta.salida,
      diagnosticos: respuesta.diagnosticos.length,
      cuadruplas: respuesta.intermedio?.cuadruplas.length ?? null, optimizadas: respuesta.optimizacion?.cuadruplas.length ?? null });
    return respuesta;
  };

  // Programa oficial de la guía
  await caso("integrador", "01-aprobado.hua", (r) => {
    comprobar(r.exito && r.salida.join() === "APROBADO", "consigna: salida");
    comprobar(r.intermedio.cuadruplas.length === 23 && r.optimizacion.cuadruplas.length === 8, "consigna: 23 → 8");
    comprobar(r.comparacion.iguales, "consigna: comparación");
  });
  await p.maximizado(false); await p.panel("Terminal", "terminó bien");
  await p.foto("c01_consigna_editor_terminal", "Programa oficial en el editor y su salida en la terminal");
  await p.maximizado(true);
  await p.panel("Semántico", "Tabla de símbolos"); await p.foto("c02_consigna_semantico", "Etapa 1: tabla de símbolos y AST anotado de la consigna");
  await p.panel("Código intermedio", "Código de tres direcciones"); await p.foto("c03_consigna_intermedio", "Etapa 2: TAC y cuádruplas de la consigna");
  await p.panel("Optimización", "Cuádruplas optimizadas"); await p.desplegar("B. Propagación");
  await p.foto("c04_consigna_optimizacion", "Etapa 3: propagación de constantes en la consigna");
  await p.desplegar("D. Eliminación de código muerto");
  await p.foto("c04b_consigna_codigo_muerto", "Etapa 3: código muerto en la consigna");
  await p.panel("Comparación", "Porcentaje de reducción ="); await p.foto("c05_consigna_comparacion", "Etapa 4: tabla comparativa y ejecuciones");
  await p.panel("Bytecode", "dis.dis(objeto_codigo)"); await p.foto("c06_consigna_bytecode", "Etapa 5: código Python y dis.dis");

  // Prueba 1
  await caso("prueba-aritmetica", "09-aritmetica-asignaciones.hua", (r) => {
    comprobar(r.exito && r.salida.join() === "62,15.5,15,2,225,-18", `prueba 1: salida ${r.salida}`);
  });
  await p.maximizado(false); await p.panel("Terminal", "terminó bien");
  await p.foto("c07_p1_editor_terminal", "Prueba 1: operaciones aritméticas y asignaciones");
  await p.maximizado(true); await p.panel("Código intermedio", "Código de tres direcciones");
  await p.foto("c08_p1_intermedio", "Prueba 1: cuádruplas de las operaciones aritméticas");

  // Prueba 2
  await caso("prueba-si-sino", "10-si-sino.hua", (r) => {
    comprobar(r.exito && r.salida.join() === "APROBADO,DESAPROBADO", `prueba 2: salida ${r.salida}`);
  });
  await p.maximizado(false); await p.panel("Terminal", "terminó bien");
  await p.foto("c09_p2_editor_terminal", "Prueba 2: SI-SINO con dos alumnos");
  await p.maximizado(true); await p.panel("Código intermedio", "Código de tres direcciones");
  await p.foto("c10_p2_intermedio", "Prueba 2: etiquetas y saltos del SI-SINO");

  // Prueba 3
  await caso("prueba-constantes", "11-plegado-propagacion.hua", (r) => {
    comprobar(r.exito && r.optimizacion.resumen.plegadas > 0 && r.optimizacion.resumen.propagaciones > 0, "prueba 3: técnicas");
  });
  await p.maximizado(true); await p.panel("Optimización", "Cuádruplas optimizadas"); await p.desplegar("A. Plegado");
  await p.foto("c11_p3_plegado", "Prueba 3: plegado de constantes");
  await p.desplegar("B. Propagación");
  await p.foto("c12_p3_propagacion", "Prueba 3: propagación de constantes");
  await p.panel("Comparación", "Porcentaje de reducción ="); await p.foto("c13_p3_comparacion", "Prueba 3: comparación");

  // Prueba 4
  await caso("prueba-codigo-muerto", "12-codigo-muerto.hua", (r) => {
    comprobar(r.exito && r.salida.join() === "1,2,3", `prueba 4: salida ${r.salida}`);
    comprobar(r.comparacion.iguales, "prueba 4: comparación");
  });
  await p.maximizado(true); await p.panel("Optimización", "Cuádruplas optimizadas"); await p.desplegar("C. Simplificación");
  await p.foto("c14_p4_algebraica", "Prueba 4: simplificación algebraica");
  await p.desplegar("D. Eliminación de código muerto");
  await p.foto("c15_p4_codigo_muerto", "Prueba 4: eliminación de código muerto");
  await p.desplegar("E.1");
  await p.foto("c16_p4_inalcanzable", "Prueba 4: código inalcanzable");
  await p.panel("Comparación", "Porcentaje de reducción ="); await p.foto("c17_p4_comparacion", "Prueba 4 y comparación de ejecuciones");

  // Prueba 5
  await caso("prueba-semantica", "13-errores-semanticos.hua", (r) => {
    comprobar(!r.exito && r.etapa === "semantico" && r.diagnosticos.length === 7, "prueba 5: siete errores semánticos");
    comprobar(r.intermedio === null && r.bytecode === null, "prueba 5: no debe generar TAC ni bytecode");
  });
  await p.maximizado(false); await p.panel("Problemas");
  await p.foto("c18_p5_editor_problemas", "Prueba 5: errores semánticos subrayados en el editor");
  await p.maximizado(true); await p.panel("Semántico", "Tabla de símbolos");
  await p.foto("c19_p5_semantico", "Prueba 5: errores, advertencias y tabla de símbolos");

  comprobar(errores.length === 0, `Errores de consola: ${errores.join(" | ")}`);
  resultado.imagenes = imagenes;
  resultado.errores_consola = errores;
  writeFileSync(join(salida, "capturas.json"), JSON.stringify(resultado, null, 2));
  console.log(`capturas: ${imagenes.length}`);
} finally {
  navegador.kill();
}
