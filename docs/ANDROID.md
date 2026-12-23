# Nova Hop als Android-App

Das Spiel wird mit [Capacitor](https://capacitorjs.com) in eine Android-App verpackt: Die Web-Dateien liegen **in** der App, sie läuft also auch offline. Nur die Online-Rangliste braucht Internet.

## Was wo liegt
- `app/` – Capacitor-Projekt (`app/android/` ist das Android-Studio-Projekt)
- `tools/build-apk.sh` – baut die App (`debug` oder `release`)
- `tools/sync-web.sh` – kopiert die Web-Dateien nach `app/www`
- `tools/make-android-icons.py` – erzeugt Launcher-Icons + Startbild aus `icon.svg`
- `~/Android-Tools/` – **außerhalb** des Projekts: JDK 21 + Android SDK (ca. 1,5 GB, nicht in Git)

## APK bauen (zum Testen)
```bash
./tools/build-apk.sh debug
```
Ergebnis: `app/android/app/build/outputs/apk/debug/app-debug.apk` (ca. 5 MB).
Installieren: Datei aufs Handy kopieren (Kabel, Cloud, Mail), antippen, "Apps aus unbekannten Quellen" einmal erlauben.
Mit Kabel und USB-Debugging geht auch: `~/Android-Tools/sdk/platform-tools/adb install -r app-debug.apk`

Nach jeder Änderung an `index.html` / `game.js` einfach noch einmal bauen.

## Für den Google Play Store
Die Debug-APK ist **nicht** für den Store. Du brauchst:

1. **Google-Play-Entwicklerkonto** (einmalig ca. 25 USD, Identitätsprüfung). Auf <https://play.google.com/console> anlegen. Neue private Konten müssen nach den (aktuellen) Google-Regeln erst einen **Closed Test** mit mindestens ca. 12 Testern über 14 Tage laufen lassen, bevor die App öffentlich werden darf. Regeln vorher auf der Google-Seite prüfen, sie ändern sich.
2. **Signaturschlüssel (Keystore)** anlegen. Das Passwort legst und tippst **du** selbst ein, es gehört nie in Git oder in Dateien im Projekt:
   ```bash
   ~/Android-Tools/jdk/bin/keytool -genkeypair -v -keystore ~/novahop-release.jks -alias novahop -keyalg RSA -keysize 2048 -validity 10000
   ```
   Den Keystore **und** das Passwort sicher sichern (Passwortmanager, zweite Kopie). Ohne sie kannst du die App nie mehr aktualisieren. (Bei "Play App Signing" hält Google den eigentlichen Schlüssel, du brauchst trotzdem einen Upload-Schlüssel.)
3. **Release-Datei (`.aab`)** bauen und signieren: `./tools/build-apk.sh release`, dann die `.aab` mit dem Keystore signieren (Gradle-Signing-Konfiguration in `app/android/app/build.gradle`, mit Passwörtern aus Umgebungsvariablen, nicht aus Dateien).
4. **Store-Eintrag**: Name, Kurz-/Langbeschreibung, App-Icon 512×512 (`assets/icon-512.png`), Feature-Grafik 1024×500, mindestens 2 Handy-Screenshots, Kategorie "Spiele > Arcade".
5. **Datenschutzerklärung**: `privacy.html` (online unter <https://rai-hash.github.io/nova-hop/privacy.html>). In der Play Console zusätzlich das Formular "Datensicherheit" ausfüllen: Name (Anzeigename) und Spielstand werden gesendet, keine Werbung, kein Tracking.
6. **Altersfreigabe-Fragebogen** (IARF) und Zielgruppe (nicht für Kinder unter 13 ausgelegt, wie in der Datenschutzerklärung).
7. Google prüft die App (meist wenige Tage).

## Alternativen ohne Play-Store-Gebühr
- APK auf <https://itch.io> zum Download anbieten (kostenlos, Android-APKs sind erlaubt)
- APK-Link direkt verschicken
- Handy-Installation über Chrome: Seite öffnen, Menü, "Zum Startbildschirm hinzufügen"

## Was NICHT getestet ist
Die APK wurde gebaut und per Werkzeug geprüft (Paketname, Berechtigung nur Internet, Spiel-Dateien enthalten, Icons, Hochformat), aber **noch nicht auf einem echten Handy oder Emulator gestartet**. Bitte einmal auf einem Handy installieren und eine Runde spielen, bevor irgendetwas veröffentlicht wird.
