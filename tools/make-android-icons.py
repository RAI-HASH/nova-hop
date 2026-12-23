#!/usr/bin/env python3
"""Erzeugt Android-Launcher-Icons und Startbild aus den SVG-Vorlagen (benötigt rsvg-convert + Pillow)."""
import subprocess, io, pathlib
from PIL import Image, ImageDraw

root = pathlib.Path(__file__).resolve().parent.parent
res = root / 'app/android/app/src/main/res'
BG = (5, 6, 15, 255)

def svg(path, size):
    png = subprocess.run(['rsvg-convert', '-w', str(size), '-h', str(size), str(root / path)], check=True, capture_output=True).stdout
    return Image.open(io.BytesIO(png)).convert('RGBA')

# Adaptive-Vordergrund (108 dp) + Altgeräte-Icons (48 dp), je Dichte
for name, scale in {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}.items():
    d = res / f'mipmap-{name}'
    svg('tools/icon-foreground.svg', int(108 * scale)).save(d / 'ic_launcher_foreground.png')
    legacy = svg('icon.svg', int(48 * scale))
    legacy.save(d / 'ic_launcher.png')
    mask = Image.new('L', legacy.size, 0); ImageDraw.Draw(mask).ellipse((0, 0, legacy.size[0] - 1, legacy.size[1] - 1), fill=255)
    round_img = Image.new('RGBA', legacy.size, (0, 0, 0, 0)); round_img.paste(legacy, (0, 0), mask); round_img.save(d / 'ic_launcher_round.png')

# Startbild: dunkel mit Logo in der Mitte (gleiche Größen wie die vorhandenen Dateien)
logo_full = svg('icon.svg', 512)
for f in list(res.glob('drawable*/splash.png')):
    w, h = Image.open(f).size
    img = Image.new('RGBA', (w, h), BG)
    s = int(min(w, h) * 0.28)
    logo = logo_full.resize((s, s), Image.LANCZOS)
    img.paste(logo, ((w - s) // 2, (h - s) // 2), logo)
    img.convert('RGB').save(f)
print('Android-Icons und Startbild erzeugt')
