import type { Metadata } from "next";
import Link from "next/link";

import Cabecera from "@/components/cabecera";
import CodigoResaltado from "@/components/codigo-resaltado";
import IndiceDocs, { type GrupoIndice } from "@/components/indice-docs";
import Pie from "@/components/pie";
import type { Tinta } from "@/lib/contenido";
import { FONDO } from "@/lib/tintas";

export const metadata: Metadata = { title: "Documentación" };

const INDICE: GrupoIndice[] = [
  {
    grupo: "El lenguaje",
    entradas: [
      ["estructura", "Estructura"],
      ["valores", "Valores y variables"],
      ["operadores", "Operadores"],
      ["comparaciones", "Comparaciones"],
      ["control", "SI, SINO y MIENTRAS"],
      ["funciones", "Funciones"],
    ],
  },
  {
    grupo: "Cómo funciona",
    entradas: [
      ["como-funciona", "El viaje de un programa"],
      ["lexico", "1 · Análisis léxico"],
      ["sintactico", "2 · Análisis sintáctico"],
      ["arbol", "3 · El árbol (AST)"],
      ["interprete", "4 · El intérprete"],
      ["limites", "Límites de ejecución"],
    ],
  },
  {
    grupo: "Referencia",
    entradas: [
      ["errores", "Tipos de error"],
      ["gramatica", "Gramática completa"],
      ["api", "API del compilador"],
    ],
  },
];

function Seccion({ id, titulo, children }: { id: string; titulo: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28 border-t-2 border-tinta pt-10 first:border-t-0 first:pt-0">
      <h2 className="letra-cartel text-[2.5rem] leading-[0.95] text-tinta">{titulo}</h2>
      <div className="mt-5 flex flex-col gap-5 text-cuerpo text-tinta">{children}</div>
    </section>
  );
}

function Portada({ id, tinta, fase, titulo, children }: { id: string; tinta: Tinta; fase: string; titulo: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28 border-2 border-tinta">
      <div className={`flex flex-wrap items-end justify-between gap-3 px-6 py-5 ${FONDO[tinta]}`}>
        <h3 className="letra-cartel text-[2.25rem] leading-[0.95] text-tinta">{titulo}</h3>
        <span className="etiqueta text-tinta">{fase}</span>
      </div>
      <div className="flex flex-col gap-5 px-6 py-6 text-cuerpo text-tinta">{children}</div>
    </section>
  );
}

function Mono({ children }: { children: React.ReactNode }) {
  return <code className="rounded-sm bg-papel-2 px-1.5 py-0.5 font-codigo text-[0.9375em] text-tinta">{children}</code>;
}

function Tabla({ cabeceras, filas, monoCols = [0] }: { cabeceras: string[]; filas: (string | React.ReactNode)[][]; monoCols?: number[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-cuerpo-sm">
        <thead>
          <tr>
            {cabeceras.map((c) => (
              <th key={c} className="etiqueta border-b-2 border-tinta py-2 pr-4 text-left text-[0.8125rem] text-humo">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila, i) => (
            <tr key={i}>
              {fila.map((celda, j) => (
                <td key={j} className={`border-b border-papel-2 py-2.5 pr-4 align-top ${monoCols.includes(j) ? "font-codigo text-tinta" : "text-tinta"}`}>
                  {celda}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Probar({ codigo }: { codigo: string }) {
  return (
    <Link
      href={`/editor?codigo=${encodeURIComponent(codigo)}`}
      className="etiqueta self-start bg-verde px-4 py-2.5 text-[0.875rem] text-tinta transition-colors hover:bg-tinta hover:text-papel"
    >
      Probar en el editor →
    </Link>
  );
}

const GRAMATICA = `programa    : INICIO sentencias FIN
sentencias  : sentencias sentencia
            | vacio
sentencia   : asignacion | imprimir | registrar | si | mientras
asignacion  : IDENTIFICADOR ASIGNACION expresion PUNTO_COMA
imprimir    : IMPRIMIR PARENTESIS_IZQ expresion PARENTESIS_DER PUNTO_COMA
registrar   : REGISTRAR PARENTESIS_IZQ argumentos PARENTESIS_DER PUNTO_COMA
argumentos  : argumentos COMA expresion | expresion | vacio
si          : SI PARENTESIS_IZQ condicion PARENTESIS_DER bloque
            | SI PARENTESIS_IZQ condicion PARENTESIS_DER bloque SINO bloque
mientras    : MIENTRAS PARENTESIS_IZQ condicion PARENTESIS_DER bloque
bloque      : LLAVE_IZQ sentencias LLAVE_DER
condicion   : expresion (IGUAL | DIFERENTE | MAYOR | MENOR | MAYOR_IGUAL | MENOR_IGUAL) expresion
expresion   : expresion (SUMA | RESTA | MULTIPLICACION | DIVISION | POTENCIA) expresion
            | RESTA expresion %prec NEGATIVO
            | RAIZ PARENTESIS_IZQ expresion PARENTESIS_DER
            | PARENTESIS_IZQ expresion PARENTESIS_DER
            | ENTERO | DECIMAL | CADENA | IDENTIFICADOR`;

const LEXER = `# 4. OPERADORES DE DOS CARACTERES
def t_MAYOR_IGUAL(t):
    r'>='
    return t

# 5. NÚMERO DECIMAL
def t_DECIMAL(t):
    r'[0-9]+\\.[0-9]+'
    t.value = float(t.value)
    return t

# 8. IDENTIFICADORES Y PALABRAS RESERVADAS
def t_IDENTIFICADOR(t):
    r'[a-zA-Z_][a-zA-Z_0-9]*'
    if t.value in reserved:
        t.type = reserved[t.value]
        return t
    ...`;

const PRECEDENCIA = `precedence = (
    ('left', 'SUMA', 'RESTA'),
    ('left', 'MULTIPLICACION', 'DIVISION'),
    ('right', 'NEGATIVO'),
    ('right', 'POTENCIA'),
)`;

const TOKENS_EJEMPLO: [string, string, string][] = [
  ["IDENTIFICADOR", "x", "1:1"],
  ["ASIGNACION", "=", "1:3"],
  ["DECIMAL", "3.5", "1:5"],
  ["SUMA", "+", "1:9"],
  ["ENTERO", "2", "1:11"],
  ["PUNTO_COMA", ";", "1:12"],
];

type NodoArbol = { tipo: string; detalle?: string; hijos?: NodoArbol[] };

const ARBOL: NodoArbol = {
  tipo: "Asignacion",
  detalle: "promedio",
  hijos: [
    {
      tipo: "OperacionBinaria",
      detalle: "/",
      hijos: [
        {
          tipo: "OperacionBinaria",
          detalle: "+",
          hijos: [
            {
              tipo: "OperacionBinaria",
              detalle: "+",
              hijos: [
                {
                  tipo: "OperacionBinaria",
                  detalle: "+",
                  hijos: [
                    { tipo: "Variable", detalle: "nota1" },
                    { tipo: "Variable", detalle: "nota2" },
                  ],
                },
                { tipo: "Variable", detalle: "parcial" },
              ],
            },
            { tipo: "Variable", detalle: "final" },
          ],
        },
        { tipo: "Numero", detalle: "4" },
      ],
    },
  ],
};

function Rama({ nodo }: { nodo: NodoArbol }) {
  const color = nodo.tipo === "Variable" ? "text-tinta" : nodo.tipo === "Numero" ? "text-[#0077A8]" : "text-[#C2005F]";
  return (
    <li className="relative pl-4 before:absolute before:left-0 before:top-0 before:h-full before:w-0.5 before:bg-tinta last:before:h-4 after:absolute after:left-0 after:top-4 after:h-0.5 after:w-4 after:bg-tinta sm:pl-6 sm:after:w-6">
      <span className="inline-flex items-baseline gap-2 py-1 font-codigo text-cuerpo-sm">
        <span className={`font-bold ${color}`}>{nodo.tipo}</span>
        {nodo.detalle && <span className="bg-papel-2 px-1.5 text-tinta">{nodo.detalle}</span>}
      </span>
      {nodo.hijos && (
        <ul className="ml-1 sm:ml-2">
          {nodo.hijos.map((h, i) => (
            <Rama key={i} nodo={h} />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function Docs() {
  return (
    <div className="flex min-h-dvh flex-col bg-papel text-tinta">
      <Cabecera />

      <header className="bg-tinta">
        <div className="contenedor pb-14 pt-16">
          <h1 className="letra-cartel degradado-frio text-titular">Documentación</h1>
          <p className="mt-5 max-w-[60ch] text-cuerpo text-humo-claro">
            Todo lo que acepta el lenguaje Huarango y cómo el compilador, hecho con PLY, convierte tu texto en tokens, luego
            en un árbol y al final en resultados.
          </p>
        </div>
      </header>

      <div className="contenedor grid grid-cols-[minmax(0,1fr)] flex-1 gap-8 py-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12 lg:py-14">
        <details className="border-2 border-tinta bg-papel lg:hidden">
          <summary className="etiqueta cursor-pointer px-4 py-3 text-tinta">Índice de documentación</summary>
          <IndiceDocs grupos={INDICE} movil />
        </details>
        <aside className="hidden max-h-[calc(100dvh-3rem)] overflow-y-auto lg:sticky lg:top-6 lg:block lg:self-start">
          <IndiceDocs grupos={INDICE} />
        </aside>

        <article className="flex min-w-0 max-w-[76ch] flex-col gap-14">
          <Seccion id="estructura" titulo="Estructura">
            <p>
              Todo programa empieza con <Mono>INICIO</Mono> y termina con <Mono>FIN</Mono>. Entre ellos van las instrucciones,
              cada una terminada en punto y coma. Los bloques de <Mono>SI</Mono>, <Mono>SINO</Mono> y <Mono>MIENTRAS</Mono> van
              entre llaves.
            </p>
            <CodigoResaltado codigo={'INICIO\nnombre = "Ica";\nimprimir(nombre);\nFIN'} />
            <Tabla
              cabeceras={["Regla", "Detalle"]}
              monoCols={[]}
              filas={[
                ["Palabras clave", <>Siempre en mayúsculas exactas: <Mono>INICIO FIN MIENTRAS SI SINO</Mono>. Escribir <Mono>si</Mono> es un error léxico.</>],
                ["Funciones", <>Siempre en minúsculas: <Mono>imprimir registrar raiz</Mono>.</>],
                ["Nombres de variables", <>Empiezan con letra o <Mono>_</Mono>, siguen letras, dígitos o <Mono>_</Mono>. Sin tildes ni ñ.</>],
                ["Espacios", "Los espacios, tabulaciones y saltos de línea no cambian el significado."],
              ]}
            />
          </Seccion>

          <Seccion id="valores" titulo="Valores y variables">
            <p>Hay tres tipos de valores. Una variable se crea la primera vez que le asignas algo con <Mono>=</Mono>.</p>
            <Tabla
              cabeceras={["Tipo", "Ejemplos", "Token"]}
              monoCols={[1, 2]}
              filas={[
                ["Entero", "15  0  2026", "ENTERO"],
                ["Decimal", "15.5  0.25", "DECIMAL"],
                ["Texto (cadena)", '"APROBADO"  "Hola, mundo"', "CADENA"],
              ]}
            />
            <p>
              Usar una variable antes de darle un valor es un error semántico. Los textos no se suman ni se multiplican; solo se
              imprimen o se comparan con <Mono>==</Mono> y <Mono>!=</Mono>.
            </p>
          </Seccion>

          <Seccion id="operadores" titulo="Operadores">
            <Tabla
              cabeceras={["Símbolo", "Token", "Qué hace", "Ejemplo"]}
              monoCols={[0, 1, 3]}
              filas={[
                ["+", "SUMA", "Suma", "2 + 3 → 5"],
                ["-", "RESTA", "Resta o cambia el signo", "7 - 2 → 5"],
                ["*", "MULTIPLICACION", "Multiplica", "4 * 2 → 8"],
                ["/", "DIVISION", "Divide; el resultado siempre es decimal", "8 / 2 → 4.0"],
                ["^", "POTENCIA", "Potencia; se agrupa de derecha a izquierda", "2 ^ 3 ^ 2 → 512"],
                ["raiz(x)", "RAIZ", "Raíz cuadrada", "raiz(16) → 4.0"],
              ]}
            />
            <p>
              Orden de cálculo, de primero a último: <Mono>^</Mono>, el signo <Mono>-x</Mono>, luego <Mono>* /</Mono> y al final{" "}
              <Mono>+ -</Mono>. Los paréntesis siempre se calculan antes.
            </p>
            <Probar codigo={"INICIO\nimprimir(2 + 3 * 4);\nimprimir((2 + 3) * 4);\nimprimir(2 ^ 3 ^ 2);\nFIN\n"} />
          </Seccion>

          <Seccion id="comparaciones" titulo="Comparaciones">
            <Tabla
              cabeceras={["Símbolo", "Token", "Se lee"]}
              monoCols={[0, 1]}
              filas={[
                ["==", "IGUAL", "es igual a"],
                ["!=", "DIFERENTE", "es diferente de"],
                [">", "MAYOR", "es mayor que"],
                ["<", "MENOR", "es menor que"],
                [">=", "MAYOR_IGUAL", "es mayor o igual que"],
                ["<=", "MENOR_IGUAL", "es menor o igual que"],
              ]}
            />
            <p>
              Una comparación solo puede ir dentro de los paréntesis de <Mono>SI</Mono> o <Mono>MIENTRAS</Mono>. Comparar un
              número con un texto es un error semántico.
            </p>
          </Seccion>

          <Seccion id="control" titulo="SI, SINO y MIENTRAS">
            <CodigoResaltado
              codigo={'INICIO\nnota = 13;\nSI (nota >= 11) {\n    imprimir("APROBADO");\n}\nSINO {\n    imprimir("DESAPROBADO");\n}\n\ni = 1;\nMIENTRAS (i <= 3) {\n    imprimir(i);\n    i = i + 1;\n}\nFIN'}
            />
            <p>
              <Mono>SINO</Mono> es opcional. Un <Mono>MIENTRAS</Mono> repite su bloque mientras la condición sea verdadera; si
              nunca deja de serlo, el compilador lo detiene (ver{" "}
              <a href="#limites" className="underline decoration-celeste decoration-2 underline-offset-4">
                límites
              </a>
              ).
            </p>
          </Seccion>

          <Seccion id="funciones" titulo="Funciones">
            <Tabla
              cabeceras={["Función", "Qué hace"]}
              monoCols={[0]}
              filas={[
                ["imprimir(valor)", "Agrega una línea a la salida. Acepta texto o número."],
                [
                  "registrar(cadena, entero, decimal)",
                  "Agrega una fila al panel Registros. Exige exactamente tres argumentos en ese orden y no convierte tipos: 20.0 no es un entero.",
                ],
                ["raiz(expresión)", "Raíz cuadrada de un número que no sea negativo."],
              ]}
            />
            <Probar codigo={'INICIO\nregistrar("Juan Perez", 20, 15.5);\nregistrar("Maria Lopez", 19, 17.8);\nFIN\n'} />
          </Seccion>

          <section id="como-funciona" className="scroll-mt-28 -mx-6 bg-tinta px-6 py-10 text-papel sm:mx-0 sm:px-10">
            <h2 className="letra-cartel degradado-chicha text-titular">Cómo funciona</h2>
            <p className="mt-5 max-w-[60ch] text-cuerpo text-humo-claro">
              Al presionar Ejecutar, el editor envía tu texto a una API en FastAPI. Allí el compilador lo procesa en cuatro
              etapas. Cada etapa tiene su color en todo Huarango.
            </p>
            <ol className="mt-8 grid gap-px bg-tinta-3 sm:grid-cols-4">
              {(
                [
                  ["amarillo", "Léxico", "Texto → tokens", "PLY lex"],
                  ["celeste", "Sintáctico", "Tokens → árbol", "PLY yacc · LALR"],
                  ["naranja", "Semántico", "¿Tiene sentido?", "Intérprete"],
                  ["verde", "Ejecución", "Árbol → salida", "Intérprete"],
                ] as [Tinta, string, string, string][]
              ).map(([tinta, nombre, que, herramienta]) => (
                <li key={nombre} className="bg-tinta">
                  <div className={`h-2 ${FONDO[tinta]}`} />
                  <div className="px-4 py-4">
                    <p className="letra-cartel text-[1.75rem] leading-none text-papel">{nombre}</p>
                    <p className="mt-2 text-cuerpo-sm text-papel">{que}</p>
                    <p className="mt-1 font-codigo text-[0.8125rem] text-humo-claro">{herramienta}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <Portada id="lexico" tinta="amarillo" fase="Fase 1 · PLY lex" titulo="Análisis léxico">
            <p>
              El analizador léxico lee el programa carácter por carácter y lo corta en <strong>tokens</strong>: las palabras
              del lenguaje. Cada token tiene un tipo, un valor y su posición (línea y columna). Por ejemplo,{" "}
              <Mono>x = 3.5 + 2;</Mono> produce:
            </p>
            <Tabla cabeceras={["Token", "Valor", "Lín:col"]} monoCols={[0, 1, 2]} filas={TOKENS_EJEMPLO} />
            <p>
              Cada token se define con una expresión regular. Los operadores de dos caracteres (<Mono>==</Mono>,{" "}
              <Mono>&gt;=</Mono>) se definen como funciones para que PLY los pruebe antes que los de un carácter, y el decimal
              va antes que el entero porque <Mono>15</Mono> es el comienzo de <Mono>15.5</Mono>. Las palabras clave salen de la
              misma regla de identificadores, consultando el diccionario <Mono>reserved</Mono>:
            </p>
            <pre className="overflow-x-auto bg-tinta-2 px-5 py-4 font-codigo text-[0.875rem] leading-relaxed text-papel">{LEXER}</pre>
            <p>
              Si aparece un carácter que no pertenece al lenguaje (como <Mono>@</Mono> o una <Mono>ñ</Mono> en un nombre), el
              lexer reporta un <strong>error léxico</strong> con su posición.
            </p>
          </Portada>

          <Portada id="sintactico" tinta="celeste" fase="Fase 2 · PLY yacc" titulo="Análisis sintáctico">
            <p>
              El analizador sintáctico recibe los tokens y comprueba que sigan la <strong>gramática</strong> del lenguaje: que
              después de <Mono>SI</Mono> venga un paréntesis, que cada instrucción termine en <Mono>;</Mono>, que cada{" "}
              <Mono>{"{"}</Mono> se cierre. PLY yacc construye un analizador <strong>LALR</strong> (ascendente) a partir de
              funciones <Mono>p_regla</Mono> cuya documentación es la regla gramatical.
            </p>
            <p>
              Para decidir qué operación va primero, la tabla de precedencia ordena los operadores de menor a mayor prioridad.{" "}
              <Mono>left</Mono> agrupa de izquierda a derecha (<Mono>10 - 4 - 3</Mono> es <Mono>(10 - 4) - 3</Mono>) y{" "}
              <Mono>right</Mono> de derecha a izquierda (<Mono>2 ^ 3 ^ 2</Mono> es <Mono>2 ^ (3 ^ 2)</Mono>):
            </p>
            <pre className="overflow-x-auto bg-tinta-2 px-5 py-4 font-codigo text-[0.875rem] leading-relaxed text-papel">{PRECEDENCIA}</pre>
            <p>
              Si un token aparece donde la gramática no lo permite, se produce un <strong>error sintáctico</strong>. El
              compilador revisa qué esperaba y te sugiere la causa más probable, por ejemplo que falta un <Mono>;</Mono> o
              cerrar un paréntesis.
            </p>
          </Portada>

          <Portada id="arbol" tinta="celeste" fase="Fase 2 · resultado" titulo="El árbol (AST)">
            <p>
              Cada regla de la gramática construye un nodo. El resultado es un <strong>árbol de sintaxis abstracta</strong>: la
              estructura del programa sin paréntesis ni puntos y coma. Esta línea del integrador:
            </p>
            <CodigoResaltado codigo="promedio = (nota1 + nota2 + parcial + final) / 4;" numeros={false} />
            <p>se convierte en este árbol. La división queda arriba porque se calcula al final:</p>
            <div className="max-w-full overflow-x-auto border-2 border-papel-2 bg-papel py-4 pl-4 pr-4">
              <ul className="w-max min-w-full">
                <Rama nodo={ARBOL} />
              </ul>
            </div>
          </Portada>

          <Portada id="interprete" tinta="verde" fase="Fases 3 y 4" titulo="El intérprete">
            <p>
              Huarango no genera código máquina: un <strong>intérprete</strong> propio recorre el árbol y ejecuta cada nodo. No
              usa <Mono>eval</Mono> de Python. Guarda las variables en una tabla de símbolos, calcula las expresiones de abajo
              hacia arriba y decide las ramas de <Mono>SI</Mono> y las vueltas de <Mono>MIENTRAS</Mono>.
            </p>
            <p>
              Mientras ejecuta, comprueba que todo tenga sentido: que una variable exista antes de leerla, que no se sumen textos
              y que <Mono>registrar</Mono> reciba los tipos correctos. Si algo falla ahí es un <strong>error semántico</strong>.
              Si falla al calcular, como dividir entre cero, es un <strong>error de ejecución</strong>.
            </p>
          </Portada>

          <Seccion id="limites" titulo="Límites de ejecución">
            <p>Para que un programa con un bucle infinito no congele la demo, cada ejecución tiene límites:</p>
            <Tabla
              cabeceras={["Límite", "Valor"]}
              monoCols={[1]}
              filas={[
                ["Pasos (instrucciones y vueltas)", "100 000"],
                ["Tiempo", "2 segundos"],
                ["Líneas de salida", "500"],
                ["Filas de registrar", "500"],
                ["Tamaño del programa", "20 000 caracteres"],
                ["Tamaño de un entero", "100 dígitos"],
              ]}
            />
            <Probar codigo={"INICIO\nMIENTRAS (1 == 1) {\n    x = 1;\n}\nFIN\n"} />
          </Seccion>

          <Seccion id="errores" titulo="Tipos de error">
            <p>Cada error dice en qué fase ocurrió, la línea y la columna, y qué hacer.</p>
            <div className="flex flex-col gap-px border-2 border-tinta bg-tinta">
              {(
                [
                  ["amarillo", "Léxico", "Un carácter que el lenguaje no reconoce, una cadena sin cerrar o una palabra clave mal escrita.", "x = 5 @ 2;"],
                  ["celeste", "Sintáctico", "Los tokens no siguen la gramática: falta ;, ) o }.", "x = 5"],
                  ["naranja", "Semántico", "Está bien escrito pero no tiene sentido.", "imprimir(y);   ← y no existe"],
                  ["verde", "Ejecución", "Algo falla al calcular.", "x = 1 / 0;"],
                  ["fucsia", "Límite", "El programa tarda demasiado o no termina.", "MIENTRAS (1 == 1) { }"],
                ] as [Tinta, string, string, string][]
              ).map(([tinta, nombre, que, ejemplo]) => (
                <div key={nombre} className="grid bg-papel sm:grid-cols-[160px_1fr]">
                  <p className={`etiqueta flex items-center px-4 py-3 text-tinta ${FONDO[tinta]}`}>{nombre}</p>
                  <div className="px-4 py-3">
                    <p className="text-cuerpo-sm">{que}</p>
                    <p className="mt-1 font-codigo text-[0.875rem] text-humo">{ejemplo}</p>
                  </div>
                </div>
              ))}
            </div>
          </Seccion>

          <Seccion id="gramatica" titulo="Gramática completa">
            <p>La gramática exacta que PLY yacc usa para construir el analizador sintáctico:</p>
            <pre className="overflow-x-auto bg-tinta-2 px-5 py-4 font-codigo text-[0.8125rem] leading-relaxed text-papel">{GRAMATICA}</pre>
          </Seccion>

          <Seccion id="api" titulo="API del compilador">
            <p>
              El editor llama a <Mono>POST /api/ejecutar</Mono> con <Mono>{'{"codigo": "..."}'}</Mono>. La respuesta trae todo lo
              que muestran los paneles:
            </p>
            <pre className="overflow-x-auto bg-tinta-2 px-5 py-4 font-codigo text-[0.8125rem] leading-relaxed text-papel">{`{
  "exito": true,
  "etapa": "ejecucion",
  "salida": ["APROBADO"],
  "registros": [],
  "variables": {"promedio": {"tipo": "decimal", "valor": 15.5}},
  "tokens": [{"tipo": "INICIO", "valor": "INICIO", "linea": 1, "columna": 1}],
  "diagnosticos": [],
  "duracion_ms": 1.4
}`}</pre>
            <p>
              Si hay un error, <Mono>exito</Mono> es <Mono>false</Mono> y <Mono>diagnosticos</Mono> trae{" "}
              <Mono>categoria</Mono>, <Mono>mensaje</Mono>, <Mono>linea</Mono>, <Mono>columna</Mono> y <Mono>longitud</Mono>.
              El servidor no guarda tu código ni la salida.
            </p>
          </Seccion>
        </article>
      </div>

      <Pie />
    </div>
  );
}
