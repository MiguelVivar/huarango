const COMENTARIO = "italic text-[#91869E]";
const OPERADOR = "text-[#FF5FA8]";
const IDENTIFICADOR = "text-papel";

const REGLAS: [RegExp, string][] = [
  [/^#.*/, COMENTARIO],
  [/^\/\/.*/, COMENTARIO],
  [/^\/\*.*?(\*\/|$)/, COMENTARIO],
  [/^"(?:[^"\\\n]|\\.)*"?/, "text-[#FF9A3D]"],
  [/^[0-9]+(\.[0-9]+)?/, "text-celeste"],
  [/^(INICIO|FIN|MIENTRAS|SINO|SI)\b/, "text-amarillo font-bold"],
  [/^(imprimir|registrar|raiz)\b/, "text-verde"],
  [/^[a-zA-Z_][a-zA-Z_0-9]*/, IDENTIFICADOR],
  [/^(==|!=|>=|<=|[+\-*/%^=<>])/, OPERADOR],
  [/^[{}();,]/, "text-humo-claro"],
  [/^\s+/, ""],
  [/^./, "text-papel"],
];

const OPERANDOS = new Set(["text-[#FF9A3D]", "text-celeste", IDENTIFICADOR]);

/** Igual que el lexer: '//' después de un valor (en la misma línea) es división entera; si no, comentario. */
function trozar(linea: string) {
  const trozos: { texto: string; clase: string }[] = [];
  let resto = linea;
  let trasValor = false;
  while (resto.length > 0) {
    if (trasValor && resto.startsWith("//")) {
      trozos.push({ texto: "//", clase: OPERADOR });
      resto = resto.slice(2);
      trasValor = false;
      continue;
    }
    for (const [patron, clase] of REGLAS) {
      const m = resto.match(patron);
      if (m) {
        trozos.push({ texto: m[0], clase });
        resto = resto.slice(m[0].length);
        if (clase) trasValor = OPERANDOS.has(clase) || m[0] === ")";
        break;
      }
    }
  }
  return trozos;
}

type Props = {
  codigo: string;
  numeros?: boolean;
  marcarLinea?: number;
  className?: string;
};

export default function CodigoResaltado({ codigo, numeros = true, marcarLinea, className = "" }: Props) {
  const lineas = codigo.replace(/\n$/, "").split("\n");
  return (
    <pre className={`overflow-x-auto bg-tinta-2 py-4 font-codigo text-codigo text-papel ${className}`}>
      <code>
        {lineas.map((linea, i) => (
          <span key={i} className={`flex px-4 ${marcarLinea === i + 1 ? "bg-tinta-3" : ""}`}>
            {numeros && (
              <span aria-hidden className="mr-4 inline-block w-6 shrink-0 select-none text-right text-[#91869E]">
                {i + 1}
              </span>
            )}
            <span className="whitespace-pre">
              {trozar(linea).map((t, j) => (
                <span key={j} className={t.clase}>
                  {t.texto}
                </span>
              ))}
              {linea.length === 0 && " "}
            </span>
          </span>
        ))}
      </code>
    </pre>
  );
}
