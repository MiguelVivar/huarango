# Huarango — el lenguaje para aprender a programar en español

Proyecto Integrador del 1er parcial de Compiladores (UNSLG, Ing. Ventura). Huarango es un pseudolenguaje en español con un compilador hecho en PLY y una web para escribirlo, ejecutarlo y entender cómo lo procesa el compilador.

| Ruta | Página |
|---|---|
| `/` | Cartelera: presentación y función en vivo del programa del integrador |
| `/editor` | Solo el editor, a pantalla completa |
| `/ejemplos` | Panel para elegir un ejemplo, ver su código y su resultado |
| `/aprende` | Recorrido de cuatro actos: Hola mundo, variables, SI/SINO, MIENTRAS |
| `/docs` | Referencia del lenguaje y cómo funciona el compilador por dentro |

El sistema visual («cartel chicha») está en `DESIGN.md`; el contexto del producto, en `PRODUCT.md`. Los tokens DTCG están exportados en `tokens.json` y el sidecar visual de Impeccable en `.impeccable/design.json` (regenerable con `python scripts/export-design-sidecar.py` después de actualizar los tokens).

```
Next.js + Monaco  →  POST /api/ejecutar  →  FastAPI  →  PLY lex  →  PLY yacc (AST)  →  intérprete
```

## Arranque con Docker (demo)

Requiere Docker Desktop encendido.

```bash
docker compose up --build
```

Abrir http://localhost:3000. Si el puerto está ocupado (VS Code a veces lo reenvía), usar otro: `PUERTO=3200 docker compose up --build`. Para detenerlo y borrar contenedores y logs: `docker compose down`.

## Desarrollo local

Backend (Python 3.13, uv):

```bash
cd backend
uv sync
uv run uvicorn main:app --reload --port 8000
uv run pytest
uv run ruff check .
```

Frontend (Node 24, pnpm):

```bash
cd frontend
pnpm install
pnpm dev
```

`pnpm dev` y `pnpm build` copian Monaco a `public/monaco` para no depender de un CDN durante la exposición.

## El lenguaje

```
INICIO
continuar = 1;
MIENTRAS (continuar == 1) {
    promedio = (15 + 14 + 16 + 17) / 4;
    SI (promedio >= 11) {
        imprimir("APROBADO");
    }
    SINO {
        imprimir("DESAPROBADO");
    }
    continuar = 0;
}
FIN
```

| Elemento | Forma |
|---|---|
| Palabras clave | `INICIO` `FIN` `MIENTRAS` `SI` `SINO` (mayúsculas exactas) |
| Funciones | `imprimir(valor)`, `registrar(cadena, entero, decimal)`, `raiz(expresion)` (minúsculas) |
| Valores | enteros `15`, decimales `15.5`, cadenas `"hola"` |
| Aritmética | `+` `-` `*` `/` `^`; signo `-x` |
| Comparaciones | `==` `!=` `>` `<` `>=` `<=` |
| Precedencia | `^` (derecha) > signo `-` > `* /` > `+ -` (izquierda) |

La gramática completa y los tipos de error están en la página **Referencia del lenguaje** del playground y en `backend/compilador/parser.py`.

### Etapas y errores

| Etapa | Módulo | Error típico |
|---|---|---|
| Léxica | `compilador/lexer.py` | carácter ilegal, cadena sin cerrar, `si` en vez de `SI` |
| Sintáctica | `compilador/parser.py` | falta `;`, `)` o `}` |
| Semántica | `compilador/interprete.py` | variable sin valor, tipos incorrectos en `registrar` |
| Ejecución | `compilador/interprete.py` | división entre cero, raíz de negativo |
| Límite | `compilador/interprete.py` | `MIENTRAS` que no termina (100 000 pasos o 2 s) |

Cada error devuelve categoría, mensaje, línea y columna; el editor subraya la posición.

## API

`POST /api/ejecutar` con `{"codigo": "..."}` responde:

```json
{
  "exito": true,
  "etapa": "ejecucion",
  "salida": ["APROBADO"],
  "registros": [],
  "variables": {"promedio": {"tipo": "decimal", "valor": 15.5}},
  "arbol": {"tipo": "Programa", "linea": 1, "columna": 1, "sentencias": [...]},
  "tokens": [{"tipo": "INICIO", "valor": "INICIO", "linea": 1, "columna": 1}],
  "diagnosticos": [],
  "duracion_ms": 1.4
}
```

En error, `exito` es `false` y `diagnosticos` trae `{categoria, mensaje, linea, columna, longitud}`.

## Privacidad

- Los borradores y el progreso se guardan solo en el `localStorage` del navegador. **Borrar borrador** elimina el del Editor sin borrar el progreso; **Borrar progreso y borradores de Aprende** limpia los cuatro actos tras confirmación.
- El backend no guarda programas. Los logs solo registran categoría de error, posición y duración, nunca el código ni la salida.
- En Docker, los logs del backend quedan limitados a 1 MB y se eliminan con `docker compose down`.
