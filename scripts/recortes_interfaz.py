"""Recortes de las capturas reales de la interfaz para la presentación.

Las capturas salen de capturar_interfaz.mjs (navegador.json + capturas/*.png, tomadas con deviceScaleFactor 2
sobre la demo Docker). Este script no dibuja nada: recorta rectángulos fijos sin cambiar
píxeles, guarda el original intacto y registra rectángulo y sha256 del original en interfaz.json.

    python scripts/recortes_interfaz.py --evidencias <carpeta-con-navegador.json> --salida <carpeta>/interfaz
"""

import argparse
import hashlib
import json
import shutil
from pathlib import Path

from PIL import Image

ESCALA = 2  # deviceScaleFactor de las capturas: 2 px de imagen por px CSS.

# id: (captura original, rectángulo en px de la imagen o None para la captura completa, qué muestra)
# capturar_interfaz.mjs ya fotografía cada área por el rectángulo de su elemento en el DOM; aquí se nombran y, si
# el área tiene fondo vacío (paneles con pocas filas), se recorta sin cambiar píxeles.
RECORTES = {
    "ui-landing": ("landing.png", None, "Inicio: presentación y función en vivo"),
    "ui-aprende": ("aprende.png", None, "Aprende: lecciones por actos"),
    "ui-docs": ("docs.png", None, "Documentación del lenguaje"),
    "ui-editor": ("editor.png", None, "Editor con el programa aprobado ejecutado"),
    "ui-aprobado-notas": ("aprobado-notas.png", None, "Notas 15, 14, 16, 17"),
    "ui-aprobado-terminal": ("aprobado-terminal.png", None, "Terminal: APROBADO"),
    "ui-desaprobado-notas": ("desaprobado-notas.png", None, "Notas 8, 10, 9, 7"),
    "ui-desaprobado-terminal": ("desaprobado-terminal.png", None, "Terminal: DESAPROBADO"),
    "ui-adicional-notas": ("adicional-notas.png", None, "Notas 11, 10, 08, 09"),
    "ui-adicional-terminal": ("adicional-terminal.png", None, "Terminal: DESAPROBADO"),
    "ui-tokens": ("panel-tokens.png", None, "Pestaña Tokens"),
    "ui-variables": ("panel-variables.png", (0, 0, 1740, 560), "Pestaña Variables"),
    "ui-traza": ("panel-traza.png", (0, 0, 1740, 900), "Traza LALR: primeros pasos"),
    "ui-traza-aceptar": ("panel-traza-aceptar.png", (0, 984, 1740, 1684), "Traza LALR: aceptación"),
    "ui-arbol": ("ventana-arbol-zoom.png", None, "Árbol del programa oficial: una tarjeta por objeto"),
    "ui-arbol-completo": ("ventana-arbol.png", None, "El árbol completo, ajustado a la ventana"),
    "ui-arbol-plegado": ("ventana-arbol-plegado.png", (0, 0, 1040, 560), "Plegar: cada sentencia queda como una rama"),
    # La vista Texto del programa oficial, partida en dos columnas por un borde de línea (24 px + 23 × 48 px).
    "ui-texto-a": ("ventana-texto.png", (0, 0, 654, 1128), "Vista Texto: primera mitad"),
    "ui-texto-b": ("ventana-texto.png", (0, 1128, 654, 2208), "Vista Texto: segunda mitad"),
    "ui-flujo": ("ventana-flujo.png", None, "Vista Flujo: el AST como diagrama"),
    "ui-sesion6-arbol": ("sesion6-arbol.png", (0, 0, 3200, 1400), "2 + (z − 1) y 3 + 4 * 2 en la vista Árbol"),
    "ui-pantalla-completa": ("pantalla-completa.png", None, "El compilador a pantalla completa desde el editor"),
    "ui-auto-variables": ("autocompletado-variables.png", None, "«no» → la variable nota"),
    "ui-auto-plantillas": ("autocompletado-plantillas.png", None, "«si» → plantillas SI, SI SINO, SINO"),
    "ui-auto-dentro": ("autocompletado-dentro.png", None, "Dentro del SI: «imp» → imprimir(valor);"),
    "ui-error-lexico": ("error-lexico-problemas.png", (0, 0, 1740, 170), "Problemas: error léxico"),
    "ui-error-sintactico": ("error-sintactico-problemas.png", (0, 0, 1740, 170), "Problemas: error sintáctico"),
    "ui-bucle-limite": ("bucle-limite-problemas.png", (0, 0, 1740, 170), "Problemas: límite de pasos"),
    "ui-marca-error": ("error-marca.png", None, "Subrayado real del error en la línea 3"),
    "ui-editor-390": ("editor-390.png", None, "Celular, 390 px"),
}


def sha256(ruta):
    return hashlib.sha256(ruta.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--evidencias", required=True, help="Carpeta con navegador.json y capturas/")
    parser.add_argument("--salida", required=True)
    args = parser.parse_args()
    origen = Path(args.evidencias)
    destino = Path(args.salida)
    navegador = json.loads((origen / "navegador.json").read_text(encoding="utf-8"))
    if navegador["total"] != navegador["aprobados"] or navegador["errores_consola"]:
        raise RuntimeError("La verificación en navegador no está completa; no se usan sus capturas")
    tomadas = {c["archivo"] for c in navegador["capturas"]}
    destino.mkdir(parents=True, exist_ok=True)
    manifiesto = []
    for ident, (archivo, caja, descripcion) in RECORTES.items():
        if archivo not in tomadas:
            raise RuntimeError(f"{archivo} no figura entre las capturas verificadas")
        original = origen / "capturas" / archivo
        with Image.open(original) as imagen:
            if caja and not (caja[2] <= imagen.width and caja[3] <= imagen.height):
                raise RuntimeError(f"{ident}: el rectángulo {caja} sale de {archivo} ({imagen.size})")
            if caja:
                imagen.crop(caja).save(destino / f"{ident}.png")
            else:
                shutil.copy2(original, destino / f"{ident}.png")
        with Image.open(destino / f"{ident}.png") as hecho:
            ancho, alto = hecho.size
        manifiesto.append(
            {
                "id": ident,
                "tipo": "interfaz",
                "imagen": f"{ident}.png",
                "descripcion": descripcion,
                "original": archivo,
                "rectangulo": list(caja) if caja else None,
                "sha256_original": sha256(original),
                "sha256_imagen": sha256(destino / f"{ident}.png"),
                "ancho_css": ancho / ESCALA,
                "alto_css": alto / ESCALA,
                "operacion": "recorte sin cambiar píxeles" if caja else "captura completa sin cambios",
            }
        )
    resumen = {
        "base": navegador["base"],
        "escenarios": navegador["total"],
        "aprobados": navegador["aprobados"],
        "escala": ESCALA,
        "capturas": manifiesto,
    }
    (destino / "interfaz.json").write_text(json.dumps(resumen, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"recortes": len(manifiesto), "escenarios": navegador["total"]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
