"""Prepara tus fotos para la página: las deja nítidas, livianas y sin datos privados.

Uso:
  1. Pon tus fotos (JPG, PNG o HEIC convertido) en la carpeta  fotos-originales/
     con estos nombres: trabajo-1.jpg ... trabajo-6.jpg
  2. Ejecuta:  python optimizar_fotos.py
  3. Se crean en img/ las versiones 800 px y 1600 px (para pantallas HD),
     en WebP y JPG, recortadas a 4:3 y SIN metadatos (se borra la ubicación GPS).
"""
import os, sys
from PIL import Image, ImageOps

ORIGEN, DESTINO = "fotos-originales", "img"
os.makedirs(DESTINO, exist_ok=True)
if not os.path.isdir(ORIGEN):
    os.makedirs(ORIGEN)
    sys.exit(f"Creé la carpeta {ORIGEN}/. Pon ahí tus fotos (trabajo-1.jpg ... trabajo-6.jpg) y vuelve a ejecutar.")

hechas = 0
for archivo in sorted(os.listdir(ORIGEN)):
    nombre, ext = os.path.splitext(archivo)
    if ext.lower() not in (".jpg", ".jpeg", ".png", ".webp"):
        continue
    with Image.open(os.path.join(ORIGEN, archivo)) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")      # gira bien la foto del celular
        for ancho in (800, 1600):
            alto = ancho * 3 // 4
            recorte = ImageOps.fit(im, (ancho, alto), Image.LANCZOS)  # recorte 4:3 centrado
            # Guardar sin EXIF: elimina GPS, modelo del celular y fecha
            recorte.save(os.path.join(DESTINO, f"{nombre}-{ancho}.webp"), "WEBP", quality=82, method=6)
            recorte.save(os.path.join(DESTINO, f"{nombre}-{ancho}.jpg"), "JPEG", quality=85, optimize=True, progressive=True)
    hechas += 1
    print("Lista:", archivo)
print(f"{hechas} foto(s) preparadas en {DESTINO}/")
