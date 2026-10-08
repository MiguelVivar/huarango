import { cpSync, existsSync, rmSync } from "node:fs";
import { join } from "node:path";

const origen = join(import.meta.dirname, "..", "node_modules", "monaco-editor", "min", "vs");
const destino = join(import.meta.dirname, "..", "public", "monaco", "vs");

if (existsSync(destino)) {
  rmSync(destino, { recursive: true });
}
cpSync(origen, destino, { recursive: true });
console.log(`Monaco copiado en ${destino}`);
