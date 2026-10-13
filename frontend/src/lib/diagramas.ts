export type NodoAST = {
  tipo: string;
  linea: number;
  columna: number;
  [campo: string]: unknown;
};

const ES_NODO = (v: unknown): v is NodoAST => typeof v === "object" && v !== null && "tipo" in v;

/* ---------- Texto de una expresión (para etiquetas del diagrama de flujo) ---------- */

const PRECEDENCIA: Record<string, number> = { "+": 1, "-": 1, "*": 2, "/": 2, "//": 2, "%": 2, "^": 4 };

export function textoDe(nodo: unknown): string {
  if (!ES_NODO(nodo)) return "";
  switch (nodo.tipo) {
    case "Numero":
      return String(nodo.valor);
    case "Cadena":
      return `"${nodo.valor}"`;
    case "Variable":
      return String(nodo.nombre);
    case "OperacionUnaria": {
      const interno = nodo.operando;
      const conParentesis = ES_NODO(interno) && interno.tipo === "OperacionBinaria";
      return conParentesis ? `${nodo.operador}(${textoDe(interno)})` : `${nodo.operador}${textoDe(interno)}`;
    }
    case "LlamadaFuncion":
      return `${nodo.nombre}(${(nodo.argumentos as unknown[]).map(textoDe).join(", ")})`;
    case "Comparacion":
      return `${textoDe(nodo.izquierda)} ${nodo.operador} ${textoDe(nodo.derecha)}`;
    case "OperacionBinaria": {
      // Solo pone paréntesis donde la precedencia o la asociatividad los exigen.
      const operador = String(nodo.operador);
      const propia = PRECEDENCIA[operador] ?? 0;
      const lado = (hijo: unknown, derecho: boolean) => {
        if (!ES_NODO(hijo) || hijo.tipo !== "OperacionBinaria") return textoDe(hijo);
        const delHijo = PRECEDENCIA[String(hijo.operador)] ?? 0;
        const asociaDerecha = operador === "^";
        const necesita =
          delHijo < propia || (delHijo === propia && (asociaDerecha ? !derecho : derecho));
        return necesita ? `(${textoDe(hijo)})` : textoDe(hijo);
      };
      return `${lado(nodo.izquierda, false)} ${operador} ${lado(nodo.derecha, true)}`;
    }
    default:
      return nodo.tipo;
  }
}

/* ---------- Árbol de sintaxis abstracta ---------- */

export type Familia = "programa" | "control" | "sentencia" | "operador" | "hoja" | "lista";

/** Una fila de la tarjeta: un atributo del nodo (operador = "+") o un detalle suelto. */
export type Fila = { clave?: string; valor: string };

export type NodoVisual = {
  clave: string;
  etiqueta: string;
  filas: Fila[];
  familia: Familia;
  linea?: number;
  hijos: NodoVisual[];
  /** Nombre del atributo del padre que guarda este nodo (izquierda, condicion…), escrito sobre la arista. */
  rol?: string;
  /** Cuántos nodos quedan escondidos cuando la rama está plegada. */
  ocultos?: number;
};

const ATRIBUTOS = ["nombre", "operador", "valor"];
const ORDEN_HIJOS = ["variable", "condicion", "izquierda", "operando", "expresion", "derecha", "argumentos", "cuerpo", "cuerpo_si", "cuerpo_sino", "sentencias"];

export function familiaDe(tipo: string): Familia {
  if (tipo === "Programa") return "programa";
  if (tipo === "SentenciaSi" || tipo === "SentenciaMientras") return "control";
  if (tipo === "Asignacion" || tipo === "Imprimir" || tipo === "Registrar") return "sentencia";
  if (tipo === "OperacionBinaria" || tipo === "Comparacion" || tipo === "OperacionUnaria" || tipo === "LlamadaFuncion") return "operador";
  return "hoja";
}

function formatoAtributo(nodo: NodoAST, campo: string) {
  const valor = nodo[campo];
  return nodo.tipo === "Cadena" || campo === "operador" ? JSON.stringify(valor) : String(valor);
}

/** Cada nodo del AST es una tarjeta con su clase y sus atributos; cada atributo que guarda nodos es una arista. */
export function aVisual(nodo: NodoAST, clave = "r", rol?: string): NodoVisual {
  const filas: Fila[] = ATRIBUTOS.filter((campo) => campo in nodo).map((campo) => ({ clave: campo, valor: formatoAtributo(nodo, campo) }));
  const hijos: NodoVisual[] = [];
  for (const campo of ORDEN_HIJOS) {
    const valor = nodo[campo];
    if (valor === undefined || valor === null) continue;
    if (Array.isArray(valor)) {
      const lista = valor.filter(ES_NODO).map((h, i) => aVisual(h, `${clave}.${campo}${i}`));
      if (nodo.tipo === "Programa") {
        hijos.push(...lista);
      } else {
        const vacia = lista.length === 0 ? [{ valor: "vacío" }] : [];
        hijos.push({ clave: `${clave}.${campo}`, etiqueta: campo, filas: vacia, familia: "lista", hijos: lista });
      }
    } else if (ES_NODO(valor)) {
      hijos.push(aVisual(valor, `${clave}.${campo}`, campo));
    }
  }
  return { clave, etiqueta: nodo.tipo, filas, familia: familiaDe(nodo.tipo), linea: nodo.linea, hijos, rol };
}

export function contarNodos(n: NodoVisual): number {
  return 1 + n.hijos.reduce((suma, h) => suma + contarNodos(h), 0);
}

/** Copia del árbol sin los hijos de las ramas plegadas; cada rama plegada recuerda cuántos nodos esconde. */
export function plegar(n: NodoVisual, plegados: ReadonlySet<string>): NodoVisual {
  if (plegados.has(n.clave) && n.hijos.length > 0) return { ...n, hijos: [], ocultos: contarNodos(n) - 1 };
  return { ...n, hijos: n.hijos.map((h) => plegar(h, plegados)) };
}

/** Las ramas que se pliegan con «Contraer»: las sentencias del programa que tienen hijos. */
export function ramasPrincipales(raiz: NodoVisual): string[] {
  return raiz.hijos.filter((h) => h.hijos.length > 0).map((h) => h.clave);
}

/* ---------- Árbol de derivación (árbol sintáctico concreto) ---------- */

export type NodoDerivacion = {
  simbolo: string;
  terminal: boolean;
  valor: string | number | null;
  linea: number | null;
  regla: number | null;
  hijos: NodoDerivacion[];
};

/** Cada no terminal es un nodo celeste (fase sintáctica); cada terminal es una hoja con su lexema; ε va punteado. */
export function derivacionAVisual(nodo: NodoDerivacion, clave = "d"): NodoVisual {
  const familia: Familia = nodo.simbolo === "ε" ? "lista" : nodo.terminal ? "hoja" : clave === "d" ? "programa" : "operador";
  let detalle: string | undefined;
  if (nodo.terminal && nodo.valor !== null && String(nodo.valor) !== nodo.simbolo) {
    detalle = typeof nodo.valor === "string" ? JSON.stringify(nodo.valor) : String(nodo.valor);
  } else if (!nodo.terminal && nodo.regla !== null) {
    detalle = `R${nodo.regla}`;
  }
  return {
    clave,
    etiqueta: nodo.simbolo,
    filas: detalle ? [{ valor: detalle }] : [],
    familia,
    linea: nodo.linea ?? undefined,
    hijos: nodo.hijos.map((h, i) => derivacionAVisual(h, `${clave}.${i}`)),
  };
}

export type Colocado = NodoVisual & { x: number; y: number; ancho: number; alto: number; profundidad: number; padre?: Colocado };

export const ALTO_CABECERA = 28;
export const ALTO_FILA = 18;
const SEPARACION_X = 22;
const SEPARACION_Y = 64;

function textoFila(f: Fila) {
  return f.clave ? `${f.clave} = ${f.valor}` : f.valor;
}

export function anchoNodo(n: NodoVisual) {
  const letras = Math.max(n.etiqueta.length, ...n.filas.map((f) => Math.min(textoFila(f).length, 24)));
  return Math.max(76, Math.round(letras * 8.2 + 28));
}

export function altoNodo(n: NodoVisual) {
  return n.filas.length ? ALTO_CABECERA + n.filas.length * ALTO_FILA + 8 : ALTO_CABECERA + 4;
}

/**
 * Disposición en dos pasadas: se mide el ancho de cada subárbol y luego se centra cada padre sobre sus hijos.
 * Las tarjetas miden distinto según sus atributos: cada nivel toma la altura de su tarjeta más alta.
 */
export function colocarArbol(raiz: NodoVisual) {
  const colocados: Colocado[] = [];
  const anchos = new Map<NodoVisual, number>();
  const altosNivel: number[] = [];

  const medir = (n: NodoVisual, profundidad: number): number => {
    altosNivel[profundidad] = Math.max(altosNivel[profundidad] ?? 0, altoNodo(n));
    const propio = anchoNodo(n);
    const hijos = n.hijos.reduce((suma, h) => suma + medir(h, profundidad + 1), 0) + Math.max(0, n.hijos.length - 1) * SEPARACION_X;
    const total = Math.max(propio, hijos);
    anchos.set(n, total);
    return total;
  };

  const ancho = medir(raiz, 0);
  const yNivel = altosNivel.reduce<number[]>((ys, _, i) => [...ys, i === 0 ? 0 : ys[i - 1] + altosNivel[i - 1] + SEPARACION_Y], []);

  const colocar = (n: NodoVisual, izquierda: number, profundidad: number, padre?: Colocado) => {
    const total = anchos.get(n)!;
    const nodo: Colocado = { ...n, x: izquierda + total / 2, y: yNivel[profundidad], ancho: anchoNodo(n), alto: altoNodo(n), profundidad, padre };
    colocados.push(nodo);
    const anchoHijos = n.hijos.reduce((suma, h) => suma + anchos.get(h)!, 0) + Math.max(0, n.hijos.length - 1) * SEPARACION_X;
    let cursor = izquierda + (total - anchoHijos) / 2;
    for (const hijo of n.hijos) {
      colocar(hijo, cursor, profundidad + 1, nodo);
      cursor += anchos.get(hijo)! + SEPARACION_X;
    }
  };

  colocar(raiz, 0, 0);
  const ultimo = altosNivel.length - 1;
  return { nodos: colocados, ancho, alto: yNivel[ultimo] + altosNivel[ultimo] + 12 };
}

/* ---------- Diagrama de flujo ---------- */

export type Forma = "terminal" | "proceso" | "salida" | "decision";

export type PasoFlujo =
  | { tipo: "simple"; forma: Forma; texto: string; linea?: number }
  | { tipo: "si"; condicion: string; linea: number; entonces: PasoFlujo[]; sino: PasoFlujo[] | null }
  | { tipo: "mientras"; condicion: string; linea: number; cuerpo: PasoFlujo[] };

export function aFlujo(sentencias: unknown[]): PasoFlujo[] {
  return sentencias.filter(ES_NODO).map((s): PasoFlujo => {
    switch (s.tipo) {
      case "Asignacion":
        return { tipo: "simple", forma: "proceso", texto: `${textoDe(s.variable)} = ${textoDe(s.expresion)}`, linea: s.linea };
      case "Imprimir":
        return { tipo: "simple", forma: "salida", texto: `imprimir ${textoDe(s.expresion)}`, linea: s.linea };
      case "Registrar":
        return {
          tipo: "simple",
          forma: "salida",
          texto: `registrar(${(s.argumentos as unknown[]).map(textoDe).join(", ")})`,
          linea: s.linea,
        };
      case "SentenciaSi":
        return {
          tipo: "si",
          condicion: textoDe(s.condicion),
          linea: s.linea,
          entonces: aFlujo(s.cuerpo_si as unknown[]),
          sino: s.cuerpo_sino ? aFlujo(s.cuerpo_sino as unknown[]) : null,
        };
      case "SentenciaMientras":
        return { tipo: "mientras", condicion: textoDe(s.condicion), linea: s.linea, cuerpo: aFlujo(s.cuerpo as unknown[]) };
      default:
        return { tipo: "simple", forma: "proceso", texto: s.tipo, linea: s.linea };
    }
  });
}

export const FLUJO = {
  anchoCaja: 168,
  anchoMaximo: 460,
  anchoLetra: 8.1,
  altoCaja: 44,
  altoRombo: 64,
  separacion: 30,
  margenRama: 36,
  margenBucle: 34,
};

export type Figura =
  | { clase: "caja"; forma: Forma; x: number; y: number; ancho: number; alto: number; texto: string; letras: number; linea?: number }
  | { clase: "rombo"; x: number; y: number; ancho: number; alto: number; texto: string; letras: number; linea: number }
  | { clase: "linea"; puntos: [number, number][]; flecha?: boolean; etiqueta?: { x: number; y: number; texto: string } };

type Bloque = { figuras: Figura[]; ancho: number; alto: number; izquierda: number; derecha: number };

/** Coloca una secuencia de pasos centrada en x = 0, empezando en y = 0. Devuelve el ancho a cada lado. */
function colocarSecuencia(pasos: PasoFlujo[]): Bloque {
  const figuras: Figura[] = [];
  let y = 0;
  let izquierda = FLUJO.anchoCaja / 2;
  let derecha = FLUJO.anchoCaja / 2;

  pasos.forEach((paso, i) => {
    if (i > 0) {
      figuras.push({ clase: "linea", puntos: [[0, y], [0, y + FLUJO.separacion]], flecha: true });
      y += FLUJO.separacion;
    }
    const bloque = colocarPaso(paso);
    figuras.push(...trasladar(bloque.figuras, 0, y));
    izquierda = Math.max(izquierda, bloque.izquierda);
    derecha = Math.max(derecha, bloque.derecha);
    y += bloque.alto;
  });

  return { figuras, alto: y, ancho: izquierda + derecha, izquierda, derecha };
}

/** Ancho de una figura según su texto y cuántas letras caben; el rombo necesita más porque el texto va en su centro. */
export function medirFigura(texto: string, rombo = false) {
  const relleno = rombo ? 64 : 32;
  const factor = rombo ? 1.35 : 1;
  const deseado = (texto.length * FLUJO.anchoLetra + relleno) * factor;
  const ancho = Math.ceil(Math.min(FLUJO.anchoMaximo, Math.max(FLUJO.anchoCaja, deseado)));
  const letras = Math.max(4, Math.floor((ancho / factor - relleno) / FLUJO.anchoLetra + 0.001));
  return { ancho, letras };
}

function colocarPaso(paso: PasoFlujo): Bloque {
  if (paso.tipo === "simple") {
    const { ancho, letras } = medirFigura(paso.texto);
    const media = ancho / 2;
    return {
      figuras: [{ clase: "caja", forma: paso.forma, x: -media, y: 0, ancho, alto: FLUJO.altoCaja, texto: paso.texto, letras, linea: paso.linea }],
      alto: FLUJO.altoCaja,
      ancho,
      izquierda: media,
      derecha: media,
    };
  }

  const { ancho: anchoRombo, letras: letrasRombo } = medirFigura(paso.condicion, true);
  const media = anchoRombo / 2;

  if (paso.tipo === "si") {
    const rombo: Figura = { clase: "rombo", x: -media, y: 0, ancho: anchoRombo, alto: FLUJO.altoRombo, texto: paso.condicion, letras: letrasRombo, linea: paso.linea };
    const si = paso.entonces.length ? colocarSecuencia(paso.entonces) : null;
    const no = paso.sino?.length ? colocarSecuencia(paso.sino) : null;
    const yRamas = FLUJO.altoRombo + FLUJO.separacion;
    // Rama "sí" a la izquierda, "no" a la derecha; separadas lo suficiente para no tocarse.
    const xSi = -(media + FLUJO.margenRama + (si ? si.derecha : 0));
    const xNo = media + FLUJO.margenRama + (no ? no.izquierda : 0);
    const altoRamas = Math.max(si?.alto ?? 0, no?.alto ?? 0);
    const yUnion = yRamas + altoRamas + FLUJO.separacion;
    const figuras: Figura[] = [rombo];
    const centro = FLUJO.altoRombo / 2;

    figuras.push({
      clase: "linea",
      puntos: [[-media, centro], [xSi, centro], [xSi, si ? yRamas : yUnion]],
      flecha: !!si,
      etiqueta: { x: -media - 8, y: centro - 8, texto: "sí" },
    });
    if (si) {
      figuras.push(...trasladar(si.figuras, xSi, yRamas));
      figuras.push({ clase: "linea", puntos: [[xSi, yRamas + si.alto], [xSi, yUnion], [0, yUnion]], flecha: false });
    } else {
      figuras.push({ clase: "linea", puntos: [[xSi, yUnion], [0, yUnion]], flecha: false });
    }

    figuras.push({
      clase: "linea",
      puntos: [[media, centro], [xNo, centro], [xNo, no ? yRamas : yUnion]],
      flecha: !!no,
      etiqueta: { x: media + 8, y: centro - 8, texto: "no" },
    });
    if (no) {
      figuras.push(...trasladar(no.figuras, xNo, yRamas));
      figuras.push({ clase: "linea", puntos: [[xNo, yRamas + no.alto], [xNo, yUnion], [0, yUnion]], flecha: false });
    } else {
      figuras.push({ clase: "linea", puntos: [[xNo, yUnion], [0, yUnion]], flecha: false });
    }

    const izquierda = -xSi + (si ? si.izquierda : 0);
    const derecha = xNo + (no ? no.derecha : 0);
    return { figuras, alto: yUnion, ancho: izquierda + derecha, izquierda: Math.max(izquierda, media), derecha: Math.max(derecha, media) };
  }

  // MIENTRAS: rombo; "sí" baja al cuerpo y vuelve por la izquierda; "no" sale por la derecha y baja.
  const rombo: Figura = { clase: "rombo", x: -media, y: 0, ancho: anchoRombo, alto: FLUJO.altoRombo, texto: paso.condicion, letras: letrasRombo, linea: paso.linea };
  const cuerpo = paso.cuerpo.length ? colocarSecuencia(paso.cuerpo) : null;
  const yCuerpo = FLUJO.altoRombo + FLUJO.separacion;
  const finCuerpo = yCuerpo + (cuerpo?.alto ?? 0);
  const xRegreso = -(Math.max(cuerpo?.izquierda ?? media, media) + FLUJO.margenBucle);
  const xSalida = Math.max(cuerpo?.derecha ?? media, media) + FLUJO.margenBucle;
  const ySalida = finCuerpo + FLUJO.separacion;
  const centro = FLUJO.altoRombo / 2;
  const figuras: Figura[] = [rombo];

  if (cuerpo) {
    figuras.push({ clase: "linea", puntos: [[0, FLUJO.altoRombo], [0, yCuerpo]], flecha: true, etiqueta: { x: 8, y: FLUJO.altoRombo + 16, texto: "sí" } });
    figuras.push(...trasladar(cuerpo.figuras, 0, yCuerpo));
  }
  figuras.push({
    clase: "linea",
    puntos: [[0, cuerpo ? finCuerpo : FLUJO.altoRombo], [0, finCuerpo + FLUJO.separacion / 2], [xRegreso, finCuerpo + FLUJO.separacion / 2], [xRegreso, centro], [-media, centro]],
    flecha: true,
  });
  figuras.push({
    clase: "linea",
    puntos: [[media, centro], [xSalida, centro], [xSalida, ySalida], [0, ySalida]],
    flecha: false,
    etiqueta: { x: media + 8, y: centro - 8, texto: "no" },
  });

  return { figuras, alto: ySalida, ancho: -xRegreso + xSalida, izquierda: -xRegreso, derecha: xSalida };
}

function trasladar(figuras: Figura[], dx: number, dy: number): Figura[] {
  return figuras.map((f) => {
    if (f.clase === "linea") {
      return {
        ...f,
        puntos: f.puntos.map(([x, y]) => [x + dx, y + dy] as [number, number]),
        etiqueta: f.etiqueta ? { ...f.etiqueta, x: f.etiqueta.x + dx, y: f.etiqueta.y + dy } : undefined,
      };
    }
    return { ...f, x: f.x + dx, y: f.y + dy };
  });
}

export function colocarFlujo(programa: NodoAST) {
  const pasos: PasoFlujo[] = [
    { tipo: "simple", forma: "terminal", texto: "INICIO", linea: programa.linea },
    ...aFlujo(programa.sentencias as unknown[]),
    { tipo: "simple", forma: "terminal", texto: "FIN" },
  ];
  const bloque = colocarSecuencia(pasos);
  return { figuras: trasladar(bloque.figuras, bloque.izquierda, 0), ancho: bloque.ancho, alto: bloque.alto };
}
