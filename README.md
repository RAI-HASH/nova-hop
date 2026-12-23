# 🌌 Nova Hop

Ein-Finger-Arcade-Spiel für Browser und Handy. Du bist ein Funke, der um Planeten kreist.
**Tippen = abspringen** – immer in Richtung der gestrichelten Linie. Fang den nächsten Planeten,
bevor der aktuelle explodiert. Schnelle Sprünge bauen eine Combo auf, Sterne geben Extrapunkte.

## Starten
```bash
python3 -m http.server 8765
```
Dann im Browser `http://localhost:8765` öffnen. Steuerung: Tippen / Klicken / Leertaste, `M` = Ton aus.

## Was drin ist
- Endloses Spiel mit steigender Schwierigkeit (kleinere Ringe, schnellere Planeten, bewegliche Planeten, kürzere Zündschnur)
- **Daily Challenge**: jeden Tag ein festes Level für alle Spieler (Seed = Datum)
- Combo-System, Töne in Pentatonik (jeder Treffer klingt musikalisch), Partikel, Screen-Shake, Vibration am Handy
- Share-Button (Ergebnis als Text mit Emojis)
- Installierbar als App (PWA) und offline spielbar
- Alles in einer Datei `game.js`, keine Abhängigkeiten
