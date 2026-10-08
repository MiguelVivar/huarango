# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary:** a beginner student learning to program in Spanish. Knows little or nothing about code. Uses the tool in a lab, at home, or on a laptop in class to write their first programs and see what happens.
- **Secondary:** classmates on the Compiladores course who explore the language and its tokens.
- **Evaluator:** Ing. Freddy Gustavo Ventura Fernández (Compiladores, UNSLG). Grades the Proyecto Integrador during an in-person demo. He is not the primary user of the interface, but he reads the documentation on how the compiler works.

## Product Purpose

Huarango is a pseudolanguage in Spanish plus a compiler built with PLY (lex/yacc). Students write programs with `INICIO`, `SI`, `SINO`, `MIENTRAS`, `imprimir` and `registrar`, run them, and see the output, the tokens, and clear errors with line and column.

Success has two parts:

1. A beginner gets their first output (`imprimir("Hola, mundo");`), changes it, and understands what changed.
2. The evaluator sees a real compiler: lexical analysis, then syntactic analysis, then AST, then interpreter.

## Positioning

Huarango is a browser-based playground that exposes the compiler's actual stages: PLY tokens, diagnostics with line and column, and an interpreter executing the AST. Students can learn the language while seeing how their source becomes a result.

The name evokes the huarango tree of Ica's desert. The parser also builds a tree.

## Operating Context

- In-person demo in local Docker on the team's laptop, with no hosting or domain. The demo projector may have low contrast or resolution.
- A university course with a deadline of 19-10-26 for the 1st partial exam.
- No accounts. The draft is saved only in the browser.

## Capabilities and Constraints

- **Language:**
  - Keywords: `INICIO`, `FIN`, `MIENTRAS`, `SI`, `SINO`, in exact uppercase.
  - Functions: `imprimir`, `registrar(cadena, entero, decimal)`, `raiz(x)`.
  - Operators: `+ - * / ^`. Comparisons: `== != > < >= <=`.
  - Values: integers, decimals, and strings.
- **Error phases:** lexical, syntactic, semantic, execution, and limit. Each comes with line and column.
- **API:** `POST /api/ejecutar` returns `salida`, `registros`, `tokens`, `diagnosticos`, and `duracion_ms`.
- **Constraints:**
  - No accounts, server-side storage, or sharing.
  - Logs never contain code or output.
  - Execution is limited (100,000 steps or 2 s).
- **Undecided:** visual AST viewer (excluded from the MVP as an app feature).

## Brand Commitments

- **Name:** Huarango.
- **Voice:** Spanish (Peru), direct, encouraging for a beginner, with no technical jargon in the guided path. Technical terms (token, AST, LALR) appear only in the "how it works" documentation.
- **Credits:** Compiladores course (1P35075), 7th cycle, UNSLG, Facultad de Ingeniería de Sistemas, Ing. Freddy Gustavo Ventura Fernández. Team: Miguel Alonso Vivar Farfán, Mario Jesús Muñoz Hernández, Angielina Nelith Soto Capcha, Cristian Gutierrez Navarro, Juan Diego Pacahas Apumayta.

## Evidence on Hand

- The real program from the brief (the integrator), which outputs `APROBADO`.
- Real examples that run in the compiler: Hola mundo, variables, SI/SINO, MIENTRAS, registrar.
- Real tokens and diagnostics, produced by the backend.
- There are no users, testimonials, metrics, or adoption figures. None should be invented.

## Product Principles

1. **First output in seconds.** A beginner should not have to read before running something.
2. **The compiler is visible.** Tokens, phases, and positions are not hidden. They teach.
3. **Errors that teach.** Every error says what failed, where, and how to fix it.
4. **Spanish at every layer.** Language, interface, tokens, and documentation.
5. **Honesty.** No claims, metrics, or features the compiler does not have.

## Accessibility & Inclusion

- WCAG AA contrast, which also has to survive a projector.
- Full keyboard use (Ctrl+Enter runs the program).
- Errors must not depend on color alone; they also carry a label and position.
- `prefers-reduced-motion` must be respected.
