"""Recortes de las capturas reales de la interfaz para la presentación.

Las capturas salen de la verificación en navegador del paquete (navegador.json + capturas/*.png, tomadas con
deviceScaleFactor 2 sobre la demo Docker). Este script no dibuja nada: recorta rectángulos fijos sin cambiar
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
RECORTES = {
    "ui-landing": ("landing.png", None, "Inicio: presentación y función en vivo"),
    "ui-aprende": ("aprende.png", None, "Aprende: lecciones por actos"),
    "ui-docs": ("docs.png", None, "Documentación del lenguaje"),
    "ui-editor": ("aprobado.png", None, "Editor con el programa aprobado ejecutado"),
    "ui-aprobado-notas": ("aprobado.png", (620, 370, 1260, 600), "Notas 15, 14, 16, 17"),
    "ui-aprobado-terminal": ("aprobado.png", (620, 1780, 1520, 1950), "Terminal: APROBADO"),
    "ui-desaprobado-notas": ("desaprobado.png", (620, 370, 1260, 600), "Notas 8, 10, 9, 7"),
    "ui-desaprobado-terminal": ("desaprobado.png", (620, 1780, 1520, 1950), "Terminal: DESAPROBADO"),
    "ui-adicional-notas": ("adicional.png", (620, 370, 1260, 600), "Notas 11, 10, 08, 09"),
    "ui-adicional-terminal": ("adicional.png", (620, 1780, 1520, 1950), "Terminal: DESAPROBADO"),
    "ui-tokens": ("tokens.png", (0, 0, 2380, 850), "Pestaña Tokens"),
    "ui-variables": ("variables.png", (0, 0, 2380, 640), "Pestaña Variables"),
    "ui-traza": ("traza.png", (0, 0, 2380, 900), "Pestaña Traza LALR: primeros pasos"),
    "ui-traza-aceptar": ("traza-aceptar.png", (0, 1812, 2380, 2024), "Pestaña Traza LALR: aceptación"),
    "ui-ast": ("ast.png", (3000, 190, 3830, 1300), "Panel Árbol: AST de x = (2 + 3) * 4"),
    "ui-flujo": ("flujo.png", (3010, 180, 3830, 920), "Panel Flujo: MIENTRAS con SI/SINO"),
    "ui-error-lexico": ("error-lexico.png", (616, 1580, 2996, 1815), "Problemas: error léxico"),
    "ui-error-sintactico": ("error-sintactico.png", (616, 1580, 2996, 1815), "Problemas: error sintáctico"),
    "ui-bucle-limite": ("bucle-limite.png", (616, 1580, 2996, 1815), "Problemas: límite de pasos"),
    "ui-marca-error": ("error-sintactico.png", (620, 268, 1180, 385), "Subrayado real del error"),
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
