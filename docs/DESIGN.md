# Nova Hop – Design & Plan

## Warum das viral werden *kann* (Checkliste)
- [x] Regeln in 3 Sekunden verstanden (ein Tipp)
- [x] Runde dauert 20–60 Sekunden, sofortiger Neustart ("noch ein Versuch")
- [x] Fühlt sich gut an: Töne, Partikel, Shake, Vibration, Combo
- [x] Tod ist immer "mein Fehler", nie unfair
- [x] Daily Challenge (gleiches Level für alle) -> Vergleichen, jeden Tag wiederkommen
- [x] Teilen-Button mit kurzem Text-Ergebnis (wie bei Wordle)
- [x] Läuft ohne Installation im Browser, auch offline (PWA)
- [x] Online-Rangliste (Supabase)
- [x] Skins / Schweif-Farben freischalten
- [x] Mehrere Welten mit Ansage, generative Musik
- [x] Welten mit eigener Spielregel (Meteoriten, Schwarze Löcher)
- [x] Grind-Schleife: Shards ✦ pro Runde, Shop (Schiffe + Planeten-Designs), 3 Tagesmissionen, Tages-Streak, "X bis zum Rekord" und Fortschrittsbalken zum nächsten Shop-Ziel
- [x] 9 Welten (Erde → Saturn), erwachsener, dunkler Look; jedes Schiff mit eigenem Schweif
- [ ] Echte, komponierte Musik
- [ ] Kurze Gameplay-Clips (Replay-Export) für TikTok/Shorts
- [ ] Spieler-Tests mit echten Menschen (das Wichtigste!)

## Roadmap
1. Spielgefühl mit Freunden testen, Schwierigkeit nachjustieren
2. Auf itch.io veröffentlichen (kostenlos, Browser-Spiel hochladen)
3. Handy: mit Capacitor als Android-App verpacken, später iOS
4. Steam: mit Electron oder Tauri verpacken (einmalig 100 $ Gebühr)
5. Rangliste + Konten mit Supabase

## Ehrlicher Stand
Das ist ein spielbarer erster Prototyp. Ob ein Spiel viral geht, entscheidet sich an echten
Spielern, nicht an der Anzahl der Features. Nächster sinnvoller Schritt: andere Leute testen lassen.

## Balance (gemessen, nicht geraten)
Mit einem Test-Bot, der mit zufälliger Zeit-Abweichung (σ) springt (Debug-Modus, `NH.step` / `NH.launch`), 40–60 Runden je Stufe:

| Spielertyp (σ) | Ø Score | Ø Perfect-Quote |
|---|---|---|
| perfekt (0 s) | ~130 | 92 % |
| sehr gut (0,05 s) | ~80 | 37 % |
| gut (0,1 s) | ~40 | 21 % |
| Gelegenheitsspieler (0,2 s) | ~9 | 16 % |

Anpassungen daraus: großzügigere Fang-Toleranz und langsamere Planeten am Anfang (werden später enger/schneller).
Skin-Schwellen (15/30/50/75/100) passen dazu: Ember nach wenigen Runden, Rainbow nur für sehr gute Spieler.
