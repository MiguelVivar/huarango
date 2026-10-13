"use client";

import { loader, type Monaco } from "@monaco-editor/react";
import type { editor } from "monaco-editor";
import { useEffect, useRef, useState } from "react";

import type { Diagnostico } from "@/lib/api";
import { sugerir, type TipoSugerencia } from "@/lib/autocompletado";
import { LENGUAJE, configuracion, monarch } from "@/lib/lenguaje";

loader.config({ paths: { vs: "/monaco/vs" } });

export type Salto = { linea: number; columna?: number; vez: number };

export type Cursor = { linea: number; columna: number; seleccionados: number };

/** Acciones de Monaco que el IDE dispara desde sus menús y su paleta de comandos. */
export type ControlEditor = { accion: (id: string) => void; enfocar: () => void };

type Props = {
  valor: string;
  diagnosticos: Diagnostico[];
  alCambiar: (valor: string) => void;
  alEjecutar: () => void;
  enfocar?: boolean;
  salto?: Salto | null;
  /**
   * Identificador del archivo abierto. Cada archivo tiene su propio modelo de Monaco, así conserva su
   * historial de deshacer, su cursor y su desplazamiento al cambiar de pestaña.
   */
  archivo?: string;
  alCursor?: (cursor: Cursor) => void;
  control?: React.RefObject<ControlEditor | null>;
  /** Minimapa a la derecha, como en VS Code (solo en pantallas anchas). */
  minimapa?: boolean;
};

function registrarAutocompletado(monaco: Monaco) {
  const tipos: Record<TipoSugerencia, number> = {
    palabra: monaco.languages.CompletionItemKind.Keyword,
    funcion: monaco.languages.CompletionItemKind.Function,
    plantilla: monaco.languages.CompletionItemKind.Snippet,
    variable: monaco.languages.CompletionItemKind.Variable,
  };
  monaco.languages.registerCompletionItemProvider(LENGUAJE, {
    provideCompletionItems(modelo: editor.ITextModel, posicion: { lineNumber: number; column: number }) {
      const palabra = modelo.getWordUntilPosition(posicion);
      const rango = { startLineNumber: posicion.lineNumber, endLineNumber: posicion.lineNumber, startColumn: palabra.startColumn, endColumn: palabra.endColumn };
      const sugerencias = sugerir(modelo.getValue(), modelo.getOffsetAt(posicion)).map((s) => ({
        label: s.etiqueta,
        kind: tipos[s.tipo],
        insertText: s.insertar,
        insertTextRules: s.plantilla ? monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet : undefined,
        detail: s.detalle,
        documentation: s.documentacion,
        sortText: `${s.orden}${s.etiqueta}`,
        range: rango,
      }));
      return { suggestions: sugerencias };
    },
  });
}

function registrarLenguaje(monaco: Monaco) {
  if (!monaco.languages.getLanguages().some((l: { id: string }) => l.id === LENGUAJE)) {
    monaco.languages.register({ id: LENGUAJE });
    monaco.languages.setMonarchTokensProvider(LENGUAJE, monarch);
    monaco.languages.setLanguageConfiguration(LENGUAJE, configuracion);
    registrarAutocompletado(monaco);
  }
  monaco.editor.defineTheme("cartel", {
    base: "vs-dark",
    inherit: false,
    rules: [
      { token: "", foreground: "FBFAF6" },
      { token: "keyword", foreground: "FFE300", fontStyle: "bold" },
      { token: "predefined", foreground: "2BF27A" },
      { token: "identifier", foreground: "FBFAF6" },
      { token: "number", foreground: "20C4FF" },
      { token: "number.float", foreground: "20C4FF" },
      { token: "string", foreground: "FF9A3D" },
      { token: "string.invalid", foreground: "FF2D8F", fontStyle: "underline" },
      { token: "string.escape", foreground: "FFE300" },
      { token: "string.escape.invalid", foreground: "FF2D8F", fontStyle: "underline" },
      { token: "comment", foreground: "91869E", fontStyle: "italic" },
      { token: "invalid", foreground: "FF2D8F", fontStyle: "underline" },
      { token: "operator", foreground: "FF5FA8" },
      { token: "delimiter", foreground: "B9AFC4" },
      { token: "delimiter.bracket", foreground: "B9AFC4" },
    ],
    colors: {
      "editor.background": "#1C1622",
      "editor.foreground": "#FBFAF6",
      "editor.lineHighlightBackground": "#2E2638",
      "editor.lineHighlightBorder": "#2E2638",
      "editorLineNumber.foreground": "#91869E",
      "editorLineNumber.activeForeground": "#FFE300",
      "editorCursor.foreground": "#FFE300",
      "editor.selectionBackground": "#FF2D8F55",
      "editor.inactiveSelectionBackground": "#FF2D8F30",
      "editorIndentGuide.background1": "#2E2638",
      "editorIndentGuide.activeBackground1": "#564E60",
      "editorBracketMatch.background": "#FFE30033",
      "editorBracketMatch.border": "#FFE300",
      "editorError.foreground": "#FF2D8F",
      "editorOverviewRuler.errorForeground": "#FF2D8F",
      "editorGutter.background": "#1C1622",
      "scrollbarSlider.background": "#56506066",
      "scrollbarSlider.hoverBackground": "#564E60",
      "editorWidget.background": "#120E17",
      "editorWidget.border": "#FF2D8F",
      "editorHoverWidget.background": "#120E17",
      "editorHoverWidget.border": "#FF2D8F",
      focusBorder: "#00000000",
    },
  });
}

const OPCIONES: editor.IStandaloneEditorConstructionOptions = {
  theme: "cartel",
  fontFamily: "var(--font-atkinson-mono), Consolas, monospace",
  fontSize: 16,
  lineHeight: 26,
  minimap: { enabled: false },
  scrollBeyondLastLine: false,
  padding: { top: 20, bottom: 20 },
  tabSize: 4,
  renderLineHighlight: "line",
  occurrencesHighlight: "off",
  selectionHighlight: false,
  matchBrackets: "near",
  automaticLayout: true,
  wordBasedSuggestions: "off",
  // Sugerencias mientras se escribe (no dentro de cadenas ni comentarios); Ctrl+Espacio las abre a mano.
  quickSuggestions: { other: true, comments: false, strings: false },
  // Dentro de una plantilla (entre sus casillas) también se sugiere: si no, imprimir no aparece dentro de un SI recién creado.
  suggest: { showWords: false, preview: true, snippetsPreventQuickSuggestions: false },
  tabCompletion: "on",
  // Escribir " sobre una casilla seleccionada (imprimir(valor)) la reemplaza; con autoSurround la envolvía y dejaba "ok"".
  autoSurround: "brackets",
  fixedOverflowWidgets: true,
  overviewRulerBorder: false,
  hideCursorInOverviewRuler: true,
  lineNumbersMinChars: 3,
  scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10 },
  ariaLabel: "Editor de código Huarango",
};

/*
 * Envoltorio propio de Monaco. Next 16 con cacheComponents oculta las páginas con <Activity> en vez de
 * desmontarlas: los efectos se limpian al salir y vuelven a ejecutarse al regresar. El componente de
 * @monaco-editor/react destruía el editor en la limpieza pero lo reutilizaba al volver, y Monaco lanzaba
 * "InstantiationService has been disposed", lo que tumbaba la página. Aquí el editor se crea en el
 * efecto y se destruye en su limpieza, sin reutilizar nunca una instancia ya destruida.
 */
export default function EditorCodigo({
  valor,
  diagnosticos,
  alCambiar,
  alEjecutar,
  enfocar = true,
  salto,
  archivo = "unico",
  alCursor,
  control,
  minimapa = false,
}: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const valorRef = useRef(valor);
  const alCambiarRef = useRef(alCambiar);
  const alEjecutarRef = useRef(alEjecutar);
  const enfocarRef = useRef(enfocar);
  const decoraciones = useRef<editor.IEditorDecorationsCollection | null>(null);
  const modelos = useRef(new Map<string, editor.ITextModel>());
  const vistas = useRef(new Map<string, editor.ICodeEditorViewState | null>());
  const archivoRef = useRef(archivo);
  const alCursorRef = useRef(alCursor);
  const controlRef = useRef(control);
  const saltoAplicado = useRef(0);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    valorRef.current = valor;
    alCambiarRef.current = alCambiar;
    alEjecutarRef.current = alEjecutar;
    enfocarRef.current = enfocar;
    alCursorRef.current = alCursor;
    controlRef.current = control;
  });

  useEffect(() => {
    let destruido = false;
    let instancia: editor.IStandaloneCodeEditor | null = null;
    loader
      .init()
      .then((monaco) => {
        if (destruido || !contenedor.current) return;
        registrarLenguaje(monaco);
        const modelo = monaco.editor.createModel(valorRef.current, LENGUAJE);
        modelos.current.set(archivoRef.current, modelo);
        const creado = monaco.editor.create(contenedor.current, { ...OPCIONES, model: modelo });
        instancia = creado;
        creado.onDidChangeModelContent(() => {
          const texto = creado.getValue();
          if (texto !== valorRef.current) {
            valorRef.current = texto;
            alCambiarRef.current(texto);
          }
        });
        creado.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => alEjecutarRef.current());
        const informar = () => {
          const posicion = creado.getPosition();
          const modeloActual = creado.getModel();
          if (!posicion || !modeloActual) return;
          const seleccionados = (creado.getSelections() ?? []).reduce((n: number, s: { startLineNumber: number; startColumn: number; endLineNumber: number; endColumn: number }) => n + modeloActual.getValueInRange(s).length, 0);
          alCursorRef.current?.({ linea: posicion.lineNumber, columna: posicion.column, seleccionados });
        };
        creado.onDidChangeCursorSelection(informar);
        creado.onDidChangeModel(informar);
        informar();
        if (controlRef.current) {
          controlRef.current.current = {
            accion: (id) => {
              creado.focus();
              creado.trigger("ide", id, null);
            },
            enfocar: () => creado.focus(),
          };
        }
        editorRef.current = creado;
        monacoRef.current = monaco;
        decoraciones.current = creado.createDecorationsCollection();
        // Al terminar de cargar no le quita el foco a otro campo (por ejemplo, el nombre de un archivo nuevo):
        // al perderlo, ese campo se confirmaría solo.
        const libre = !document.activeElement || document.activeElement === document.body;
        if (enfocarRef.current && libre) creado.focus();
        document.fonts?.ready.then(() => {
          if (!destruido) monaco.editor.remeasureFonts();
        });
        setListo(true);
      })
      .catch((error: { type?: string }) => {
        if (error?.type !== "cancelation") console.error("No se pudo cargar el editor", error);
      });

    const abiertos = modelos.current;
    return () => {
      destruido = true;
      instancia?.dispose();
      for (const modelo of abiertos.values()) modelo.dispose();
      abiertos.clear();
      editorRef.current = null;
      decoraciones.current = null;
      if (controlRef.current) controlRef.current.current = null;
      setListo(false);
    };
  }, []);

  useEffect(() => {
    if (listo) editorRef.current?.updateOptions({ minimap: { enabled: minimapa, renderCharacters: false, showSlider: "mouseover" } });
  }, [minimapa, listo]);

  // Cambio de archivo: va antes que la sincronización del valor para no escribir el texto nuevo en el modelo
  // del archivo anterior.
  useEffect(() => {
    const instancia = editorRef.current;
    const monaco = monacoRef.current;
    if (!listo || !instancia || !monaco || archivoRef.current === archivo) return;
    vistas.current.set(archivoRef.current, instancia.saveViewState());
    const existente = modelos.current.get(archivo);
    const modelo = existente && !existente.isDisposed() ? existente : monaco.editor.createModel(valor, LENGUAJE);
    modelos.current.set(archivo, modelo);
    archivoRef.current = archivo;
    valorRef.current = modelo.getValue();
    instancia.setModel(modelo);
    const vista = vistas.current.get(archivo);
    if (vista) instancia.restoreViewState(vista);
    decoraciones.current = instancia.createDecorationsCollection();
    // Como en VS Code: abrir desde el explorador o la terminal deja el foco ahí (F2 sigue renombrando el archivo).
    if (!document.activeElement?.closest("[data-conservar-foco]")) instancia.focus();
  }, [archivo, listo, valor]);

  useEffect(() => {
    const instancia = editorRef.current;
    if (!listo || !instancia || archivoRef.current !== archivo) return;
    if (instancia.getValue() !== valor) {
      const modelo = instancia.getModel();
      if (!modelo) return;
      valorRef.current = valor;
      instancia.executeEdits("externo", [{ range: modelo.getFullModelRange(), text: valor, forceMoveMarkers: true }]);
      instancia.pushUndoStop();
    }
  }, [valor, listo, archivo]);

  useEffect(() => {
    const monaco = monacoRef.current;
    const modelo = editorRef.current?.getModel();
    if (!listo || !monaco || !modelo) return;
    const marcas = diagnosticos
      .filter((d) => d.linea !== null && d.columna !== null)
      .map((d) => ({
        severity: monaco.MarkerSeverity.Error,
        message: d.mensaje,
        startLineNumber: d.linea!,
        startColumn: d.columna!,
        endLineNumber: d.linea!,
        endColumn: d.columna! + Math.max(1, d.longitud),
      }));
    monaco.editor.setModelMarkers(modelo, "compilador", marcas);
    if (marcas[0]) editorRef.current?.revealLineInCenterIfOutsideViewport(marcas[0].startLineNumber);
  }, [diagnosticos, listo]);

  useEffect(() => {
    const instancia = editorRef.current;
    const monaco = monacoRef.current;
    if (!listo || !instancia || !monaco || !salto || salto.vez === saltoAplicado.current) return;
    const modelo = instancia.getModel();
    if (!modelo || salto.linea < 1 || salto.linea > modelo.getLineCount()) return;
    // Cada salto se aplica una sola vez: volver a esta pestaña no debe mover el cursor otra vez.
    saltoAplicado.current = salto.vez;
    instancia.revealLineInCenter(salto.linea);
    instancia.setPosition({ lineNumber: salto.linea, column: salto.columna ?? (modelo.getLineFirstNonWhitespaceColumn(salto.linea) || 1) });
    instancia.focus();
    decoraciones.current?.set([
      {
        range: new monaco.Range(salto.linea, 1, salto.linea, 1),
        options: { isWholeLine: true, className: "linea-senalada", linesDecorationsClassName: "margen-senalado" },
      },
    ]);
    const espera = window.setTimeout(() => decoraciones.current?.clear(), 1600);
    return () => window.clearTimeout(espera);
  }, [salto, listo]);

  return (
    <div className="relative h-full w-full">
      <div ref={contenedor} className="h-full w-full" />
      {!listo && <div className="absolute inset-0 p-6 font-codigo text-codigo text-humo-claro">Preparando el editor…</div>}
    </div>
  );
}
