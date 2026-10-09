import type { languages } from "monaco-editor";

export const LENGUAJE = "huarango";

export const monarch: languages.IMonarchLanguage = {
  palabrasClave: ["INICIO", "FIN", "MIENTRAS", "SI", "SINO"],
  funciones: ["imprimir", "registrar", "raiz"],
  tokenizer: {
    root: [
      [/#.*$/, "comment"],
      [/\/\*/, "comment", "@comentario"],
      [/[0-9]+(\.[0-9]+)?[a-zA-Z_][a-zA-Z_0-9]*/, "invalid"],
      [/[0-9]+\.(?![0-9])|\.[0-9]+/, "invalid"],
      [/[a-zA-Z_][a-zA-Z_0-9]*/, { cases: { "@palabrasClave": "keyword", "@funciones": "predefined", "@default": "identifier" } }],
      [/[0-9]+\.[0-9]+/, "number.float"],
      [/[0-9]+/, "number"],
      [/"(?:[^"\\]|\\.)*$/, "string.invalid"],
      [/"/, "string", "@cadena"],
      [/==|!=|>=|<=|\/\/|[+\-*/%^=<>]/, "operator"],
      [/[{}()]/, "@brackets"],
      [/[;,]/, "delimiter"],
    ],
    comentario: [
      [/[^*]+/, "comment"],
      [/\*\//, "comment", "@pop"],
      [/\*/, "comment"],
    ],
    cadena: [
      [/[^"\\]+/, "string"],
      [/\\["\\nt]/, "string.escape"],
      [/\\./, "string.escape.invalid"],
      [/"/, "string", "@pop"],
    ],
  },
} as languages.IMonarchLanguage;

export const configuracion: languages.LanguageConfiguration = {
  brackets: [
    ["{", "}"],
    ["(", ")"],
  ],
  autoClosingPairs: [
    { open: "{", close: "}" },
    { open: "(", close: ")" },
    { open: '"', close: '"', notIn: ["string"] },
  ],
  indentationRules: {
    increaseIndentPattern: /\{\s*$/,
    decreaseIndentPattern: /^\s*\}/,
  },
};
