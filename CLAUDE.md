# Nova Hop

Eigenständiges Spiel-Projekt. **Nicht mit anderen Projekten mischen** (Anzeigenhafen, ACKARA, Fragfrei usw. sind tabu).

- Antworten auf Deutsch, locker; Nutzer ist Linux-/Git-Anfänger.
- Stack: reines HTML5 Canvas + JavaScript, keine Abhängigkeiten, kein Build-Schritt.
- Dateien: `index.html` (Menüs/CSS), `game.js` (Spiellogik, Profil, Shop, Missionen), `art.js` (Grafik: Welten-Hintergründe, Schiffe, Schweife, Planeten-Designs), `sw.js` (Offline-Cache), `manifest.webmanifest`, `icon.svg`.
- Lokal testen: `python3 -m http.server 8765` im Projektordner, dann `http://localhost:8765/?debug` (Debug-Modus gibt `window.NH` frei, `NH.auto = true` lässt einen Bot spielen).
- Daily Challenge: Seed = Datum, alle Spieler bekommen dasselbe Level. Die Reihenfolge der `rng()`-Aufrufe in `genPlanet()` nicht ändern, sonst ändern sich alte Levels.
- Design-Ideen und Plan: `docs/DESIGN.md`.
- Online: GitHub Pages, Branch `master`, https://rai-hash.github.io/nova-hop/ (aktualisiert sich nach jedem Push automatisch, dauert ca. 1 Minute). Bei Code-Änderungen `CACHE` in `sw.js` hochzählen.
- Android: `app/` (Capacitor), Build mit `tools/build-apk.sh debug`, JDK + SDK liegen in `~/Android-Tools` (nicht in Git). Details `docs/ANDROID.md`. Keystore/Passwörter nie in Dateien oder Git.
