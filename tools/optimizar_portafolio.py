"""Optimiza fotos para el portafolio de la web de KAZE.

Uso (desde la carpeta kaze-site, en PowerShell):

    python tools/optimizar_portafolio.py

Toma cada foto de la carpeta `portafolio-originales/` (JPG, PNG, WEBP, HEIC no)
y crea dos versiones ligeras en formato WEBP:

    kaze-site-local/assets/portfolio/<nombre>.webp         (grande, max 1600 px)
    kaze-site-local/assets/portfolio/thumbs/<nombre>.webp  (miniatura, max 640 px)

Al final imprime la linea que hay que copiar en
`kaze-site-local/assets/portfolio/portfolio.js` para cada foto nueva.

Tambien acepta rutas de archivos sueltos:

    python tools/optimizar_portafolio.py "C:/fotos/letrero nuevo.jpg"

Requiere Pillow:  python -m pip install pillow
"""

import sys
import re
import unicodedata
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("Falta Pillow. Instala con:  python -m pip install pillow")

RAIZ = Path(__file__).resolve().parent.parent
ENTRADA = RAIZ / "portafolio-originales"
SALIDA = RAIZ / "kaze-site-local" / "assets" / "portfolio"
MINIS = SALIDA / "thumbs"
EXTENSIONES = {".jpg", ".jpeg", ".png", ".webp"}

GRANDE = 1600
MINI = 640


def nombre_web(nombre: str) -> str:
    """'Letrero Taquería #2.JPG' -> 'letrero-taqueria-2'"""
    base = unicodedata.normalize("NFKD", Path(nombre).stem)
    base = base.encode("ascii", "ignore").decode("ascii").lower()
    base = re.sub(r"[^a-z0-9]+", "-", base).strip("-")
    return base or "foto"


def guardar(img: Image.Image, lado_max: int, destino: Path, calidad: int) -> None:
    copia = img.copy()
    copia.thumbnail((lado_max, lado_max), Image.LANCZOS)
    copia.save(destino, "WEBP", quality=calidad, method=6)


def procesar(origen: Path, nombre: str | None = None) -> str:
    nombre = nombre or nombre_web(origen.name)
    with Image.open(origen) as img:
        img = ImageOps.exif_transpose(img)  # respeta la rotacion del celular
        img = img.convert("RGB")
        guardar(img, GRANDE, SALIDA / f"{nombre}.webp", 82)
        guardar(img, MINI, MINIS / f"{nombre}.webp", 76)
    kb = (SALIDA / f"{nombre}.webp").stat().st_size // 1024
    print(f"  OK  {origen.name}  ->  {nombre}.webp  ({kb} KB)")
    return nombre


def main(argumentos: list[str]) -> None:
    SALIDA.mkdir(parents=True, exist_ok=True)
    MINIS.mkdir(parents=True, exist_ok=True)

    if argumentos:
        archivos = [Path(a) for a in argumentos]
    else:
        if not ENTRADA.exists():
            ENTRADA.mkdir()
            print(f"Cree la carpeta {ENTRADA}. Pon ahi tus fotos y vuelve a correr el script.")
            return
        archivos = sorted(p for p in ENTRADA.iterdir() if p.suffix.lower() in EXTENSIONES)

    if not archivos:
        print(f"No hay fotos en {ENTRADA}.")
        return

    print(f"Optimizando {len(archivos)} foto(s)...")
    nuevos = [procesar(a) for a in archivos]

    print("\nCopia estas lineas en kaze-site-local/assets/portfolio/portfolio.js")
    print("(dentro de la lista, y cambia la categoria y los textos):\n")
    for n in nuevos:
        print(f'  {{ foto: "{n}.webp", categoria: "letreros", es: "Descripcion en espanol", en: "English description" }},')


if __name__ == "__main__":
    main(sys.argv[1:])
