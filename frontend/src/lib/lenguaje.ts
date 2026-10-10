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
      // Como en el lexer: '//' justo después de un valor es división entera; en cualquier otro lugar, comentario.
      [/((?!(?:INICIO|FIN|MIENTRAS|SINO|SI|imprimir|registrar|raiz)\b)[a-zA-Z_][a-zA-Z_0-9]*)(\s*)(\/\/)/, ["identifier", "", "operator"]],
      [/([0-9]+\.[0-9]+)(\s*)(\/\/)/, ["number.float", "", "operator"]],
      [/([0-9]+)(\s*)(\/\/)/, ["number", "", "operator"]],
      [/(\))(\s*)(\/\/)/, ["@brackets", "", "operator"]],
      [/\/\/.*$/, "comment"],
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
      [/(")(\s*)(\/\/)/, ["string", "", { token: "operator", next: "@pop" }]],
      [/"/, "string", "@pop"],
    ],
  },
} as languages.IMonarchLanguage;

export const configuracion: languages.LanguageConfiguration = {
  // Ctrl+/ comenta con //: al inicio de una línea no hay un valor antes, así que el lexer lo toma como comentario.
  comments: { lineComment: "//", blockComment: ["/*", "*/"] },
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
