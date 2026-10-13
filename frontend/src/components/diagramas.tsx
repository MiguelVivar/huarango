"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import {
  ALTO_CABECERA,
  ALTO_FILA,
  aVisual,
  colocarArbol,
  colocarFlujo,
  derivacionAVisual,
  familiaDe,
  plegar,
  ramasPrincipales,
  type Colocado,
  type Familia,
  type Figura,
  type NodoAST,
  type NodoDerivacion,
  type NodoVisual,
} from "@/lib/diagramas";

const MARGEN = 28;

const COLOR_FAMILIA: Record<Familia, { fondo: string; texto: string; borde: string }> = {
  programa: { fondo: "#FF2D8F", texto: "#120E17", borde: "#FF2D8F" },
  control: { fondo: "#FF7A00", texto: "#120E17", borde: "#FF7A00" },
  sentencia: { fondo: "#2BF27A", texto: "#120E17", borde: "#2BF27A" },
  operador: { fondo: "#20C4FF", texto: "#120E17", borde: "#20C4FF" },
  hoja: { fondo: "#1C1622", texto: "#FBFAF6", borde: "#564E60" },
  lista: { fondo: "#120E17", texto: "#B9AFC4", borde: "#2E2638" },
};

export type VistaDiagrama = "arbol" | "texto" | "flujo" | "derivacion";

type Props = {
  arbol: NodoAST | null;
  /** El AST en texto indentado, como lo imprime print_ast (Sesión 6). */
  arbolTexto?: string | null;
  derivacion?: NodoDerivacion | null;
  vista: VistaDiagrama;
  alSaltar: (linea: number) => void;
  /** Por qué no hay árbol de derivación (por ejemplo, el programa es muy largo para trazarlo). */
  motivoSinDerivacion?: string | null;
};

function BotonZoom({ titulo, alPulsar, children }: { titulo: string; alPulsar: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      title={titulo}
      aria-label={titulo}
      onClick={alPulsar}
      className="min-w-8 bg-tinta px-2 py-0.5 font-codigo text-[0.75rem] text-papel transition-colors hover:bg-tinta-2 hover:text-amarillo"
    >
      {children}
    </button>
  );
}

/** Lienzo con zoom (botones, Ctrl+rueda) y desplazamiento (arrastre o barras). */
type PropsLienzo = {
  ancho: number;
  alto: number;
  etiqueta: string;
  acciones?: ReactNode;
  /** Ajusta el zoom solo al montar: plegar una rama no debe mover la vista. */
  ajusteFijo?: boolean;
  /** Zoom mínimo al abrir: por debajo, el texto de las tarjetas deja de leerse. */
  minimoInicial?: number;
  /** x de la raíz: si el diagrama no cabe, se abre centrado en ella y no en su borde izquierdo. */
  centroX?: number;
  children: ReactNode;
};

function Lienzo({ ancho, alto, etiqueta, acciones, ajusteFijo = false, minimoInicial = 0.6, centroX, children }: PropsLienzo) {
  const [escala, setEscala] = useState(1);
  const marco = useRef<HTMLDivElement>(null);
  const arrastre = useRef<{ x: number; y: number; izq: number; arr: number } | null>(null);
  const limitar = (v: number) => Math.min(2.5, Math.max(0.3, Math.round(v * 100) / 100));
  const ajustar = (minimo = 0.3) => {
    const caja = marco.current?.getBoundingClientRect();
    if (!caja || caja.width === 0) return;
    const encaje = Math.min((caja.width - 16) / (ancho + MARGEN * 2), (caja.height - 16) / (alto + MARGEN * 2), 1.2);
    const nueva = limitar(Math.max(minimo, encaje));
    setEscala(nueva);
    if (centroX === undefined) return;
    window.setTimeout(() => {
      const m = marco.current;
      if (m) m.scrollLeft = (centroX + MARGEN) * nueva - m.clientWidth / 2;
    }, 30);
  };

  // Cada diagrama nuevo se muestra completo si cabe legible; si no, a un tamaño mínimo de lectura con desplazamiento.
  // Al entrar o salir de pantalla completa cambia mucho el espacio: se vuelve a ajustar.
  useEffect(() => {
    const cambio = () => window.requestAnimationFrame(() => ajustar(minimoInicial));
    document.addEventListener("fullscreenchange", cambio);
    return () => document.removeEventListener("fullscreenchange", cambio);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minimoInicial]);

  const claveAjuste = ajusteFijo ? "fijo" : `${ancho}x${alto}`;
  useEffect(() => {
    const marcoAnimacion = window.requestAnimationFrame(() => ajustar(minimoInicial));
    return () => window.cancelAnimationFrame(marcoAnimacion);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claveAjuste]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {/* Barra propia sobre el lienzo: superpuesta tapaba la raíz del árbol en paneles angostos. */}
      <div className="flex shrink-0 justify-end gap-px border-b border-tinta-3 bg-tinta-3">
        {acciones}
        {acciones && <span aria-hidden className="flex-1 bg-tinta" />}
        <BotonZoom titulo="Alejar" alPulsar={() => setEscala((e) => limitar(e - 0.15))}>
          −
        </BotonZoom>
        <BotonZoom titulo="Tamaño real" alPulsar={() => setEscala(1)}>
          {`${Math.round(escala * 100)}%`}
        </BotonZoom>
        <BotonZoom titulo="Acercar" alPulsar={() => setEscala((e) => limitar(e + 0.15))}>
          +
        </BotonZoom>
        <BotonZoom titulo="Ajustar a la vista" alPulsar={() => ajustar()}>
          Ajustar
        </BotonZoom>
      </div>
      <div
        ref={marco}
        role="img"
        aria-label={etiqueta}
        className="min-h-0 flex-1 cursor-grab overflow-auto active:cursor-grabbing"
        onWheel={(e) => {
          if (!e.ctrlKey) return;
          e.preventDefault();
          setEscala((v) => limitar(v - e.deltaY * 0.0015));
        }}
        onPointerDown={(e) => {
          if ((e.target as Element).closest("[data-saltable]")) return;
          const m = marco.current!;
          arrastre.current = { x: e.clientX, y: e.clientY, izq: m.scrollLeft, arr: m.scrollTop };
          m.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const a = arrastre.current;
          if (!a || !marco.current) return;
          marco.current.scrollLeft = a.izq - (e.clientX - a.x);
          marco.current.scrollTop = a.arr - (e.clientY - a.y);
        }}
        onPointerUp={() => {
          arrastre.current = null;
        }}
      >
        <svg
          width={(ancho + MARGEN * 2) * escala}
          height={(alto + MARGEN * 2) * escala}
          viewBox={`${-MARGEN} ${-MARGEN} ${ancho + MARGEN * 2} ${alto + MARGEN * 2}`}
          className="block select-none"
          style={{ fontFamily: "var(--font-atkinson-mono), Consolas, monospace" }}
        >
          <defs>
            <marker id="punta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 10 5 0 10z" fill="#B9AFC4" />
            </marker>
          </defs>
          {children}
        </svg>
      </div>
    </div>
  );
}

function recortar(texto: string, maximo: number) {
  return texto.length > maximo ? texto.slice(0, maximo - 1) + "…" : texto;
}

function Saltable({ linea, alSaltar, titulo, children }: { linea?: number; alSaltar: (l: number) => void; titulo: string; children: ReactNode }) {
  if (!linea) return <g>{children}</g>;
  return (
    <g
      data-saltable
      role="button"
      tabIndex={0}
      aria-label={`${titulo}, línea ${linea}. Ir a la línea en el editor`}
      className="cursor-pointer outline-none [&:focus-visible>*:first-child]:stroke-amarillo [&:hover>*:first-child]:stroke-amarillo"
      onClick={() => alSaltar(linea)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          alSaltar(linea);
        }
      }}
    >
      <title>{`${titulo} · línea ${linea} (clic para ir)`}</title>
      {children}
    </g>
  );
}

const idsArbol = new WeakMap<NodoAST, number>();
let siguienteId = 0;
function idDe(arbol: NodoAST) {
  if (!idsArbol.has(arbol)) idsArbol.set(arbol, ++siguienteId);
  return idsArbol.get(arbol)!;
}

function VistaArbol({ arbol, alSaltar }: { arbol: NodoAST; alSaltar: (l: number) => void }) {
  const raiz = useMemo(() => aVisual(arbol), [arbol]);
  // Cada ejecución vuelve a montar el árbol: se despliega entero, se ajusta a la vista y se anima otra vez.
  return <VistaNodos key={idDe(arbol)} raiz={raiz} nombre="Árbol de sintaxis abstracta" alSaltar={alSaltar} plegable />;
}

function VistaDerivacion({ derivacion, alSaltar }: { derivacion: NodoDerivacion; alSaltar: (l: number) => void }) {
  const raiz = useMemo(() => derivacionAVisual(derivacion), [derivacion]);
  return <VistaNodos raiz={raiz} nombre="Árbol de derivación" alSaltar={alSaltar} />;
}

function Arista({ n }: { n: Colocado & { padre: Colocado } }) {
  const p = n.padre;
  const inicio = p.y + p.alto;
  const medio = inicio + (n.y - inicio) / 2;
  const anchoRol = n.rol ? n.rol.length * 7.2 + 12 : 0;
  return (
    <g className="ast-arista">
      <path d={`M${p.x} ${inicio} V${medio} H${n.x} V${n.y}`} fill="none" stroke="#564E60" strokeWidth={2} />
      {n.rol && (
        <g>
          <rect x={n.x - anchoRol / 2} y={medio + 4} width={anchoRol} height={17} rx={3} fill="#120E17" stroke="#2E2638" />
          <text x={n.x} y={medio + 16} textAnchor="middle" fontSize={11.5} fill="#B9AFC4">
            {n.rol}
          </text>
        </g>
      )}
    </g>
  );
}

function Tarjeta({ n }: { n: Colocado }) {
  const color = COLOR_FAMILIA[n.familia];
  const izquierda = n.x - n.ancho / 2;
  const lista = n.familia === "lista";
  return (
    <>
      <rect
        x={izquierda}
        y={n.y}
        width={n.ancho}
        height={n.alto}
        rx={3}
        fill={lista ? COLOR_FAMILIA.lista.fondo : "#1C1622"}
        stroke={color.borde}
        strokeWidth={2}
        strokeDasharray={lista ? "5 4" : undefined}
      />
      {!lista && <rect x={izquierda + 1} y={n.y + 1} width={n.ancho - 2} height={ALTO_CABECERA - 2} rx={2} fill={color.fondo} />}
      <text
        x={n.x}
        y={n.y + 18.5}
        textAnchor="middle"
        fontSize={lista ? 12 : 13}
        fontWeight={lista ? 400 : 700}
        fill={lista ? COLOR_FAMILIA.lista.texto : color.texto}
      >
        {n.etiqueta}
      </text>
      {n.filas.map((f, i) => (
        <text key={i} x={n.x} y={n.y + ALTO_CABECERA + 14 + i * ALTO_FILA} textAnchor="middle" fontSize={12.5}>
          {f.clave && <tspan fill="#8F859B">{f.clave} = </tspan>}
          <tspan fill={f.clave === "operador" ? "#20C4FF" : f.valor.startsWith('"') ? "#2BF27A" : "#FBFAF6"}>{recortar(f.valor, 22)}</tspan>
        </text>
      ))}
    </>
  );
}

function BotonRama({ n, plegada, alPulsar }: { n: Colocado; plegada: boolean; alPulsar: () => void }) {
  const texto = plegada ? `+${n.ocultos}` : "−";
  const ancho = plegada ? Math.max(22, texto.length * 7.5 + 10) : 18;
  const y = n.y + n.alto;
  const titulo = plegada ? `Desplegar ${n.etiqueta} (${n.ocultos} nodos)` : `Plegar ${n.etiqueta}`;
  return (
    <g
      data-saltable
      role="button"
      tabIndex={0}
      aria-label={titulo}
      aria-expanded={!plegada}
      className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-amarillo [&:hover>rect]:stroke-amarillo"
      onClick={alPulsar}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          alPulsar();
        }
      }}
    >
      <title>{titulo}</title>
      <rect x={n.x - ancho / 2} y={y - 9} width={ancho} height={18} rx={3} fill={plegada ? "#FFD23F" : "#120E17"} stroke="#564E60" strokeWidth={1.5} />
      <text x={n.x} y={y + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={plegada ? "#120E17" : "#FBFAF6"}>
        {texto}
      </text>
    </g>
  );
}

function VistaNodos({ raiz, nombre, alSaltar, plegable = false }: { raiz: NodoVisual; nombre: string; alSaltar: (l: number) => void; plegable?: boolean }) {
  const [plegados, setPlegados] = useState<ReadonlySet<string>>(() => new Set());
  const visible = useMemo(() => plegar(raiz, plegados), [raiz, plegados]);
  const { nodos, ancho, alto } = useMemo(() => colocarArbol(visible), [visible]);
  const alternar = (clave: string) =>
    setPlegados((actual) => {
      const nuevo = new Set(actual);
      if (!nuevo.delete(clave)) nuevo.add(clave);
      return nuevo;
    });
  const acciones = plegable ? (
    <>
      <BotonZoom titulo="Desplegar todas las ramas" alPulsar={() => setPlegados(new Set())}>
        Desplegar
      </BotonZoom>
      <BotonZoom titulo="Plegar cada sentencia del programa" alPulsar={() => setPlegados(new Set(ramasPrincipales(raiz)))}>
        Plegar
      </BotonZoom>
    </>
  ) : undefined;

  return (
    <Lienzo
      ancho={ancho}
      alto={alto}
      etiqueta={`${nombre} con ${nodos.length} nodos visibles`}
      acciones={acciones}
      ajusteFijo={plegable}
      minimoInicial={plegable ? 0.85 : 0.6}
      centroX={plegable ? nodos[0]?.x : undefined}
    >
      {nodos
        .filter((n): n is Colocado & { padre: Colocado } => !!n.padre)
        .map((n) => (
          <g key={`a-${n.clave}`} className="ast-entra" style={{ animationDelay: `${Math.min(n.profundidad, 14) * 45}ms` }}>
            <Arista n={n} />
          </g>
        ))}
      {nodos.map((n) => (
        <g key={n.clave} className="ast-entra" style={{ animationDelay: `${Math.min(n.profundidad, 14) * 45}ms` }}>
          <Saltable linea={n.linea} alSaltar={alSaltar} titulo={n.etiqueta}>
            <Tarjeta n={n} />
          </Saltable>
          {plegable && (n.hijos.length > 0 || !!n.ocultos) && (
            <BotonRama n={n} plegada={!!n.ocultos} alPulsar={() => alternar(n.clave)} />
          )}
        </g>
      ))}
    </Lienzo>
  );
}

const COLOR_TEXTO_FAMILIA: Record<Familia, string> = {
  programa: "#FF5FA8",
  control: "#FF9A3D",
  sentencia: "#2BF27A",
  operador: "#20C4FF",
  hoja: "#FBFAF6",
  lista: "#B9AFC4",
};

/** Una línea de print_ast: la sangría marca el nivel, el nombre es la clase y entre paréntesis su atributo. */
function LineaTexto({ linea }: { linea: string }) {
  const sangria = linea.length - linea.trimStart().length;
  const contenido = linea.trim();
  const etiqueta = /^(\w+):$/.exec(contenido);
  const nodo = /^(\w+)(?:\((.*)\))?$/.exec(contenido);
  return (
    <div className="flex">
      {Array.from({ length: sangria / 2 }, (_, i) => (
        <span key={i} aria-hidden className="w-[2ch] shrink-0 border-l border-tinta-3" />
      ))}
      {etiqueta ? (
        <span className="text-humo-claro">{contenido}</span>
      ) : nodo ? (
        <span>
          <span className="font-bold" style={{ color: COLOR_TEXTO_FAMILIA[familiaDe(nodo[1])] }}>
            {nodo[1]}
          </span>
          {nodo[2] !== undefined && (
            <>
              <span className="text-humo-claro">(</span>
              <span className={nodo[2].startsWith('"') ? "text-[#2BF27A]" : "text-papel"}>{nodo[2]}</span>
              <span className="text-humo-claro">)</span>
            </>
          )}
        </span>
      ) : (
        <span>{contenido}</span>
      )}
    </div>
  );
}

function VistaTexto({ texto }: { texto: string }) {
  const [titulo, ...lineas] = texto.split("\n");
  const [copiado, setCopiado] = useState(false);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-3 border-b border-tinta-3 bg-tinta px-4 py-2">
        <p className="etiqueta flex-1 text-[0.75rem] text-amarillo">{titulo}</p>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(texto).then(() => {
              setCopiado(true);
              window.setTimeout(() => setCopiado(false), 1500);
            });
          }}
          className="bg-tinta-2 px-2 py-0.5 font-codigo text-[0.75rem] text-papel transition-colors hover:bg-tinta-3 hover:text-amarillo"
        >
          {copiado ? "Copiado" : "Copiar"}
        </button>
      </div>
      <pre aria-label="Árbol de sintaxis abstracta en texto" className="min-h-0 flex-1 overflow-auto px-4 py-3 font-codigo text-[0.8125rem] leading-6 text-papel">
        {lineas.map((linea, i) => (
          <LineaTexto key={i} linea={linea} />
        ))}
      </pre>
    </div>
  );
}

const COLOR_FORMA = {
  terminal: { fondo: "#FF2D8F", texto: "#120E17" },
  proceso: { fondo: "#1C1622", texto: "#FBFAF6" },
  salida: { fondo: "#2BF27A", texto: "#120E17" },
  decision: { fondo: "#FF7A00", texto: "#120E17" },
};

function Figuras({ figuras, alSaltar }: { figuras: Figura[]; alSaltar: (l: number) => void }) {
  return (
    <>
      {figuras
        .filter((f): f is Extract<Figura, { clase: "linea" }> => f.clase === "linea")
        .map((f, i) => (
          <g key={`l${i}`}>
            <polyline
              points={f.puntos.map((p) => p.join(",")).join(" ")}
              fill="none"
              stroke="#B9AFC4"
              strokeWidth={2}
              markerEnd={f.flecha ? "url(#punta)" : undefined}
            />
            {f.etiqueta && (
              <text
                x={f.etiqueta.x}
                y={f.etiqueta.y}
                fontSize={12}
                fontWeight={700}
                textAnchor={f.etiqueta.texto === "sí" && f.etiqueta.x < 0 ? "end" : "start"}
                fill={f.etiqueta.texto === "sí" ? "#2BF27A" : "#FF5FA8"}
              >
                {f.etiqueta.texto}
              </text>
            )}
          </g>
        ))}
      {figuras.map((f, i) => {
        if (f.clase === "linea") return null;
        if (f.clase === "rombo") {
          const cx = f.x + f.ancho / 2;
          const cy = f.y + f.alto / 2;
          return (
            <Saltable key={`f${i}`} linea={f.linea} alSaltar={alSaltar} titulo={`Condición ${f.texto}`}>
              <polygon
                points={`${cx},${f.y} ${f.x + f.ancho},${cy} ${cx},${f.y + f.alto} ${f.x},${cy}`}
                fill={COLOR_FORMA.decision.fondo}
                stroke={COLOR_FORMA.decision.fondo}
                strokeWidth={2}
              />
              <text x={cx} y={cy + 4.5} textAnchor="middle" fontSize={13} fontWeight={700} fill={COLOR_FORMA.decision.texto}>
                {recortar(f.texto, f.letras)}
              </text>
            </Saltable>
          );
        }
        const color = COLOR_FORMA[f.forma];
        const sesgo = f.forma === "salida" ? 12 : 0;
        return (
          <Saltable key={`f${i}`} linea={f.linea} alSaltar={alSaltar} titulo={f.texto}>
            {f.forma === "salida" ? (
              <polygon
                points={`${f.x + sesgo},${f.y} ${f.x + f.ancho},${f.y} ${f.x + f.ancho - sesgo},${f.y + f.alto} ${f.x},${f.y + f.alto}`}
                fill={color.fondo}
                stroke={color.fondo}
                strokeWidth={2}
              />
            ) : (
              <rect
                x={f.x}
                y={f.y}
                width={f.ancho}
                height={f.alto}
                rx={f.forma === "terminal" ? f.alto / 2 : 0}
                fill={color.fondo}
                stroke={f.forma === "proceso" ? "#564E60" : color.fondo}
                strokeWidth={2}
              />
            )}
            <text
              x={f.x + f.ancho / 2}
              y={f.y + f.alto / 2 + 4.5}
              textAnchor="middle"
              fontSize={f.forma === "terminal" ? 14 : 13}
              fontWeight={f.forma === "proceso" ? 400 : 700}
              fill={color.texto}
            >
              {recortar(f.texto, f.letras)}
            </text>
          </Saltable>
        );
      })}
    </>
  );
}

function VistaFlujo({ arbol, alSaltar }: { arbol: NodoAST; alSaltar: (l: number) => void }) {
  const { figuras, ancho, alto } = useMemo(() => colocarFlujo(arbol), [arbol]);
  const pasos = figuras.filter((f) => f.clase !== "linea").length;
  return (
    <Lienzo ancho={ancho} alto={alto} etiqueta={`Diagrama de flujo con ${pasos} pasos`}>
      <Figuras figuras={figuras} alSaltar={alSaltar} />
    </Lienzo>
  );
}

const AYUDA: Record<VistaDiagrama, { vacio: string; pie: string }> = {
  arbol: {
    vacio: "Ejecuta un programa sin errores de sintaxis para ver el árbol que construye el analizador sintáctico.",
    pie: "Cada tarjeta es un objeto de una clase de arbol.py · − / + pliega una rama · clic en un nodo para ir a su línea · Ctrl + rueda para zoom",
  },
  texto: {
    vacio: "Ejecuta un programa sin errores de sintaxis para ver el árbol en texto, como lo imprime print_ast.",
    pie: "Como print_ast de la Sesión 6: cada nivel de sangría es un nivel del árbol",
  },
  flujo: {
    vacio: "Ejecuta un programa sin errores de sintaxis para ver su diagrama de flujo.",
    pie: "Clic en una figura para ir a su línea · arrastra para moverte · Ctrl + rueda para zoom",
  },
  derivacion: {
    vacio:
      "Ejecuta un programa sin errores de sintaxis para ver su árbol de derivación: cada reducción del analizador LALR agrupa símbolos bajo un no terminal.",
    pie: "Celeste: no terminales con su regla (R#) · oscuro: tokens · punteado: ε · las hojas, leídas de izquierda a derecha, son la entrada",
  },
};

export default function Diagramas({ arbol, arbolTexto = null, derivacion = null, vista, alSaltar, motivoSinDerivacion }: Props) {
  const disponible = vista === "derivacion" ? derivacion : vista === "texto" ? arbolTexto : arbol;
  if (!disponible) {
    return (
      <p className="max-w-sm p-5 text-cuerpo-sm text-humo-claro">
        {vista === "derivacion" && motivoSinDerivacion ? `${motivoSinDerivacion}.` : AYUDA[vista].vacio}
      </p>
    );
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {vista === "arbol" && <VistaArbol arbol={arbol!} alSaltar={alSaltar} />}
      {vista === "texto" && <VistaTexto texto={arbolTexto!} />}
      {vista === "flujo" && <VistaFlujo arbol={arbol!} alSaltar={alSaltar} />}
      {vista === "derivacion" && <VistaDerivacion derivacion={derivacion!} alSaltar={alSaltar} />}
      <p className="shrink-0 border-t-2 border-tinta-3 px-4 py-2 text-[0.8125rem] text-humo-claro">{AYUDA[vista].pie}</p>
    </div>
  );
}
