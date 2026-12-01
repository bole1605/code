# Entwicklung und Betrieb der Kasse

## Zwei Versionen
| Ordner | Adresse | Zweck |
|---|---|---|
| `kasse-test/` | `https://bole1605.github.io/code/kasse-test/` | **Testversion.** Hier entstehen alle Änderungen. Oben orangefarbener Balken „TESTVERSION“, eigener Speicher (keine echten Buchungen). |
| `kasse/` | `https://bole1605.github.io/code/kasse/` | **Live-Version** für die Helfer am Markt. Wird nur durch eine Freigabe verändert. |

Beide Versionen liegen auf derselben Domain, haben aber getrennte Speicher und getrennte Caches. Testbuchungen landen also nie in der Live-Kasse. Das Repository heißt `bole1605/code` (früher `claudecode`).

## Ablauf einer Änderung
1. Änderung in `kasse-test/` (Versionsnummer erhöhen: `tools/bump-version.sh 44`; passt `index.html`, `sw.js` und `app.js` an).
2. `npm test` (Rechentests und Ablauf-Tests im Browser, auch offline). Die Tests laufen außerdem bei jedem Push automatisch bei GitHub.
3. Änderung auf einem eigenen Branch pushen, **Pull Request** anlegen und nach dem Okay zusammenführen (Squash-Merge). Danach ist die Änderung in der Testversion.
4. Auf dem Tablet mit der **Test-Adresse** ausprobieren.
5. **Freigabe** (nur nach ausdrücklichem Okay): `tools/release.sh` führt zuerst die Tests der Testversion aus, kopiert dann `kasse-test` nach `kasse`, entfernt die Test-Kennzeichnung und prüft die Live-Version noch einmal. Das dauert einige Minuten. Das Ergebnis wird per Pull Request zusammengeführt; GitHub Pages liefert es nach ein bis zwei Minuten aus.

## Änderungsstopp am Markt
Ab dem Vorabend keine Freigaben mehr, außer Notfall-Korrekturen. Während des Markts nie die Live-Version ändern: Die App lädt sich auf den Tablets beim nächsten Start selbst neu.

## Zurück zur vorherigen Live-Version
Jede Freigabe ist ein eigener Commit. Zurücknehmen: den Commit der Freigabe zurücksetzen („Revert“) und neu veröffentlichen. Die Tablets holen sich die ältere Version beim nächsten Start.

## Tests
- `npm test` – alles (Rechentests, Ablauf-Tests für `kasse-test` und `kasse`; zusammen einige Minuten)
- `npm run test:unit` – nur die Rechenfunktionen (`logic.js`, 24 Tests)
- `npm run test:e2e` – Ablauf-Tests der Testversion (55 Tests, Chromium mit Playwright)
- Neue Ablauf-Tests laufen erst gegen eine Version, die die Funktion enthält (Schutz in `tests/e2e.js`); so bleibt die Live-Version testbar, bis sie freigegeben ist.
- Der Test „Offline-Betrieb“ stellt sicher, dass die App ohne Netz startet. Er hätte den leeren Service Worker von v5 bis v17 erkannt.
- Tests dürfen nicht an feste Kalendertage gebunden sein: Der Bestellspeicher verwirft Bestellungen, die älter als 24 Stunden sind.
- Einmalig einrichten: `npm install` und `npx playwright install chromium`.

## Dokumentation als PDF
- `npm run docs:pdf` erzeugt aus `docs/ANLEITUNG.md` und `docs/ONLINE-SICHERUNG.md` die Dateien `docs/pdf/Anleitung-Kasse.pdf` und `docs/pdf/Online-Sicherung.pdf` (benötigt `pandoc` und das Playwright-Chromium).
- Nach jeder Änderung an der Anleitung neu erzeugen und mit einchecken.

## Aufbau
- `index.html`, `styles.css` – Oberfläche
- `app.js` – Verkauf, Bon, Bestellungen, Verwaltung, Auswertungen, Tagesabschluss, Speichern und Sicherung, Masken
- `logic.js` – reine, getestete Funktionen (Wechselgeld, Kassenstand, MwSt., PayPal-Link, PDF, CSV lesen und zusammenführen, Prüfsumme und Änderungsprotokoll, Texte für Tagesabschluss und Verfahrensdokumentation)
- `sound.js` (Töne), `theme.js` (Design, Schnee), `display.html` (Bestellanzeige), `bon.html` (Online-Bon), `qrcode.js` (QR-Code, MIT-Lizenz, Kazuhiko Arase)
- `sw.js` – Service Worker (Offline), `manifest.webmanifest`
- Speicher je Version: `localStorage` (`kasse-v2` bzw. `kasse-test-v2`, dazu `…-orders` Bestellungen, `…-audit` Änderungsprotokoll, `…-defekt` beiseite gelegte unlesbare Daten) und IndexedDB `kasse-auto-<Schlüssel>` (interne Stände, Speicherdatei-Zugriff)
- Kein Server. Optional sendet die Kasse Sicherungen an eine vom Betreiber festgelegte Adresse (`ONLINE-SICHERUNG.md`).
