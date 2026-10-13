import type { Metadata } from "next";
import Link from "next/link";

import AutomataNumeros from "@/components/automata";
import Cabecera from "@/components/cabecera";
import CodigoResaltado from "@/components/codigo-resaltado";
import IndiceDocs, { type GrupoIndice } from "@/components/indice-docs";
import Pie from "@/components/pie";
import type { Tinta } from "@/lib/contenido";
import { GRAMATICA, produccionesAgrupadas } from "@/lib/gramatica";
import { FONDO } from "@/lib/tintas";

export const metadata: Metadata = { title: "Documentación" };

const INDICE: GrupoIndice[] = [
  {
    grupo: "El lenguaje",
    entradas: [
      ["estructura", "Estructura"],
      ["comentarios", "Comentarios"],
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
      ["automata", "Autómata de números"],
      ["sintactico", "2 · Análisis sintáctico"],
      ["traza", "Traza LALR"],
      ["recuperacion", "Recuperación de errores"],
      ["derivacion", "Derivación y AST"],
      ["arbol", "3 · El árbol (AST)"],
      ["interprete", "Extra · El intérprete"],
      ["limites", "Límites de ejecución"],
    ],
  },
  {
    grupo: "Referencia",
    entradas: [
      ["errores", "Tipos de error"],
      ["patrones", "Patrones del lexer"],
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
  return <code className="whitespace-nowrap rounded-sm bg-papel-2 px-1.5 py-0.5 font-codigo text-[0.9375em] text-tinta">{children}</code>;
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

const LEXER = `# 4. OPERADORES DE DOS CARACTERES
def t_MAYOR_IGUAL(t):
    r'>='
    return t

def t_DIVISION_ENTERA(t):
    r'//'
    # Tras un valor es división; si no, comentario de línea.
    if t.lexer.ultimo in OPERANDOS and ...:
        return t
    ...  # salta hasta el final de la línea

# 5. COMENTARIOS (se descartan: no producen token)
def t_ignore_COMENTARIO_LINEA(t):
    r'\\#[^\\n]*'

# 6. NÚMEROS MAL FORMADOS (antes que los válidos)
def t_ignore_NUMERO_MAL_FORMADO(t):
    r'[0-9]+(?:\\.[0-9]+)?[a-zA-Z_][a-zA-Z_0-9]*'
    registrar_error(t, f"Número mal formado '{t.value}' ...")

# 7. NÚMERO DECIMAL
def t_DECIMAL(t):
    r'[0-9]+\\.[0-9]+'
    t.value = float(t.value)
    return t

# 10. IDENTIFICADORES Y PALABRAS RESERVADAS
def t_IDENTIFICADOR(t):
    r'[a-zA-Z_][a-zA-Z_0-9]*'
    if t.value in reserved:
        t.type = reserved[t.value]
        return t
    ...`;

const PRECEDENCIA = `precedence = (
    ('left', 'SUMA', 'RESTA'),
    ('left', 'MULTIPLICACION', 'DIVISION', 'DIVISION_ENTERA', 'MODULO'),
    ('right', 'NEGATIVO'),
    ('right', 'POTENCIA'),
)`;

const RECUPERACION = `# Modo pánico: si nada más funciona, PLY desapila estados hasta uno que
# acepte el token especial error y descarta tokens hasta el ';'.
def p_sentencia_error(p):
    'sentencia : error PUNTO_COMA'

def p_si_error(p):
    'si : SI PARENTESIS_IZQ error PARENTESIS_DER bloque'`;

/** Primeros pasos reales de la traza de INICIO x = 2; FIN (pila de símbolos, sin los números de estado). */
const TRAZA_EJEMPLO: [string, string, string][] = [
  ["", "INICIO x =", "Desplazar INICIO"],
  ["INICIO", "x = 2", "Reducir vacio → ε"],
  ["INICIO vacio", "x = 2", "Reducir sentencias → vacio"],
  ["INICIO sentencias", "x = 2", "Desplazar IDENTIFICADOR"],
  ["… IDENTIFICADOR ASIGNACION", "2 ; FIN", "Desplazar ENTERO"],
  ["… ASIGNACION ENTERO", "; FIN", "Reducir expresion → ENTERO"],
  ["… ASIGNACION expresion", "; FIN", "Desplazar PUNTO_COMA"],
  ["… expresion PUNTO_COMA", "FIN", "Reducir asignacion → IDENTIFICADOR ASIGNACION expresion PUNTO_COMA"],
  ["INICIO sentencias FIN", "$end", "Reducir programa → INICIO sentencias FIN"],
  ["programa", "$end", "Aceptar"],
];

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
  hijos: [
    { tipo: "Variable", detalle: "promedio" },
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

const CLASES_AST = `class Numero(Nodo):
    def __init__(self, valor):
        self.valor = valor


class Variable(Nodo):
    def __init__(self, nombre):
        self.nombre = nombre


class OperacionBinaria(Nodo):
    def __init__(self, izquierda, operador, derecha):
        self.izquierda = izquierda
        self.operador = operador
        self.derecha = derecha


class Asignacion(Nodo):
    def __init__(self, variable, expresion):
        self.variable = variable
        self.expresion = expresion`;

const REGLA_AST = `def p_expresion_binaria(p):
    '''expresion : expresion SUMA expresion
                 | expresion RESTA expresion
                 ...'''
    p[0] = arbol.OperacionBinaria(p[1], p[2], p[3])
    ubicar(p[0], p, 2)


def p_expresion_agrupada(p):
    '''expresion : PARENTESIS_IZQ expresion PARENTESIS_DER'''
    p[0] = p[2]`;

const TEXTO_AST = `ÁRBOL DE SINTAXIS ABSTRACTA:
Programa
  Asignacion
    Variable(promedio)
    OperacionBinaria(/)
      OperacionBinaria(+)
        OperacionBinaria(+)
          OperacionBinaria(+)
            Variable(nota1)
            Variable(nota2)
          Variable(parcial)
        Variable(final)
      Numero(4)`;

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
        <aside className="relative hidden max-h-[calc(100dvh-3rem)] overflow-y-auto overscroll-contain pr-2 lg:sticky lg:top-6 lg:block lg:self-start">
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

          <Seccion id="comentarios" titulo="Comentarios">
            <p>
              Un comentario es una nota para quien lee el programa. El analizador léxico lo reconoce y lo descarta: no produce
              ningún token, así que no cambia lo que hace el programa.
            </p>
            <CodigoResaltado
              codigo={'INICIO\n// Esto es un comentario de una línea\nnota = 15; // también puede ir al final\n# Con # también es un comentario\n/* Un comentario de bloque\n   puede ocupar varias líneas */\nimprimir(nota // 2); // aquí // es división entera\nFIN'}
            />
            <Tabla
              cabeceras={["Forma", "Alcance"]}
              monoCols={[0]}
              filas={[
                ["//\u00a0…", "Desde las dos barras hasta el final de la línea."],
                ["#\u00a0…", "Igual que //, desde el # hasta el final de la línea."],
                ["/*\u00a0…\u00a0*/", "Todo lo que esté entre /* y */, aunque ocupe varias líneas. Si falta */, es un error léxico."],
              ]}
            />
            <p>
              <Mono>{"//"}</Mono> también es la{" "}
              <a href="#operadores" className="underline decoration-celeste decoration-2 underline-offset-4">división entera</a>. El
              analizador léxico lo decide por lo que viene antes: si <Mono>{"//"}</Mono> aparece justo después de un valor (un número,
              un texto, un nombre de variable o un <Mono>)</Mono>) en la misma línea, es división; en cualquier otro lugar es un
              comentario. Así, en <Mono>{"x = 7 // 2; // mitad"}</Mono> la primera es división y la segunda, comentario.
            </p>
            <p>
              Si olvidas el <Mono>;</Mono> y escribes <Mono>{"imprimir(x) // nota"}</Mono>, el <Mono>{"//"}</Mono> queda después de{" "}
              <Mono>)</Mono> y se lee como división: el error sintáctico lo explica. Dentro de un texto entre comillas,{" "}
              <Mono>#</Mono>, <Mono>{"//"}</Mono> y <Mono>{"/*"}</Mono> son letras como cualquier otra.
            </p>
            <Probar codigo={'INICIO\n// Calculo del doble y de la mitad\nx = 21; /* valor inicial */\nimprimir(x * 2); // doble\nimprimir(x // 2); # división entera\nFIN\n'} />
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
              Un decimal necesita dígitos a ambos lados del punto: <Mono>12.</Mono> y <Mono>.5</Mono> son errores léxicos
              (escribe <Mono>12.0</Mono> y <Mono>0.5</Mono>). Un número tampoco puede llevar letras pegadas: <Mono>12abc</Mono>{" "}
              es un error léxico.
            </p>
            <p>
              Dentro de un texto puedes usar <strong>secuencias de escape</strong> para escribir caracteres especiales:
            </p>
            <Tabla
              cabeceras={["Escape", "Significa", "Ejemplo"]}
              monoCols={[0, 2]}
              filas={[
                ['\\"', "Una comilla dentro del texto", '"Dijo \\"hola\\""'],
                ["\\\\", "Una barra invertida", '"C:\\\\datos"'],
                ["\\n", "Un salto de línea", '"uno\\ndos"'],
                ["\\t", "Una tabulación", '"a\\tb"'],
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
                ["//", "DIVISION_ENTERA", "Divide y redondea hacia abajo", "7 // 2 → 3"],
                ["%", "MODULO", "Residuo (módulo) de la división; lleva el signo del divisor", "7 % 2 → 1"],
                ["^", "POTENCIA", "Potencia; se agrupa de derecha a izquierda", "2 ^ 3 ^ 2 → 512"],
                ["raiz(x)", "RAIZ", "Raíz cuadrada", "raiz(16) → 4.0"],
              ]}
            />
            <p>
              Orden de cálculo, de primero a último: <Mono>^</Mono>, el signo <Mono>-x</Mono>, luego <Mono>{"* / // %"}</Mono> y al
              final <Mono>+ -</Mono>. Los paréntesis siempre se calculan antes. <Mono>{"//"}</Mono> y <Mono>%</Mono> funcionan igual
              que en Python: con negativos redondean hacia abajo, así que <Mono>{"-7 // 2"}</Mono> da <Mono>-4</Mono> y{" "}
              <Mono>-7 % 2</Mono> da <Mono>1</Mono>; con decimales devuelven decimal, así que <Mono>7.5 % 2</Mono> da{" "}
              <Mono>1.5</Mono>. Dividir entre cero con cualquiera de los tres es un error de ejecución.
            </p>
            <Probar codigo={"INICIO\nimprimir(2 + 3 * 4);\nimprimir((2 + 3) * 4);\nimprimir(2 ^ 3 ^ 2);\nimprimir(17 // 5);\nimprimir(17 % 5);\nimprimir(17 // 5 * 5 + 17 % 5);\nFIN\n"} />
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
              lexer reporta un <strong>error léxico</strong> con su posición y sigue leyendo: así encuentra todos los errores
              léxicos del programa en una sola pasada.
            </p>
            <p>
              Algunos errores se reconocen con reglas propias, que van <strong>antes</strong> que las reglas válidas para
              capturar el lexema completo. Sin ellas, <Mono>12abc</Mono> se cortaría en dos tokens válidos (<Mono>ENTERO 12</Mono>{" "}
              e <Mono>IDENTIFICADOR abc</Mono>) y el error aparecería recién en el análisis sintáctico, en la fase equivocada:
            </p>
            <Tabla
              cabeceras={["Entrada", "Error léxico"]}
              monoCols={[0]}
              filas={[
                ["x = 12abc;", "Número mal formado '12abc': los nombres no empiezan con un dígito y los números no llevan letras"],
                ["x = 12.;", "Decimal incompleto '12.': falta un dígito después del punto, escribe 12.0"],
                ["x = .5;", "Decimal incompleto '.5': falta la parte entera, escribe 0.5"],
                ['imprimir("a\\q");', "Secuencia de escape '\\q' no válida: usa \\\" \\\\ \\n o \\t"],
                ["/* sin cerrar", "Comentario sin cerrar: falta '*/' para terminar el comentario"],
              ]}
            />
            <p>
              La pestaña <strong>Símbolos</strong> del editor muestra la <strong>tabla de símbolos</strong> que se arma con los
              tokens: cada identificador distinto, dónde aparece por primera vez y en qué líneas se usa.
            </p>
          </Portada>

          <Seccion id="automata" titulo="Autómata de números">
            <p>
              Cada expresión regular del lexer equivale a un <strong>autómata finito determinista</strong> (AFD). Este es el de
              los números: lee dígitos y un punto, y según dónde termine decide el token o el error.
            </p>
            <AutomataNumeros />
            <Tabla
              cabeceras={["Entrada", "Recorrido", "Resultado"]}
              monoCols={[0, 1]}
              filas={[
                ["15", "q0 → q1 → q1", "ENTERO 15"],
                ["15.5", "q0 → q1 → q1 → q2 → q3", "DECIMAL 15.5"],
                ["15.", "q0 → q1 → q1 → q2 → ✕", "Error: decimal incompleto"],
                ["15ab", "q0 → q1 → q1 → ✕", "Error: número mal formado"],
              ]}
            />
            <Probar codigo={"INICIO\nentero = 15;\ndecimal = 15.5;\nmal = 15.;\nFIN\n"} />
          </Seccion>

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
            <div className="grid gap-px border-2 border-tinta bg-tinta sm:grid-cols-4">
              {(
                [
                  [String(GRAMATICA.producciones.length - 1), "producciones"],
                  [String(GRAMATICA.estados), "estados LALR"],
                  [
                    String(GRAMATICA.conflictos.desplazamiento_reduccion + GRAMATICA.conflictos.reduccion_reduccion),
                    "conflictos sin resolver",
                  ],
                  [String(GRAMATICA.conflictos_resueltos_por_precedencia), "resueltos por precedencia"],
                ] as [string, string][]
              ).map(([valor, nombre]) => (
                <div key={nombre} className="bg-papel px-4 py-3">
                  <p className="letra-cartel text-[2.25rem] leading-none text-tinta">{valor}</p>
                  <p className="mt-1 text-cuerpo-sm text-humo">{nombre}</p>
                </div>
              ))}
            </div>
            <p>
              PLY construye la tabla LALR(1) al arrancar el backend. La gramática no tiene conflictos de desplazamiento-reducción
              ni de reducción-reducción sin resolver: las ambigüedades de las expresiones (por ejemplo, si{" "}
              <Mono>1 + 2 * 3</Mono> se reduce antes o después del <Mono>*</Mono>) las decide la tabla de precedencia. Un test
              del backend falla si algún cambio en la gramática introduce un conflicto.
            </p>
            <p>
              Si un token aparece donde la gramática no lo permite, se produce un <strong>error sintáctico</strong>. El
              compilador revisa qué esperaba y te sugiere la causa más probable, por ejemplo que falta un <Mono>;</Mono> o
              cerrar un paréntesis.
            </p>
          </Portada>

          <Seccion id="traza" titulo="Traza LALR">
            <p>
              Un analizador LALR es <strong>ascendente</strong>: lee los tokens de izquierda a derecha y en cada paso consulta su
              tabla con el estado de la cima de la pila y el token de entrada. Hay cuatro acciones posibles:
            </p>
            <Tabla
              cabeceras={["Acción", "Qué hace"]}
              monoCols={[]}
              filas={[
                ["Desplazar", "Mete el token de entrada en la pila y pasa a un nuevo estado."],
                ["Reducir", "Los últimos símbolos de la pila forman el lado derecho de una regla: los saca y pone en su lugar el no terminal del lado izquierdo."],
                ["Aceptar", "La pila quedó solo con programa y la entrada terminó ($end): el programa es correcto."],
                ["Error", "La tabla no tiene acción para ese token: es un error sintáctico."],
              ]}
            />
            <p>
              La pestaña <strong>Traza LALR</strong> del editor muestra todos los pasos para tu programa, con la pila de estados y
              símbolos, la entrada que falta y la regla de cada reducción (su número <Mono>R#</Mono> es el de la{" "}
              <a href="#gramatica" className="underline decoration-celeste decoration-2 underline-offset-4">
                gramática completa
              </a>
              ). Estos son los pasos principales para <Mono>INICIO x = 2; FIN</Mono>:
            </p>
            <Tabla cabeceras={["Pila (símbolos)", "Entrada", "Acción"]} monoCols={[0, 1, 2]} filas={TRAZA_EJEMPLO} />
            <p>
              Leídas de abajo hacia arriba, las reducciones forman una <strong>derivación por la derecha</strong>: por eso a LALR
              se le llama un analizador LR (izquierda a derecha, derivación por la derecha, en reversa).
            </p>
            <Probar codigo={"INICIO\nx = 2;\nFIN\n"} />
          </Seccion>

          <Seccion id="recuperacion" titulo="Recuperación de errores">
            <p>
              Un compilador no debe detenerse en el primer error sintáctico: si lo hiciera, el alumno corregiría un error,
              ejecutaría y encontraría el siguiente, uno por vez. Huarango combina dos estrategias de recuperación para reportar
              hasta 10 errores en una sola pasada:
            </p>
            <Tabla
              cabeceras={["Estrategia", "Cómo funciona", "Ejemplo"]}
              monoCols={[2]}
              filas={[
                [
                  "A nivel de frase",
                  "Si la causa es clara (falta ;, ), } o FIN), el parser inserta el token que falta y vuelve a leer el que falló, como si el alumno lo hubiera escrito.",
                  "imprimir(1)  ← falta ;",
                ],
                [
                  "Modo pánico",
                  "Si no hay reparación local, PLY desapila estados hasta uno que acepte el token especial error y descarta tokens hasta un punto de sincronización: ';' para una instrucción o ')' para una condición.",
                  "x = ;",
                ],
              ]}
            />
            <pre className="overflow-x-auto bg-tinta-2 px-5 py-4 font-codigo text-[0.875rem] leading-relaxed text-papel">{RECUPERACION}</pre>
            <p>
              Después de un error, PLY espera tres tokens desplazados con éxito antes de reportar otro: así se evitan los errores
              en cascada que solo son consecuencia del primero. Este programa tiene tres errores y se reportan los tres:
            </p>
            <Probar codigo={"INICIO\nimprimir(1)\nimprimir(2)\nx = ;\nFIN\n"} />
          </Seccion>

          <Seccion id="derivacion" titulo="Derivación y AST">
            <p>
              El analizador construye dos árboles distintos a partir del mismo programa. Las pestañas{" "}
              <strong>Derivación</strong> y <strong>Árbol</strong> del editor muestran los dos:
            </p>
            <Tabla
              cabeceras={["", "Árbol de derivación", "Árbol de sintaxis abstracta (AST)"]}
              monoCols={[]}
              filas={[
                ["Qué es", "El árbol sintáctico concreto: una rama por cada regla aplicada.", "Solo la estructura que importa para ejecutar."],
                ["Nodos internos", "No terminales (expresion, sentencia, sentencias…)", "Objetos de las clases de arbol.py (Asignacion, SentenciaSi, OperacionBinaria…)"],
                ["Hojas", "Todos los tokens, incluidos ;, ( ) y { }", "Valores y nombres de variables"],
                ["Se obtiene", "De las reducciones de la traza LALR", "De las acciones p[0] = … de cada regla"],
              ]}
            />
            <p>
              Las hojas del árbol de derivación, leídas de izquierda a derecha, son exactamente los tokens del programa (un test
              del backend lo comprueba). Las producciones vacías aparecen como una hoja <Mono>ε</Mono>.
            </p>
          </Seccion>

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
            <p>
              Como en la Sesión 6, cada tipo de nodo es una <strong>clase</strong> con su propio <Mono>__init__</Mono> en{" "}
              <Mono>huarango/modelos/arbol.py</Mono>. Un nodo guarda sus datos (el valor de un <Mono>Numero</Mono>, el nombre de
              una <Mono>Variable</Mono>, el operador de una <Mono>OperacionBinaria</Mono>) y a sus nodos hijos:
            </p>
            <pre className="overflow-x-auto bg-tinta-2 px-5 py-4 font-codigo text-[0.875rem] leading-relaxed text-papel">{CLASES_AST}</pre>
            <p>
              Cada regla de PLY crea un nodo: <Mono>p[1]</Mono> es el lado izquierdo, <Mono>p[2]</Mono> el operador y{" "}
              <Mono>p[3]</Mono> el lado derecho. Los paréntesis no crean nodo: la regla devuelve la expresión de adentro.{" "}
              <Mono>ubicar</Mono> guarda la línea y la columna del token para que los errores y el editor sepan dónde está el
              nodo.
            </p>
            <pre className="overflow-x-auto bg-tinta-2 px-5 py-4 font-codigo text-[0.875rem] leading-relaxed text-papel">{REGLA_AST}</pre>
            <p>
              El backend también recorre el árbol como <Mono>print_ast</Mono>: un <Mono>isinstance</Mono> por clase y dos
              espacios más de sangría por cada nivel. La pestaña <strong>AST texto</strong> del editor muestra esa salida:
            </p>
            <pre className="overflow-x-auto bg-tinta-2 px-5 py-4 font-codigo text-[0.875rem] leading-relaxed text-papel">{TEXTO_AST}</pre>
          </Portada>

          <Portada id="interprete" tinta="verde" fase="Extra · fases 3 y 4" titulo="El intérprete">
            <p>
              Esta parte va más allá del análisis léxico y sintáctico: existe para que el programa muestre su resultado.
            </p>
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
                  ["amarillo", "Léxico", "Un carácter que el lenguaje no reconoce, un número mal formado, una cadena o un comentario sin cerrar, una palabra clave mal escrita.", "x = 12abc;"],
                  ["celeste", "Sintáctico", "Los tokens no siguen la gramática: falta ;, ) o }. Se reportan varios en una pasada.", "x = 5"],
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

          <Seccion id="patrones" titulo="Patrones del lexer">
            <p>
              Las expresiones regulares exactas de <Mono>lexer.py</Mono>, en el orden en que PLY las prueba: primero las
              definidas como funciones (en el orden del archivo) y luego las definidas como cadenas, de la más larga a la más
              corta. Se ignoran los espacios, tabulaciones y retornos de carro.
            </p>
            <Tabla
              cabeceras={["Regla", "Expresión regular", "Produce"]}
              monoCols={[0, 1]}
              filas={GRAMATICA.lexer.map((r) => [r.nombre, r.patron, r.produce_token ? "Token" : (r.descripcion ?? "Se descarta")])}
            />
          </Seccion>

          <Seccion id="gramatica" titulo="Gramática completa">
            <p>
              La gramática exacta que PLY yacc usa para construir el analizador {GRAMATICA.metodo}, generada desde{" "}
              <Mono>parser.py</Mono>. El símbolo inicial es <Mono>{GRAMATICA.simbolo_inicial}</Mono>; los no terminales van en
              minúsculas y los terminales (tokens) en mayúsculas. El número <Mono>R#</Mono> es el que aparece en la traza LALR.
              Las reglas con <Mono>error</Mono> son las producciones de error para la recuperación en modo pánico.
            </p>
            <div className="overflow-x-auto bg-tinta-2 px-5 py-4 font-codigo text-[0.8125rem] leading-relaxed text-papel">
              <table className="border-collapse">
                <tbody>
                  {produccionesAgrupadas().flatMap(([izquierda, producciones]) =>
                    producciones.map((p, i) => (
                      <tr key={p.numero}>
                        <td className="pr-3 text-right align-top text-humo-claro">R{p.numero}</td>
                        <td className="pr-2 align-top font-bold text-celeste">{i === 0 ? izquierda : ""}</td>
                        <td className="pr-2 align-top text-humo-claro">{i === 0 ? "→" : "|"}</td>
                        <td className="whitespace-pre align-top">
                          {p.derecha.length === 0 ? (
                            <span className="text-humo-claro">ε</span>
                          ) : (
                            p.derecha.map((simbolo, j) => (
                              <span
                                key={j}
                                className={
                                  simbolo === "error" ? "text-fucsia" : GRAMATICA.no_terminales.includes(simbolo) ? "text-celeste" : "text-papel"
                                }
                              >
                                {simbolo}
                                {j < p.derecha.length - 1 ? " " : ""}
                              </span>
                            ))
                          )}
                        </td>
                      </tr>
                    )),
                  )}
                </tbody>
              </table>
            </div>
            <p>Tabla de precedencia, de menor a mayor prioridad:</p>
            <Tabla
              cabeceras={["Nivel", "Asociatividad", "Tokens"]}
              monoCols={[1, 2]}
              filas={GRAMATICA.precedencia.map((nivel, i) => [String(i + 1), nivel.asociatividad, nivel.tokens.join(" ")])}
            />
          </Seccion>

          <Seccion id="api" titulo="API del compilador">
            <p>
              El editor llama a <Mono>POST /api/ejecutar</Mono> con <Mono>{'{"codigo": "...", "traza": true}'}</Mono>. Con{" "}
              <Mono>traza</Mono> en <Mono>true</Mono> la respuesta incluye además la traza LALR y el árbol de derivación (para
              programas de hasta 500 tokens). La respuesta trae todo lo que muestran los paneles:
            </p>
            <pre className="overflow-x-auto bg-tinta-2 px-5 py-4 font-codigo text-[0.8125rem] leading-relaxed text-papel">{`{
  "exito": true,
  "etapa": "ejecucion",
  "salida": ["APROBADO"],
  "registros": [],
  "variables": {"promedio": {"tipo": "decimal", "valor": 15.5}},
  "tokens": [{"tipo": "INICIO", "valor": "INICIO", "linea": 1, "columna": 1}],
  "simbolos": [{"nombre": "promedio", "linea": 8, "columna": 5, "apariciones": 2, "lineas": [8, 9]}],
  "arbol": {"tipo": "Programa", "linea": 1, "columna": 1, "sentencias": [...]},
  "arbol_texto": "ÁRBOL DE SINTAXIS ABSTRACTA:\\nPrograma\\n  Asignacion\\n ...",
  "traza": {"pasos": [{"estado": 0, "estados": [0], "simbolos": [], "entrada": ["INICIO", ...],
                       "accion": "desplazar", "ir_a": 2}, ...], "completa": true, "motivo": null},
  "derivacion": {"simbolo": "programa", "terminal": false, "regla": 1, "hijos": [...]},
  "diagnosticos": [],
  "duracion_ms": 1.4
}`}</pre>
            <p>
              Si hay un error, <Mono>exito</Mono> es <Mono>false</Mono> y <Mono>diagnosticos</Mono> trae{" "}
              <Mono>categoria</Mono>, <Mono>mensaje</Mono>, <Mono>linea</Mono>, <Mono>columna</Mono> y <Mono>longitud</Mono>.
              Los errores sintácticos pueden ser varios. <Mono>GET /api/gramatica</Mono> devuelve las producciones, la tabla de
              precedencia, los patrones del lexer y el número de estados y conflictos. El servidor no guarda tu código ni la
              salida.
            </p>
          </Seccion>
        </article>
      </div>

      <Pie />
    </div>
  );
}
