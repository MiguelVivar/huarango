"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import {
  ALTO_NODO,
  aVisual,
  colocarArbol,
  colocarFlujo,
  derivacionAVisual,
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

export type VistaDiagrama = "arbol" | "flujo" | "derivacion";

type Props = {
  arbol: NodoAST | null;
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
function Lienzo({ ancho, alto, etiqueta, children }: { ancho: number; alto: number; etiqueta: string; children: ReactNode }) {
  const [escala, setEscala] = useState(1);
  const marco = useRef<HTMLDivElement>(null);
  const arrastre = useRef<{ x: number; y: number; izq: number; arr: number } | null>(null);
  const limitar = (v: number) => Math.min(2.5, Math.max(0.3, Math.round(v * 100) / 100));
  const ajustar = (minimo = 0.3) => {
    const caja = marco.current?.getBoundingClientRect();
    if (!caja || caja.width === 0) return;
    const encaje = Math.min((caja.width - 16) / (ancho + MARGEN * 2), (caja.height - 16) / (alto + MARGEN * 2), 1.2);
    setEscala(limitar(Math.max(minimo, encaje)));
  };

  // Cada diagrama nuevo se muestra completo si cabe legible; si no, a un tamaño mínimo de lectura con desplazamiento.
  useEffect(() => {
    const marcoAnimacion = window.requestAnimationFrame(() => ajustar(0.6));
    return () => window.cancelAnimationFrame(marcoAnimacion);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ancho, alto]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {/* Barra propia sobre el lienzo: superpuesta tapaba la raíz del árbol en paneles angostos. */}
      <div className="flex shrink-0 justify-end gap-px border-b border-tinta-3 bg-tinta-3">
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

function VistaArbol({ arbol, alSaltar }: { arbol: NodoAST; alSaltar: (l: number) => void }) {
  const raiz = useMemo(() => aVisual(arbol), [arbol]);
  return <VistaNodos raiz={raiz} nombre="Árbol de sintaxis abstracta" alSaltar={alSaltar} />;
}

function VistaDerivacion({ derivacion, alSaltar }: { derivacion: NodoDerivacion; alSaltar: (l: number) => void }) {
  const raiz = useMemo(() => derivacionAVisual(derivacion), [derivacion]);
  return <VistaNodos raiz={raiz} nombre="Árbol de derivación" alSaltar={alSaltar} />;
}

function VistaNodos({ raiz, nombre, alSaltar }: { raiz: NodoVisual; nombre: string; alSaltar: (l: number) => void }) {
  const { nodos, ancho, alto } = useMemo(() => colocarArbol(raiz), [raiz]);
  return (
    <Lienzo ancho={ancho} alto={alto} etiqueta={`${nombre} con ${nodos.length} nodos`}>
      {nodos
        .filter((n): n is Colocado & { padre: Colocado } => !!n.padre)
        .map((n) => {
          const p = n.padre;
          const medio = (p.y + ALTO_NODO + n.y) / 2;
          return (
            <g key={`a-${n.clave}`}>
              <path
                d={`M${p.x} ${p.y + ALTO_NODO} V${medio} H${n.x} V${n.y}`}
                fill="none"
                stroke="#564E60"
                strokeWidth={2}
              />
              {n.rol && (
                <text x={n.x + 5} y={n.y - 8} fontSize={11} fill="#B9AFC4">
                  {n.rol}
                </text>
              )}
            </g>
          );
        })}
      {nodos.map((n) => {
        const color = COLOR_FAMILIA[n.familia];
        const conDetalle = !!n.detalle;
        return (
          <Saltable key={n.clave} linea={n.linea} alSaltar={alSaltar} titulo={n.etiqueta}>
            <rect
              x={n.x - n.ancho / 2}
              y={n.y}
              width={n.ancho}
              height={ALTO_NODO}
              fill={color.fondo}
              stroke={color.borde}
              strokeWidth={2}
              strokeDasharray={n.familia === "lista" ? "5 4" : undefined}
            />
            <text
              x={n.x}
              y={n.y + (conDetalle ? 17 : 27)}
              textAnchor="middle"
              fontSize={n.familia === "lista" ? 12 : 13}
              fontWeight={n.familia === "lista" ? 400 : 700}
              fill={color.texto}
            >
              {n.etiqueta}
            </text>
            {conDetalle && (
              <text x={n.x} y={n.y + 35} textAnchor="middle" fontSize={13} fill={color.texto}>
                {recortar(n.detalle!, 22)}
              </text>
            )}
          </Saltable>
        );
      })}
    </Lienzo>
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
    pie: "Clic en un nodo para ir a su línea · arrastra para moverte · Ctrl + rueda para zoom",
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

export default function Diagramas({ arbol, derivacion = null, vista, alSaltar, motivoSinDerivacion }: Props) {
  const disponible = vista === "derivacion" ? derivacion : arbol;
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
      {vista === "flujo" && <VistaFlujo arbol={arbol!} alSaltar={alSaltar} />}
      {vista === "derivacion" && <VistaDerivacion derivacion={derivacion!} alSaltar={alSaltar} />}
      <p className="shrink-0 border-t-2 border-tinta-3 px-4 py-2 text-[0.8125rem] text-humo-claro">{AYUDA[vista].pie}</p>
    </div>
  );
}
