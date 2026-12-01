# Kasse – Weihnachtsmarkt

Kassensystem als installierbare Web-App (PWA) für iPad und Android-Tablets. Keine Abhängigkeiten zur Laufzeit, kein Server, läuft nach dem ersten Laden **offline**. Aktuelle Version: **v43**.

| Dokument | Inhalt |
|---|---|
| [`ANLEITUNG.md`](ANLEITUNG.md) | Bedienung für Standpersonal und Kassenführung, Checkliste. Auch als PDF: [`pdf/Anleitung-Kasse.pdf`](pdf/Anleitung-Kasse.pdf) |
| [`ONLINE-SICHERUNG.md`](ONLINE-SICHERUNG.md) | Automatische Online-Sicherung einrichten (Google-Script im Drive). Auch als PDF: [`pdf/Online-Sicherung.pdf`](pdf/Online-Sicherung.pdf) |
| [`FINANZAMT.md`](FINANZAMT.md) | Anforderungen des Finanzamts, Recherche mit Quellen, offene Frage TSE, was die App leistet |
| [`ENTWICKLUNG.md`](ENTWICKLUNG.md) | Test- und Live-Version, Tests, Freigabe, Aufbau |
| [`CHANGELOG.md`](CHANGELOG.md) | Änderungsverlauf v1 bis v43 |

## Was die Kasse kann

**Verkaufen**
- Drei Seiten (**Crêpes**, **Burger & Spezi**, **Karten**), je Sparte eigene Kacheln, eigener Bon, eigene Nummer. Sortiment, Preise, MwSt-Sätze und Seiten sind im Bearbeitungsmodus änderbar.
- **Bezahlen** bar (Schnelltasten, „Passend“ bucht sofort, Rückgeld, Spende) oder per **PayPal** (QR-Code). Spende ohne Einkauf. Pfand (Spezi) automatisch.
- **Masken** für Produkte (zum Beispiel Burger: Zutaten abwählen, Extras mit Aufpreis, Soße zur Wahl, Notiz). **Rabatt und Gratis** je Artikel mit einem Tipp, **Mengenrabatt**, „Wie zuletzt“.
- **Bon** mit Nummer, Datum und Uhrzeit, als QR-Code (Online-Bon), E-Mail-Entwurf, PDF und Druck.

**Bestellungen**
- **Bestellnummer** automatisch je Sparte oder **von Hand (Märkchen)** mit Vorschlag; nachträglich änderbar; Bestellprozess je Sparte abschaltbar.
- **Bestellstatus** (Küchenanzeige) über der Kasse, im Reiter „Bestellungen“ und auf einem **zweiten Monitor**: Fertig, abgeholt, Wartezeit, Suche.
- **Töne** mit Klangbibliothek (zum Beispiel Schiffshorn), einzeln schaltbar, bei stummem iPad und mit Musik einstellbar.

**Auswerten und abschließen**
- Einnahmen, Ausgaben, Ergebnis, **Kosten je Produkt**, **Wartezeiten**, **Andrang nach Uhrzeit** – nur in der passwortgeschützten Verwaltung.
- **Kassenstand**, **Kassensturz**, **Tagesabschluss** (fortlaufend nummeriert, alle verkauften Produkte, PDF), Kassenbericht, CSV.
- **Gesamtauswertung** mehrerer Kassen aus deren CSV-Dateien.

**Sicherheit der Daten und Finanzamt**
- Jede Buchung steht sofort im Gerät; **interne Stände** nach jeder Änderung, **Wiederherstellung** nach Absturz, **Speicherdatei** (Chrome/Edge), **Online-Sicherung** (auch iPad), Erinnerung zum Sichern.
- **Änderungsprotokoll** mit Prüfsumme, Prüfliste, Einzelaufzeichnungen (CSV), Verfahrensdokumentation (PDF). **Keine zertifizierte TSE**: siehe `FINANZAMT.md`.

**Design und Betrieb**
- Design (Logo-Lila, Weihnachten mit Schneehaufen und Weihnachtsmarkt, Klassisch), hell/dunkel, eigene Knopffarbe, **Stromsparmodus**.
- Tablet auf einen Stand festlegbar (`…/kasse/#burger`, `#crepes`, `#karten`).
- Daten liegen lokal im jeweiligen Gerät, je Tablet separat (`localStorage` und IndexedDB).

Preise und Produkte stehen als Ausgangssortiment oben in `kasse/app.js` (`STANDS`, Preise in Cent) und lassen sich in der App ändern. Lokal testen: `python3 -m http.server 8000` im Repository-Ordner und `…/kasse-test/` öffnen.
