/**
 * Autómata finito determinista que reconoce los números de Huarango, incluidos los estados de error que el lexer
 * reporta con un mensaje propio (NUMERO_MAL_FORMADO y DECIMAL_INCOMPLETO).
 */
const R = 26;

type Estado = { id: string; x: number; y: number; etiqueta: string; token?: string; error?: boolean };

const ESTADOS: Estado[] = [
  { id: "q0", x: 100, y: 130, etiqueta: "q0" },
  { id: "q1", x: 250, y: 130, etiqueta: "q1", token: "ENTERO" },
  { id: "q2", x: 400, y: 130, etiqueta: "q2" },
  { id: "q3", x: 550, y: 130, etiqueta: "q3", token: "DECIMAL" },
  { id: "inc", x: 400, y: 34, etiqueta: "✕", token: "decimal incompleto", error: true },
  { id: "mal", x: 400, y: 236, etiqueta: "✕", token: "número mal formado", error: true },
];

const POS = Object.fromEntries(ESTADOS.map((e) => [e.id, e]));

type Arista = { de: string; a: string; texto: string };

const ARISTAS: Arista[] = [
  { de: "q0", a: "q1", texto: "dígito" },
  { de: "q1", a: "q2", texto: "." },
  { de: "q2", a: "q3", texto: "dígito" },
  { de: "q2", a: "inc", texto: "otro" },
  { de: "q1", a: "mal", texto: "letra" },
  { de: "q3", a: "mal", texto: "letra" },
];

function puntoEnBorde(desde: Estado, hacia: Estado) {
  const dx = hacia.x - desde.x;
  const dy = hacia.y - desde.y;
  const largo = Math.hypot(dx, dy);
  return { x: desde.x + (dx / largo) * R, y: desde.y + (dy / largo) * R };
}

function Bucle({ estado }: { estado: Estado }) {
  const { x, y } = estado;
  return (
    <g>
      <path
        d={`M${x - 12} ${y - R + 3} C ${x - 30} ${y - R - 42}, ${x + 30} ${y - R - 42}, ${x + 12} ${y - R + 3}`}
        fill="none"
        stroke="#120E17"
        strokeWidth={2}
        markerEnd="url(#punta-afd)"
      />
      <text x={x} y={y - R - 40} textAnchor="middle" fontSize={13} fill="#120E17">
        dígito
      </text>
    </g>
  );
}

export default function AutomataNumeros() {
  return (
    <figure className="flex flex-col gap-3">
      <div className="overflow-x-auto border-2 border-papel-2 bg-papel">
        <svg
          viewBox="0 0 680 290"
          className="block h-auto w-full min-w-[560px]"
          role="img"
          aria-label="Autómata de números: q0 pasa a q1 con un dígito; q1 acepta ENTERO y se repite con dígitos; con punto pasa a q2; q2 con dígito pasa a q3, que acepta DECIMAL. Una letra después de los dígitos lleva al error número mal formado; en q2 cualquier otro carácter lleva al error decimal incompleto."
          style={{ fontFamily: "var(--font-atkinson-mono), Consolas, monospace" }}
        >
          <defs>
            <marker id="punta-afd" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 10 5 0 10z" fill="#120E17" />
            </marker>
          </defs>

          <line x1={14} y1={130} x2={POS.q0.x - R - 2} y2={130} stroke="#120E17" strokeWidth={2} markerEnd="url(#punta-afd)" />
          <text x={14} y={120} fontSize={12} fill="#564E60">
            inicio
          </text>

          {ARISTAS.map(({ de, a, texto }) => {
            const origen = puntoEnBorde(POS[de], POS[a]);
            const destino = puntoEnBorde(POS[a], POS[de]);
            const vertical = Math.abs(destino.x - origen.x) < 1;
            const diagonal = !vertical && Math.abs(destino.y - origen.y) > 1;
            // En las diagonales la etiqueta va más cerca del estado de error para no chocar con ENTERO y DECIMAL.
            const t = diagonal ? 0.62 : 0.5;
            const mx = origen.x + (destino.x - origen.x) * t;
            const my = origen.y + (destino.y - origen.y) * t;
            return (
              <g key={`${de}-${a}`}>
                <line
                  x1={origen.x}
                  y1={origen.y}
                  x2={destino.x}
                  y2={destino.y}
                  stroke={POS[a].error ? "#C2005F" : "#120E17"}
                  strokeWidth={2}
                  strokeDasharray={POS[a].error ? "6 4" : undefined}
                  markerEnd="url(#punta-afd)"
                />
                <text
                  x={vertical ? mx + 8 : diagonal ? mx + (destino.x > origen.x ? -10 : 10) : mx}
                  y={vertical ? my + 4 : my - 8}
                  textAnchor={vertical ? "start" : diagonal ? (destino.x > origen.x ? "end" : "start") : "middle"}
                  fontSize={13}
                  fontWeight={700}
                  fill={POS[a].error ? "#C2005F" : "#120E17"}
                >
                  {texto}
                </text>
              </g>
            );
          })}

          <Bucle estado={POS.q1} />
          <Bucle estado={POS.q3} />

          {ESTADOS.map((e) => (
            <g key={e.id}>
              <circle
                cx={e.x}
                cy={e.y}
                r={R}
                fill={e.error ? "#FF2D8F" : e.token ? "#20C4FF" : "#FBFAF6"}
                stroke="#120E17"
                strokeWidth={2}
              />
              {e.token && !e.error && <circle cx={e.x} cy={e.y} r={R - 5} fill="none" stroke="#120E17" strokeWidth={2} />}
              <text x={e.x} y={e.y + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill="#120E17">
                {e.etiqueta}
              </text>
              {e.token && (
                <text
                  x={e.error ? e.x + R + 8 : e.x}
                  y={e.error ? e.y + 5 : e.y + R + 20}
                  textAnchor={e.error ? "start" : "middle"}
                  fontSize={12}
                  fontWeight={700}
                  fill={e.error ? "#C2005F" : "#0077A8"}
                >
                  {e.token}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
      <figcaption className="text-cuerpo-sm text-humo">
        Doble círculo: estado de aceptación. Punteado: transiciones a un estado de error, que el lexer reporta con un
        mensaje propio. El caso <code className="font-codigo">.5</code> (punto sin parte entera) también es un decimal
        incompleto.
      </figcaption>
    </figure>
  );
}
