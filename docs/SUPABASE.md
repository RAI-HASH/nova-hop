# Online-Rangliste (Supabase)

Eigenes Supabase-Projekt `nova-hop` (Region Frankfurt, kostenlos). **Nicht** mit den Projekten fragfrei / ackara-vino mischen.

- Tabelle `public.scores` (ein Eintrag pro Spieler, Modus und Tag, es zählt immer der Bestwert)
- Der Spieler wird über eine zufällige ID in `localStorage` erkannt (keine Konten, keine Passwörter)
- **Lesen**: jeder, aber nur Name, Score, Modus, Tag (die Spieler-ID ist gesperrt)
- **Schreiben**: nur über die Funktion `submit_score(...)`. Sie prüft: Modus, Score 0–3000, Name nur `A-Z a-z 0-9 _ . -` (max. 12 Zeichen), Daily-Datum höchstens 1 Tag neben heute
- Direktes Einfügen, Ändern und Löschen ist für Fremde gesperrt (getestet)
- Der **publishable key** in `game.js` ist absichtlich öffentlich. Geheime Schlüssel (service_role, DB-Passwort) gehören nie in den Code.
- Mit `?debug` werden keine Scores gesendet, außer man hängt `&online` an.

## Grenzen
- Wer die Funktion selbst aufruft, kann sich einen Score bis 3000 eintragen. Echter Betrugsschutz bräuchte eine Server-Prüfung des ganzen Spielverlaufs.
- Namen werden nicht moderiert, nur auf harmlose Zeichen eingeschränkt.
