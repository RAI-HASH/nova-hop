#!/bin/bash
# Erzeugt alle PNG-Bilder (App-Icons + Teilen-Vorschau) aus den SVG-Vorlagen. Benötigt: rsvg-convert
set -e
cd "$(dirname "$0")/.."
rsvg-convert -w 192 -h 192 icon.svg -o assets/icon-192.png
rsvg-convert -w 512 -h 512 icon.svg -o assets/icon-512.png
rsvg-convert -w 180 -h 180 icon.svg -o assets/apple-touch-icon.png
rsvg-convert -w 512 -h 512 tools/icon-maskable.svg -o assets/icon-maskable-512.png
rsvg-convert -w 1200 -h 630 tools/og-image.svg -o assets/og-image.png
echo "fertig"
