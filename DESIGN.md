---
version: alpha
name: Huarango
description: Pseudolenguaje en español con compilador PLY, anunciado como un cartel chicha.
colors:
  primary: "#FF2D8F"
  tinta: "#120E17"
  tinta-2: "#1C1622"
  tinta-3: "#2E2638"
  papel: "#FBFAF6"
  papel-2: "#EFECE3"
  humo: "#564E60"
  humo-claro: "#B9AFC4"
  amarillo: "#FFE300"
  naranja: "#FF7A00"
  verde: "#2BF27A"
  celeste: "#20C4FF"
typography:
  cartel:
    fontFamily: "Big Shoulders, Impact, sans-serif"
    fontSize: "17.5rem"
    fontWeight: 900
    lineHeight: 0.82
    letterSpacing: "-0.01em"
  titular:
    fontFamily: "Big Shoulders, Impact, sans-serif"
    fontSize: "5rem"
    fontWeight: 900
    lineHeight: 0.9
    letterSpacing: "0em"
  titulo:
    fontFamily: "Big Shoulders, Impact, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.01em"
  etiqueta:
    fontFamily: "Big Shoulders, Impact, sans-serif"
    fontSize: "1rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.06em"
  cuerpo:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  cuerpo-sm:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  codigo:
    fontFamily: "Atkinson Hyperlegible Mono, Consolas, monospace"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  none: "0px"
  sm: "3px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
  xxl: "72px"
  banda: "120px"
components:
  boton-primario:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.tinta}"
    typography: "{typography.etiqueta}"
    rounded: "{rounded.none}"
    padding: "14px 24px"
  boton-primario-hover:
    backgroundColor: "{colors.amarillo}"
    textColor: "{colors.tinta}"
  boton-primario-sobre-fucsia:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.papel}"
    typography: "{typography.etiqueta}"
    rounded: "{rounded.none}"
    padding: "14px 24px"
  boton-ejecutar:
    backgroundColor: "{colors.verde}"
    textColor: "{colors.tinta}"
    typography: "{typography.etiqueta}"
    rounded: "{rounded.none}"
    padding: "12px 22px"
  boton-ejecutar-hover:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
  boton-secundario:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.papel}"
    typography: "{typography.etiqueta}"
    rounded: "{rounded.none}"
    padding: "12px 22px"
  banda-tinta:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.papel}"
    padding: "{spacing.banda}"
  banda-papel:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    padding: "{spacing.banda}"
  texto-secundario-papel:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.humo}"
  texto-secundario-tinta:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.humo-claro}"
  superficie-editor:
    backgroundColor: "{colors.tinta-2}"
    textColor: "{colors.papel}"
    typography: "{typography.codigo}"
  borde-editor:
    backgroundColor: "{colors.tinta-3}"
    textColor: "{colors.papel}"
  panel-papel:
    backgroundColor: "{colors.papel-2}"
    textColor: "{colors.tinta}"
  fase-lexico:
    backgroundColor: "{colors.amarillo}"
    textColor: "{colors.tinta}"
  fase-sintactico:
    backgroundColor: "{colors.celeste}"
    textColor: "{colors.tinta}"
  fase-semantico:
    backgroundColor: "{colors.naranja}"
    textColor: "{colors.tinta}"
  fase-ejecucion:
    backgroundColor: "{colors.verde}"
    textColor: "{colors.tinta}"
  fase-limite:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.tinta}"
---

# Design System: Huarango

## Overview

**Creative North Star: "El Cartel Chicha"**

Huarango se anuncia como un afiche chicha peruano, de esos pegados en los muros de Lima e Ica: letras condensadas enormes rellenas de degradados flúor, sobre bandas negras y papel blanco, con la lista de participantes como en un afiche de concierto. El lenguaje es el artista principal y el compilador es el espectáculo. Cada fase del compilador (léxico, sintáctico, semántico, ejecución) tiene su propia tinta flúor y la conserva en todas las páginas.

El sistema tiene dos registros:

- **Volumen de cartel.** Landing, cabeceras de página y portadas de ejemplos. Letras gigantes, bandas de color a sangre y contraste máximo.
- **Taller.** Editor, documentación y paneles de resultados. Fondo de tinta o papel, texto hiperlegible para principiantes y el flúor reservado para señales: fase, acción y estado.

El volumen de cartel nunca entra en el área de trabajo del editor.

Se proyecta en un aula. Por eso el contraste es alto, los tamaños son generosos y las letras de código se distinguen sin ambigüedad (0/O, 1/l/I).

**Key Characteristics:**
- Bandas horizontales a sangre que alternan tinta, papel y flúor; nada flota en tarjetas suaves.
- Letras de cartel: Big Shoulders 900, condensadas, en mayúsculas, con relleno degradado flúor solo en titulares de display.
- Cinco tintas flúor con significado fijo: cada fase del compilador tiene una y cada sección del sitio otra.
- Esquinas rectas. Un afiche no tiene radios.
- Texto de lectura en Atkinson Hyperlegible, diseñada para máxima legibilidad.

## Colors

Paleta completa de cartel: dos neutros (tinta y papel) y cinco tintas flúor con roles fijos. El texto sobre flúor es siempre tinta, nunca blanco.

### Primary
- **Fucsia Chicha** (#FF2D8F): la tinta de la marca. Botón primario de la landing, subrayado del enlace activo en la landing y fase "límite". Es el color que identifica a Huarango de lejos.

### Secondary
- **Amarillo Cartel** (#FFE300): fase léxica (tokens) y sección Aprende. Además es el anillo de foco en todo el sitio.
- **Celeste Neón** (#20C4FF): fase sintáctica (gramática y árbol) y sección Docs.

### Tertiary
- **Naranja Flúor** (#FF7A00): fase semántica y sección Ejemplos.
- **Verde Ejecución** (#2BF27A): fase de ejecución, botón Ejecutar, sección Editor y resultado correcto.

### Neutral
- **Tinta** (#120E17): bandas oscuras, fondo del editor, todo el texto sobre flúor y texto principal sobre papel.
- **Tinta 2** (#1C1622): superficie del área de código y paneles en modo taller oscuro.
- **Tinta 3** (#2E2638): líneas divisorias y bordes sobre tinta.
- **Papel** (#FBFAF6): bandas claras y fondo de la documentación.
- **Papel 2** (#EFECE3): paneles y bloques de código de ejemplo sobre papel.
- **Humo** (#564E60): texto secundario sobre papel (contraste 7.6:1).
- **Humo Claro** (#B9AFC4): texto secundario sobre tinta (contraste 9.4:1).

### Named Rules
**La Regla de la Tinta Negra.** Todo texto sobre una superficie flúor es Tinta (#120E17). El blanco sobre flúor no alcanza contraste AA. Sin excepciones.

**La Regla de las Fases.** Amarillo es léxico, celeste es sintáctico, naranja es semántico, verde es ejecución y fucsia es límite. Un color de fase solo aparece donde se habla de esa fase o de su sección. No se recolorea por decoración.

**La Regla del Flúor Escaso en el Taller.** En el editor y la documentación, el flúor ocupa como mucho el 10% de la pantalla: botón Ejecutar, cinta de sección, etiquetas de fase y diagnósticos. El resto es tinta o papel.

## Typography

**Display Font:** Big Shoulders (con Impact como fallback)
**Body Font:** Atkinson Hyperlegible Next (con system-ui)
**Label/Mono Font:** Atkinson Hyperlegible Mono (con Consolas)

**Character:** Big Shoulders 900 es la letra pintada a mano del cartel: alta, condensada y gritona. Atkinson Hyperlegible fue diseñada por el Braille Institute para lectores con baja visión. Aquí cumple el rol del principiante y del proyector: cada carácter se distingue de su vecino, y la versión Mono hace lo mismo con el código.

### Hierarchy
- **Cartel** (900, 17.5rem en escritorio; fluido `clamp(4.5rem, 19.5vw, 17.5rem)`, 0.82): solo el nombre HUARANGO de la landing. Va en mayúsculas, con relleno degradado.
- **Titular** (900, 5rem en escritorio; fluido `clamp(2.5rem, 6vw, 5rem)`, 0.9): títulos de banda y portada de página. Va en mayúsculas.
- **Título** (800, 1.75rem, 1): títulos de afiche de ejemplo, pasos y secciones de documentación.
- **Etiqueta** (800, 1rem, 0.06em, mayúsculas): botones, pestañas, chips de fase y navegación.
- **Cuerpo** (400, 1.0625rem, 1.6): prosa de lecciones y documentación, con una medida máxima de 68ch.
- **Cuerpo pequeño** (400, 0.9375rem, 1.5): ayudas, notas y descripciones de ejemplos.
- **Código** (400, 0.9375rem, 1.6): extractos de código, tokens, posiciones (línea:col) y salida. El editor usa 16px con interlínea de 26px.

### Named Rules
**La Regla del Degradado de Cartel.** El relleno degradado (`background-clip: text`) se permite solo en tipografía Cartel o Titular, siempre sobre una banda Tinta. Es el gesto nativo del afiche chicha y no se usa como adorno. Nunca en párrafos, botones ni superficies.

**La Regla del Mono Honesto.** La fuente monoespaciada aparece solo con código, tokens, posiciones o salida del programa. Nunca como estilo de "aspecto técnico".

## Layout

**Modelo de bandas.** Cada página es una pila de bandas horizontales a sangre. Una banda tiene un solo fondo y un solo propósito. El contenido vive en un contenedor de 1240px con 24px de margen lateral (40px desde 1024px). El espacio vertical entre bandas de cartel es de 120px en escritorio y 72px en móvil.

**Densidad.** La landing respira (cartel). El editor y los paneles son densos y fijos a la altura de la ventana (taller). La documentación es una columna de lectura de 68ch con un índice lateral.

**Mapa del sitio.**

| Ruta | Página | Tinta de sección | Modo |
|---|---|---|---|
| `/` | Cartelera: landing | Fucsia | Persuadir |
| `/editor` | IDE a pantalla completa, con la anatomía de VS Code | Verde | Operar |
| `/ejemplos` | Panel para elegir ejemplos | Naranja | Operar |
| `/aprende` | Recorrido de 4 pasos con editor | Amarillo | Operar/Leer |
| `/docs` | Documentación: lenguaje y compilador por dentro | Celeste | Leer |

**Secciones de la landing (en orden):**

1. **Cartel**: el nombre gigante, la promesa y las dos acciones.
2. **Función en vivo**: el programa del integrador pasa por léxico, sintáctico, semántico y ejecución, con datos reales de la API.
3. **Programa de cuatro actos**: el recorrido Aprende.
4. **Errores que enseñan**: un error real con su posición.
5. **Repertorio**: ejemplos.
6. **Créditos**: curso y los cinco integrantes, al estilo de la lista de un afiche.

**Secciones de la documentación:**

- **Lenguaje**: estructura, valores, operadores, comparaciones, control y funciones.
- **Cómo funciona**: análisis léxico (PLY lex), análisis sintáctico (PLY yacc, LALR, precedencia), árbol (AST), intérprete y límites.
- **Errores**: las cinco fases con ejemplos.
- **API**: contrato de `/api/ejecutar`.

**Responsive.**
- Por debajo de 1024px, el editor apila código y resultados, los ejemplos sitúan la vista previa después de la lista y Docs pliega el índice. Al seleccionar un ejemplo, la página baja a su vista previa.
- Por debajo de 640px, la cabecera separa logotipo/acción y los cuatro enlaces en dos filas; las letras de cartel bajan a 4.5rem.

## Elevation & Depth

Plano, como un afiche impreso. La profundidad viene de apilar bandas y del contraste tinta/papel, no de sombras.

### Shadow Vocabulary
- **Sombra de letra** (`text-shadow: 0.045em 0.045em 0 #FBFAF6`): solo para una letra de cartel en Tinta sobre la banda naranja del repertorio. Es un contorno desplazado de rotulación, no elevación de interfaz.

### Named Rules
**La Regla del Afiche Plano.** Ningún botón, panel ni tarjeta lleva `box-shadow`. El estado se comunica con un cambio de tinta, no con elevación.

## Shapes

Rectángulos rectos (0px), como el papel del afiche y las bandas. Solo los campos de texto y los chips de token llevan una esquina mínima (3px) para no parecer cortes del papel. Los separadores son bloques de color de 6px de alto (la "cinta de sección"), no líneas finas. Los bordes, cuando existen, son de 2px en tinta o tinta-3.

## Components

### Buttons
- **Shape:** rectos (0px), con texto de Etiqueta en mayúsculas.
- **Primario:** fondo Fucsia Chicha, texto Tinta, padding 14px 24px cuando vive sobre Tinta o Papel. Sobre una banda Fucsia se invierte a fondo Tinta y texto Papel, como el CTA principal de la landing.
- **Ejecutar:** fondo Verde Ejecución, texto Tinta, con el atajo `Ctrl+Enter` en Mono. Es el único botón verde del sitio.
- **Secundario:** fondo Tinta y texto Papel sobre bandas claras; sobre bandas oscuras, borde Papel de 2px.
- **Hover / Focus:** el hover cambia a la siguiente tinta (fucsia → amarillo, verde → papel) en 120ms. El foco se marca con un contorno Amarillo Cartel de 3px y offset de 3px. Sobre una banda amarilla el contorno es Tinta.
- **Deshabilitado / cargando:** opacidad 60% y texto "EJECUTANDO…".

### Chips (Fase)
- **Estilo:** bloque de la tinta de fase, texto Tinta en Etiqueta pequeña (0.8125rem) y padding 4px 8px.
- **Uso:** encabezan los diagnósticos, los tokens agrupados y las secciones de "Cómo funciona".

### Cards / Containers (Afiche de ejemplo)
- **Corner Style:** recto (0px).
- **Fondo:** la parte superior es un bloque de la tinta asignada al concepto (Hola mundo amarillo, variables celeste, decisiones naranja, bucles verde, integrador fucsia, registrar celeste) con el título en Titular. Debajo, un resumen y la técnica del ejemplo; el código y el resultado real se ven en la vista previa contigua.
- **Sombra:** ninguna.
- **Borde:** 2px Tinta.
- **Hover:** el bloque de color crece 6px y la flecha de dirección (→ en escritorio, ↓ en móvil) se desplaza en el eje correspondiente.

### Inputs / Fields
- **Editor:** Monaco con el tema "cartel": fondo Tinta 2, números de línea en Humo Claro y la línea activa en Tinta 3. Palabras clave en amarillo y negrita, funciones en verde, números en celeste, cadenas en naranja, operadores en fucsia e identificadores en papel.
- **Diagnóstico en el editor:** subrayado ondulado fucsia más el marcador de margen.

### Navigation
- **Cabecera:** banda Tinta de una fila en escritorio. Logotipo HUARANGO en Titular reducido (2rem) con relleno degradado. Enlaces en Etiqueta color Papel.
- **Activo:** bloque de 6px de la tinta de esa sección bajo el enlace, y la misma cinta a sangre bajo la cabecera de la página.
- **Móvil:** el logotipo y la acción se quedan en la primera fila; los enlaces pasan a una segunda fila visible. En Docs, el índice se pliega bajo un control «Índice de documentación». En Ejemplos, seleccionar un afiche mueve la vista a su resultado.

### Panel de resultados (Signature)
En Aprende: pestañas Salida, Variables, Registros y Tokens en Etiqueta (en el IDE viven en el panel inferior). La pestaña activa es un bloque Papel con texto Tinta.
- **Salida:** texto Mono grande sobre Tinta.
- **Diagnósticos:** franja superior con la tinta de la fase, chip de fase, "línea N, columna M", el mensaje en Cuerpo y la explicación de la fase en Humo Claro. Siempre llevan texto, nunca solo color.
- **Tokens:** filas Mono; el tipo de token se colorea según su familia (palabra clave, función, número, cadena, operador).

### IDE del editor (Signature)
`/editor` es un IDE con la anatomía de VS Code, para que quien ya lo usa encuentre cada cosa donde la espera. No lleva la cabecera del sitio: el logotipo «H» de la barra de título vuelve al inicio.
- **Barra de título** (35px, Tinta): logotipo, menús Archivo, Editar, Selección, Ver, Ir, Ejecutar y Ayuda (un botón ≡ por debajo de 1024px), el buscador central que abre la paleta y tres botones para mostrar la barra lateral, el panel y las vistas del compilador.
- **Barra de actividad** (48px): Explorador, Buscar y Ejemplos arriba; Aprende y Docs abajo. La vista activa lleva una franja verde de 2px a la izquierda.
- **Barra lateral** (260px por defecto): explorador con guías de sangría, búsqueda en todos los archivos y lista de ejemplos.
- **Grupo de editores**: pestañas con la franja verde de 1px arriba en la activa, el nombre en fucsia y el conteo si el archivo tiene errores, migas de pan, minimapa y el botón Ejecutar verde a la derecha de las pestañas.
- **Panel inferior** (260px): Problemas, Terminal, Tokens, Símbolos, Variables, Registros y Traza LALR, en Etiqueta de 12px, con la pestaña activa subrayada. Al ejecutar, el panel se abre en la terminal.
- **Terminal (hsh)**: un shell real sobre los archivos del explorador. Prompt `huarango:~/carpeta$` (verde, celeste y humo). Comandos: `huarango [archivo]`, `ls`, `cd`, `pwd`, `tree`, `cat -n`, `abrir`, `touch`, `mkdir -p`, `mv`, `cp`, `rm -r`, `ejemplos`, `echo`, `historial`, `limpiar`, `fastfetch`, `fecha`, `quiensoy`, `ayuda` y `salir`. Tab completa, ↑/↓ recorren el historial (se guarda en el navegador), Ctrl+C cancela, Ctrl+L limpia y Ctrl+U borra la línea. El botón Ejecutar y Ctrl+Enter también quedan registrados como `huarango <archivo>`. La posición de un error es un enlace a la línea. Un comando mal escrito sugiere el parecido. Sin tuberías ni redirecciones.
- **fastfetch**: la «H» del logotipo dibujada en celdas con el degradado del cartel por filas (amarillo, naranja, fucsia) y la estrella verde, al lado de datos reales: gramática exportada, backend vivo (/api/salud), proyecto, navegador y las tintas de las fases. Las celdas son bloques de color, no caracteres: Atkinson Mono no tiene glifos de bloque.
- **Vistas del compilador** (barra lateral secundaria, 420px): Árbol, Flujo y Derivación. Se abre sola en la primera visita desde 1440px.
- **Barra de estado** (22px): es la cinta verde de la sección Editor, con texto Tinta (Regla de la Tinta Negra). Muestra los problemas, el último resultado, Ln/Col, «Espacios: 4», UTF-8, LF y el lenguaje. Se vuelve fucsia si el navegador no puede guardar.
- **Paleta de comandos**: Ctrl+P busca archivos, «>» (Ctrl+Mayús+P o F1) comandos y «:» (Ctrl+G) líneas. Los comandos son los mismos que los de los menús. Las letras que coinciden se marcan en amarillo.
- **Atajos**: Ctrl+B, Ctrl+J, Ctrl+Alt+B, Ctrl+`, Ctrl+Mayús+E/F/M, Ctrl+Alt+N y Ctrl+Enter. Los de edición (Ctrl+F, Ctrl+H, Ctrl+/, Alt+↑↓, F8) son los de Monaco.
- **Capas flotantes** (menús, menú contextual, paleta): Tinta 2 con borde de 1px Humo, sin sombra.
- **Móvil**: la barra lateral y las vistas del compilador se superponen al editor y la barra lateral se cierra al abrir un archivo. El panel ocupa el 38% del alto y la barra de estado conserva solo los problemas, el estado y Ln/Col.

En el IDE, los bordes entre zonas son de 1px Tinta 3, como en VS Code. La regla de 2px sigue rigiendo en Aprende y Ejemplos.

### Divisores de paneles
En el IDE, los divisores son de 1px y se ensanchan a 4px en Amarillo Cartel. El panel, la barra lateral y las vistas del compilador recuerdan su tamaño. En el resto del taller (Ejemplos, Aprende), la línea es de 2px en Tinta 3. Al pasar el cursor o enfocarla con teclado se ensancha a 4px en Amarillo Cartel. Se arrastra, se mueve con flechas (Mayús para pasos grandes) y doble clic restaura. Los tamaños se guardan por página en este navegador. Por debajo de 1024px los paneles se apilan.

### Árbol y Flujo
Pestañas del editor que dibujan el AST real en SVG. Nodos: fucsia programa, naranja control, verde sentencias, celeste operadores, tinta las hojas. Diagrama de flujo: terminales fucsia redondeadas, procesos tinta, salidas verdes inclinadas, decisiones en rombo naranja con «sí» verde y «no» fucsia. Clic en un nodo o figura señala su línea en el editor. Zoom con botones o Ctrl+rueda.

### Lista de Créditos (Signature)
Tomada de la lista de grupos de un afiche chicha: "PRESENTA" pequeño en Etiqueta, el nombre del curso en Titular y los cinco integrantes en Título condensado, separados por estrellas de cinco puntas en flúor.

## Do's and Don'ts

### Do:
- **Do** usar Tinta (#120E17) como texto sobre cualquier fondo flúor.
- **Do** mantener cada color de fase atado a su fase en todas las páginas (Regla de las Fases).
- **Do** usar el degradado amarillo → naranja → fucsia solo en letras de Cartel o Titular sobre banda Tinta.
- **Do** mostrar siempre la categoría, la línea y la columna de un error con texto, además del color.
- **Do** respetar `prefers-reduced-motion`: la función en vivo de la landing muestra el resultado final sin animación.
- **Do** usar datos reales del compilador (tokens, salida, diagnósticos) en las demostraciones.

### Don't:
- **Don't** poner texto blanco sobre fucsia, naranja, verde, celeste ni amarillo.
- **Don't** usar `box-shadow`, `border-radius` mayor de 3px, vidrio ni desenfoque.
- **Don't** llevar el volumen de cartel (letras gigantes, bandas flúor) dentro del área de trabajo del editor.
- **Don't** inventar usuarios, cifras de adopción, testimonios ni funciones que el compilador no tiene.
- **Don't** usar Mono para prosa o etiquetas decorativas.
