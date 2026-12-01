# Kasse und Finanzamt – Anforderungen und was die App dazu leistet

Stand: Version v43, Recherche Ende November 2026. **Das ist keine Steuerberatung.** Die Aussagen stammen aus Merkblättern der Finanzverwaltung, IHKs und Fachportalen (Quellen unten). Teile davon sind unterschiedlich dargestellt oder können sich geändert haben. Bitte vor dem Einsatz mit der Verwaltung der Kirchengemeinde, einem Steuerberater oder dem Finanzamt klären.

## Was die Recherche ergeben hat

1. **Keine Pflicht, eine elektronische Kasse zu benutzen.** Wer eine **offene Ladenkasse** führt (Bargeld in einer Kasse, ohne elektronisches Aufzeichnungssystem), muss keine Registrierkasse haben. Auch Vereine und Gemeinden dürfen bei Festen eine offene Ladenkasse nutzen.
2. **Offene Ladenkasse: täglicher Kassenbericht.** Die Tageseinnahmen werden aus dem tatsächlich gezählten Kassenbestand zurückgerechnet (Kassensturz). Empfohlen: ein fortlaufend nummerierter Kassenbericht pro Tag. Der Einzelaufzeichnungspflicht kann man sich nicht allein mit „viele Bargeschäfte“ entziehen; die Ausnahmen sind eng.
3. **Wer ein elektronisches Aufzeichnungssystem benutzt, braucht eine TSE.** Nach § 146a AO und der Kassensicherungsverordnung (KassenSichV) müssen digitale Grundaufzeichnungen mit einer zertifizierten **technischen Sicherheitseinrichtung (TSE)** geschützt werden (Hardware-Modul oder Cloud-TSE). Dazu kommen die **Belegausgabepflicht** (Beleg sofort ausstellen und anbieten; der Kunde muss ihn nicht mitnehmen) und die **Meldepflicht** (Kasse beim Finanzamt melden; zum Stand der elektronischen Meldung weichen die Quellen voneinander ab).
4. **GoBD:** Aufzeichnungen müssen vollständig, richtig, zeitnah, geordnet und **unveränderbar** sein; jede Änderung muss nachvollziehbar protokolliert werden. Gebraucht werden eine **Verfahrensdokumentation**, eine nachvollziehbare **Datensicherung** und die **Aufbewahrung** (je nach Unterlage 8 bzw. 10 Jahre). Prüfer können unangekündigt eine **Kassen-Nachschau** durchführen.
5. **Belegangaben (Kleinbetragsrechnung bis 250 €):** Name und Anschrift des Verkäufers, Datum, Menge und Art der Leistung, Entgelt und Steuerbetrag mit Steuersatz (oder ein Hinweis, dass keine Umsatzsteuer ausgewiesen wird).
6. **Vereinsfeste:** Der Verein wird bei einem Fest regelmäßig unternehmerisch tätig; Einnahmen und Ausgaben des Festes sind getrennt festzuhalten. Für Kirchengemeinden gelten Besonderheiten (zum Beispiel Betrieb gewerblicher Art); das klärt die Verwaltung der Kirchengemeinde.

## Offene Frage, die vor dem Markt geklärt werden sollte

**Gilt diese Web-App als „elektronisches Aufzeichnungssystem“, für das eine TSE nötig ist?** Das ließ sich aus den Quellen nicht verbindlich beantworten. Die App enthält **keine** zertifizierte TSE und ist **keine** zertifizierte Registrierkasse; sie kann das auch nicht selbst werden (die Zertifizierung betrifft Hardware oder Cloud-Dienst eines Anbieters). Fragen Sie bei der Verwaltung der Kirchengemeinde oder beim Finanzamt nach:

- Genügt für das Fest eine **offene Ladenkasse** mit Tagesabschluss, Zählprotokoll und Einzelbons, wobei die App nur als Rechenhilfe dient?
- Oder wird die App als elektronische Kasse bewertet, und die Gemeinde braucht eine **zertifizierte Kasse mit TSE** (die Kasse eines Anbieters oder ein Cloud-TSE-Dienst)?
- Gibt es für Feste der Gemeinde Erleichterungen oder eine Befreiung (Antrag nach § 148 AO)?

## Was die App dazu bietet (v43)

| Anforderung | In der App |
|---|---|
| Einzelaufzeichnung jeder Buchung | Jeder Bon wird mit Nummer, Zeit, Positionen, Zahlart gespeichert. Export **„Einzelaufzeichnungen (CSV)“**: eine Zeile je Position. |
| Fortlaufende, lückenlose Nummern | Bon-Nummern laufen durch. Stornierte Bons bleiben mit Nummer erhalten; im Tagesabschluss steht der Bon-Bereich (Nr. von bis). |
| Nichts löschen, nur stornieren | Fehlbuchungen werden storniert, nicht gelöscht. „Alle Buchungen löschen“ fragt vorher nach einer Sicherung (wenn es neue Buchungen seit der letzten gibt), legt einen internen Stand an und wird protokolliert. |
| Unveränderbarkeit und Nachvollziehbarkeit | **Änderungsprotokoll** mit Prüfsumme (SHA-256), jeder Eintrag mit dem vorherigen verkettet. Erfasst: Buchungen, Spenden, Stornos, Bestellnummern, Preis- und Produktänderungen, Ausgaben, Einlagen/Entnahmen, Kassensturz, Abschlüsse, Sicherungen, Einstellungen, Passwort. „Protokoll prüfen“ zeigt, ob etwas verändert wurde. Die Prüfsumme steht auch im Tagesabschluss. **Grenze:** Das schützt vor unbemerkten Änderungen einzelner Einträge, ist aber keine TSE; wer das ganze Gerät und die Daten neu schreibt, kann nicht ausgeschlossen werden. |
| Kassenbericht / Tagesabschluss | **Tagesabschluss** mit fortlaufender Nummer: Bons, Umsatz bar/PayPal, Spenden, Ausgaben, **alle verkauften Produkte**, Kassensturz (Soll/Ist), Unterschriftszeilen, als PDF. Festgeschriebene Abschlüsse bleiben unverändert abrufbar. |
| Kassensturz / Zählprotokoll | Bestand zählen, Soll/Ist-Vergleich, Protokoll (schon vorher vorhanden). |
| Beleg mit Pflichtangaben | Bon-Kopf mit Name und Anschrift; Datum und Uhrzeit; Bon-Nummer; Menge und Art; Preis. Umsatzsteuer: MwSt-Rechner einschalten oder im Bon-Kopf ein Hinweis (Feld „Steuernummer oder Hinweis zur Umsatzsteuer“). Die **Prüfliste** zeigt, was noch fehlt. Keine TSE-Daten auf dem Bon. |
| Verfahrensdokumentation | **„Verfahrensdokumentation (PDF)“**: Vorlage mit Beschreibung, Ablauf, Technik, Datensicherung, Aufbewahrung und dem Hinweis zur TSE, ergänzt um die Daten des Geräts. Von der Verantwortlichen Person prüfen und unterschreiben. |
| Datensicherung | **Automatisches Speichern**: jede Buchung sofort im Gerät, interne Stände schon wenige Sekunden nach jeder Änderung, **Wiederherstellung** nach Absturz oder gelöschten Daten, **Online-Sicherung** an eine eigene Adresse (auch auf dem iPad, `ONLINE-SICHERUNG.md`), auf Chrome/Edge am Computer zusätzlich eine Speicherdatei, auf dem iPad eine Erinnerung zum Sichern. Sicherung (JSON), CSV und Tagesabschluss lassen sich speichern und weitergeben. |
| Datenexport für Prüfer | CSV (Zahlen, Einzelaufzeichnungen, Änderungsprotokoll), PDF (Tagesabschluss, Verfahrensdokumentation). **Kein DSFinV-K-Export** (das Format für zertifizierte Kassen). |
| Aufbewahrung | Die App löscht nichts von selbst. Tagesabschlüsse und Sicherungen gehören an einen sicheren Ort der Verwaltung (siehe Anleitung, Abschnitt 8). |

## Was die App **nicht** leistet

- Keine zertifizierte TSE, kein TSE-Beleg, keine Meldung an das Finanzamt, kein DSFinV-K-Export.
- Kein Schutz gegen jemanden, der das Gerät und den Browser-Speicher vollständig kontrolliert.
- Keine Prüfung, ob Ihr Fest steuerlich als Zweckbetrieb, Betrieb gewerblicher Art oder anders einzuordnen ist.

## Quellen

- IHK Schleswig-Holstein: [Kassengesetz (TSE, Belegausgabepflicht, Meldepflicht)](https://www.ihk.de/schleswig-holstein/produktmarken/recht-und-steuern/steuerrecht/kassengesetz-3605130)
- Bundesfinanzministerium: [FAQ Belegausgabepflicht](https://www.bundesfinanzministerium.de/Content/DE/FAQ/FAQ-steuergerechtigkeit-belegpflicht.html)
- Bremen: [Merkblatt Kassenführung, Stand 01.01.2025](https://finanzen.bremen.de/sixcms/media.php/13/Merkblatt_Kassenfuehrung_Stand_01.01.2025.pdf)
- Niedersachsen: [Merkblatt Kassenführung](https://lstn.niedersachsen.de/download/150368/Merkblatt_Kassenfuehrung.pdf)
- Finanzamt Bayern: [Leitfaden Kassenführung bei Festzelten](https://www.finanzamt.bayern.de/Informationen/Steuerinfos/Broschueren/2021-08-04_Leitfaden_Kassenfuehrung_Festzelte.pdf)
- IHK Karlsruhe: [Anforderungen an die Kassenführung](https://www.ihk.de/karlsruhe/fachthemen/steuerrecht/wissenswertes/anforderungen-an-die-kassenfuehrung-6534352)
- IHK Magdeburg: [Steuerliche Anforderungen an Registrierkassen](https://www.ihk.de/magdeburg/recht/allgemeine-rechtsauskuenfte-1/steuerrecht/steuerliche-anforderungen-an-registrierkassen-3316866)
- DATEV: [Gesetzliche Anforderungen rund um die Kassenführung](https://www.datev.de/meinfiskal/gesetzliche-anforderungen.html)
- VIBSS: [Einsatz von Registrierkassen im Verein](https://www.vibss.de/vereinsmanagement/steuern/besondere-steuerthemen-1/einsatz-von-registrierkassen?type=123)
- IWW: [Bonpflicht gilt auch für Vereine](https://www.iww.de/vb/vereinsmanagement/buchfuehrung-kassenfuehrung-bonpflicht-gilt-auch-fuer-vereine-f126745)
- Haufe: [Steuerliche Behandlung von Vereinsfesten](https://www.haufe.de/steuern/finanzverwaltung/steuerliche-behandlung-von-vereinsfesten_164_344008.html)
