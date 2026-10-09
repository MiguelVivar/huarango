/*
 * Empaquetador ZIP mínimo (método «almacenado», sin compresión) para exportar el proyecto completo.
 * Los programas pesan pocos KB: comprimir no vale una dependencia. Formato: APPNOTE de PKWARE, sección 4.3.
 */

const TABLA = (() => {
  const tabla = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    tabla[n] = c >>> 0;
  }
  return tabla;
})();

export function crc32(datos: Uint8Array) {
  let c = 0xffffffff;
  for (const byte of datos) c = TABLA[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function fechaDos(fecha: Date) {
  const hora = (fecha.getHours() << 11) | (fecha.getMinutes() << 5) | (fecha.getSeconds() >> 1);
  const dia = ((fecha.getFullYear() - 1980) << 9) | ((fecha.getMonth() + 1) << 5) | fecha.getDate();
  return { hora, dia };
}

/** `entradas`: rutas con «/»; una ruta que termina en «/» es una carpeta vacía (contenido null). */
export function crearZip(entradas: { ruta: string; codigo: string | null }[], fecha = new Date()): Uint8Array {
  const texto = new TextEncoder();
  const { hora, dia } = fechaDos(fecha);
  const locales: Uint8Array[] = [];
  const centrales: Uint8Array[] = [];
  let desplazamiento = 0;

  for (const { ruta, codigo } of entradas) {
    const nombre = texto.encode(ruta);
    const datos = codigo === null ? new Uint8Array() : texto.encode(codigo);
    const crc = crc32(datos);
    // Bit 11: nombres en UTF-8, para que «año.hua» o «Lección» se lean bien al descomprimir.
    const banderas = 0x0800;

    const local = new Uint8Array(30 + nombre.length + datos.length);
    const l = new DataView(local.buffer);
    l.setUint32(0, 0x04034b50, true);
    l.setUint16(4, 20, true);
    l.setUint16(6, banderas, true);
    l.setUint16(8, 0, true);
    l.setUint16(10, hora, true);
    l.setUint16(12, dia, true);
    l.setUint32(14, crc, true);
    l.setUint32(18, datos.length, true);
    l.setUint32(22, datos.length, true);
    l.setUint16(26, nombre.length, true);
    l.setUint16(28, 0, true);
    local.set(nombre, 30);
    local.set(datos, 30 + nombre.length);
    locales.push(local);

    const central = new Uint8Array(46 + nombre.length);
    const c = new DataView(central.buffer);
    c.setUint32(0, 0x02014b50, true);
    c.setUint16(4, 20, true);
    c.setUint16(6, 20, true);
    c.setUint16(8, banderas, true);
    c.setUint16(10, 0, true);
    c.setUint16(12, hora, true);
    c.setUint16(14, dia, true);
    c.setUint32(16, crc, true);
    c.setUint32(20, datos.length, true);
    c.setUint32(24, datos.length, true);
    c.setUint16(28, nombre.length, true);
    c.setUint32(38, codigo === null ? 0x10 : 0, true);
    c.setUint32(42, desplazamiento, true);
    central.set(nombre, 46);
    centrales.push(central);

    desplazamiento += local.length;
  }

  const tamanoCentral = centrales.reduce((suma, c) => suma + c.length, 0);
  const fin = new Uint8Array(22);
  const f = new DataView(fin.buffer);
  f.setUint32(0, 0x06054b50, true);
  f.setUint16(8, entradas.length, true);
  f.setUint16(10, entradas.length, true);
  f.setUint32(12, tamanoCentral, true);
  f.setUint32(16, desplazamiento, true);

  const zip = new Uint8Array(desplazamiento + tamanoCentral + fin.length);
  let posicion = 0;
  for (const parte of [...locales, ...centrales, fin]) {
    zip.set(parte, posicion);
    posicion += parte.length;
  }
  return zip;
}
