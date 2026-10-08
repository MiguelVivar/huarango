"""Exporta el sidecar visual de Impeccable desde DESIGN.md y tokens.json."""

import colorsys
import json
import re
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TOKENS = json.loads((ROOT / "tokens.json").read_text(encoding="utf-8"))
DESIGN = (ROOT / "DESIGN.md").read_text(encoding="utf-8")

NOMBRES = {
    "primary": ("Fucsia Chicha", "primary"),
    "tinta": ("Tinta", "neutral"),
    "tinta-2": ("Tinta 2", "neutral"),
    "tinta-3": ("Tinta 3", "neutral"),
    "papel": ("Papel", "neutral"),
    "papel-2": ("Papel 2", "neutral"),
    "humo": ("Humo", "neutral"),
    "humo-claro": ("Humo Claro", "neutral"),
    "amarillo": ("Amarillo Cartel", "secondary"),
    "celeste": ("Celeste Neón", "secondary"),
    "naranja": ("Naranja Flúor", "tertiary"),
    "verde": ("Verde Ejecución", "tertiary"),
}


def escala(hexadecimal: str) -> list[str]:
    rgb = [int(hexadecimal[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    tono, _, saturacion = colorsys.rgb_to_hls(*rgb)
    resultado = []
    for claridad in (0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.8, 0.95):
        canales = colorsys.hls_to_rgb(tono, claridad, saturacion)
        resultado.append("#" + "".join(f"{round(c * 255):02X}" for c in canales))
    return resultado


def lista_en(seccion: str, hasta: str) -> list[str]:
    bloque = DESIGN.split(seccion, 1)[1]
    if hasta:
        bloque = bloque.split(hasta, 1)[0]
    return [linea.removeprefix("- ").strip() for linea in bloque.splitlines() if linea.startswith("- ")]


color_meta = {}
for nombre, token in TOKENS["color"].items():
    if nombre == "$type":
        continue
    valor = token["$value"]["hex"].upper()
    etiqueta, rol = NOMBRES[nombre]
    color_meta[nombre] = {
        "role": rol,
        "displayName": etiqueta,
        "canonical": valor,
        "tonalRamp": escala(valor),
    }

reglas = [
    {"name": nombre.strip(), "body": contenido.strip(), "section": "visual"}
    for nombre, contenido in re.findall(r"\*\*(La Regla [^.]+)\.\*\* ([^\n]+)", DESIGN)
]

payload = {
    "schemaVersion": 2,
    "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    "title": "Design System: Huarango",
    "extensions": {
        "colorMeta": color_meta,
        "typographyMeta": {
            "cartel": {"displayName": "Cartel", "purpose": "Nombre HUARANGO en la landing."},
            "titular": {"displayName": "Titular", "purpose": "Bandas y portadas de sección."},
            "cuerpo": {"displayName": "Lectura", "purpose": "Explicaciones y documentación."},
            "codigo": {"displayName": "Código", "purpose": "Monaco, tokens y salida."},
        },
        "shadows": [
            {
                "name": "sombra-letra",
                "value": "0.045em 0.045em 0 #FBFAF6",
                "purpose": "Desfase de rotulación en la palabra principal de la banda naranja; nunca en paneles.",
            }
        ],
        "motion": [
            {"name": "estado", "value": "120ms ease-out", "purpose": "Cambio de tinta en botones y enlaces."},
            {"name": "fase", "value": "220ms por paso", "purpose": "Encendido secuencial de las cuatro fases."},
            {"name": "reducido", "value": "sin animación", "purpose": "La función en vivo llega al resultado final con prefers-reduced-motion."},
        ],
        "breakpoints": [
            {"name": "sm", "value": "640px"},
            {"name": "lg", "value": "1024px"},
        ],
    },
    "components": [
        {
            "name": "CTA sobre fucsia",
            "kind": "button",
            "refersTo": "boton-primario-sobre-fucsia",
            "description": "Acción principal de la primera banda de la landing.",
            "html": '<button class="ds-cta">ESCRIBIR MI PRIMER PROGRAMA</button>',
            "css": ".ds-cta{background:var(--color-tinta);color:var(--color-papel);border:0;border-radius:0;padding:14px 24px;font:800 16px/1 Impact,sans-serif;letter-spacing:.06em;cursor:pointer;transition:background .12s,color .12s}.ds-cta:hover{background:var(--color-amarillo);color:var(--color-tinta)}.ds-cta:focus-visible{outline:3px solid var(--color-amarillo);outline-offset:3px}",
        },
        {
            "name": "Ejecutar",
            "kind": "button",
            "refersTo": "boton-ejecutar",
            "description": "Acción del editor; verde siempre significa ejecución.",
            "html": '<button class="ds-run">▶ EJECUTAR <kbd>Ctrl+Enter</kbd></button>',
            "css": ".ds-run{background:var(--color-verde);color:var(--color-tinta);border:0;border-radius:0;padding:12px 22px;font:800 16px/1 Impact,sans-serif;letter-spacing:.06em;cursor:pointer;transition:background .12s}.ds-run kbd{font:400 12px Consolas,monospace;margin-left:12px;letter-spacing:0}.ds-run:hover{background:var(--color-papel)}.ds-run:focus-visible{outline:3px solid var(--color-amarillo);outline-offset:3px}",
        },
        {
            "name": "Ficha de ejemplo",
            "kind": "card",
            "refersTo": "panel-papel",
            "description": "Afiche seleccionable con banda de fase, resumen y técnica.",
            "html": '<button class="ds-poster"><strong>PROYECTO INTEGRADOR →</strong><span>Calcula el promedio y decide si aprueba.</span></button>',
            "css": ".ds-poster{display:flex;flex-direction:column;min-width:220px;border:2px solid var(--color-tinta);border-radius:0;padding:0;background:var(--color-papel);color:var(--color-tinta);text-align:left;cursor:pointer}.ds-poster strong{display:block;background:var(--color-fucsia);padding:16px;font:900 28px/.95 Impact,sans-serif}.ds-poster span{padding:16px;font:400 15px/1.5 system-ui,sans-serif}.ds-poster:hover strong{padding-bottom:22px}.ds-poster:focus-visible{outline:3px solid var(--color-amarillo);outline-offset:3px}",
        },
        {
            "name": "Fase léxica",
            "kind": "chip",
            "refersTo": "fase-lexico",
            "description": "La tinta amarilla identifica tokens y errores léxicos.",
            "html": '<span class="ds-lex">LÉXICO</span>',
            "css": ".ds-lex{display:inline-block;background:var(--color-amarillo);color:var(--color-tinta);padding:4px 8px;border-radius:0;font:800 13px/1 Impact,sans-serif;letter-spacing:.06em}",
        },
        {
            "name": "Campo de nota",
            "kind": "input",
            "refersTo": "superficie-editor",
            "description": "Entrada de número en la función en vivo.",
            "html": '<label class="ds-nota">NOTA 1<input type="number" value="15" min="0" max="20"/></label>',
            "css": ".ds-nota{display:flex;flex-direction:column;gap:6px;background:var(--color-tinta);color:var(--color-humo-claro);padding:12px 16px;font:800 13px/1 Impact,sans-serif}.ds-nota input{background:var(--color-tinta-2);border:2px solid var(--color-tinta-3);border-radius:3px;padding:4px 8px;color:var(--color-celeste);font:24px Consolas,monospace;width:120px}.ds-nota input:focus-visible{outline:3px solid var(--color-amarillo);outline-offset:3px}",
        },
        {
            "name": "Diagnóstico sintáctico",
            "kind": "custom",
            "refersTo": "fase-sintactico",
            "description": "La fase y posición se leen también como texto, nunca solo como color.",
            "html": '<div class="ds-error"><strong>ERROR SINTÁCTICO · línea 4, columna 25</strong><p>Falta ";" al final de la instrucción.</p></div>',
            "css": ".ds-error{background:var(--color-tinta-2);border:2px solid var(--color-tinta-3);border-radius:0;color:var(--color-papel);font:400 16px/1.5 system-ui,sans-serif}.ds-error strong{display:block;background:var(--color-celeste);color:var(--color-tinta);padding:8px 16px;font:800 13px/1 Impact,sans-serif}.ds-error p{margin:0;padding:12px 16px}",
        },
    ],
    "narrative": {
        "northStar": re.search(r'\*\*Creative North Star: "([^"]+)"\*\*', DESIGN).group(1),
        "overview": DESIGN.split('**Creative North Star: "El Cartel Chicha"**', 1)[1].split("**Key Characteristics:**", 1)[0].strip(),
        "keyCharacteristics": lista_en("**Key Characteristics:**", "## Colors"),
        "rules": reglas,
        "dos": lista_en("### Do:", "### Don't:"),
        "donts": lista_en("### Don't:", ""),
    },
}

salida = ROOT / ".impeccable" / "design.json"
salida.parent.mkdir(parents=True, exist_ok=True)
salida.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Exportado {salida}: {len(color_meta)} colores, {len(payload['components'])} componentes")
