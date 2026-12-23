# 🌌 Nova Hop

Ein-Finger-Arcade-Spiel für Browser und Handy. Du bist ein Funke, der um Planeten kreist.
**Tippen = abspringen** – immer in Richtung der gestrichelten Linie. Fang den nächsten Planeten,
bevor der aktuelle explodiert. Schnelle Sprünge bauen eine Combo auf, Sterne geben Extrapunkte.

**Online spielen: https://rai-hash.github.io/nova-hop/**

## Starten
```bash
python3 -m http.server 8765
```
Dann im Browser `http://localhost:8765` öffnen. Steuerung: Tippen / Klicken / Leertaste, `M` = Ton aus.

## Android-App
Wie man die APK baut und was für den Google Play Store nötig ist: `docs/ANDROID.md`. Datenschutzerklärung: `privacy.html`.

## Was drin ist
- Endloses Spiel mit steigender Schwierigkeit (kleinere Ringe, schnellere Planeten, bewegliche Planeten, kürzere Zündschnur)
- **Daily Challenge**: jeden Tag ein festes Level für alle Spieler (Seed = Datum)
- **PERFECT-Bonus**: wer genau auf die Planetenmitte zielt, bekommt +1, Blitz und Extra-Ton
- Combo-System, Töne in Pentatonik (jeder Treffer klingt musikalisch), Partikel, Screen-Shake, Vibration am Handy
- **10 Schiffe**, jedes mit eigener Form und eigenem Schweif: 6 Kometen per Score gratis (Comet, Ember 15, Mint 30, Violet 50, Gold 75, Rainbow 100), 4 Schiffe (Rocket, Dart, UFO, Diamond) im Shop für Shards ✦
- **6 Planeten-Designs** (Glow, Moon, Terra, Gas giant, Frost, Magma) im Shop
- **9 Welten** von der Erde über Wolken, Stratosphäre, Orbit, Mars, violetten Raum, grünen Nebel und Mond bis zum Saturn
- **Profil auf dem Gerät**: Shards, Skins, Rekorde, tägliche Missionen (3 pro Tag), Tages-Streak mit Bonus
- **6 Welten** mit Ansage und eigener Farbe: Dawn Drift, Violet Reach, Ember Belt, Toxic Nebula, Deep Void, Nova Core
- **Hindernisse**: ab Welt 3 Meteoriten, die über den Flugweg schwingen (Timing!), ab Welt 5 Schwarze Löcher, die den Sprung krümmen und bei Berührung töten
- **Online-Rangliste** (All time + Daily) mit eigenem Namen und Platz-Anzeige nach jeder Runde, Details in `docs/SUPABASE.md`
- Generative Hintergrundmusik (wird pro Welt schneller), passt zu den Treffer-Tönen
- Share-Button (Ergebnis als Text mit Emojis)
- Installierbar als App (PWA, Icons für Android/iPhone) und offline spielbar
- Hübsche Link-Vorschau beim Teilen (WhatsApp, Discord, X ...), Share-Text enthält den Link
- Spiellogik in `game.js`, Grafik in `art.js`, keine Abhängigkeiten
