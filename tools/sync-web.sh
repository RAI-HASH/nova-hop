#!/bin/bash
# Kopiert die Web-Dateien des Spiels nach app/www (das packt Capacitor in die App)
set -e
cd "$(dirname "$0")/.."
rm -rf app/www && mkdir -p app/www/assets
cp index.html game.js art.js manifest.webmanifest icon.svg privacy.html app/www/
cp assets/icon-*.png assets/apple-touch-icon.png app/www/assets/
echo "app/www aktualisiert"
