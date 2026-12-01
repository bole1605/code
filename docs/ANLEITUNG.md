# Anleitung Kasse – Weihnachtsmarkt

Stand dieser Anleitung: Version **v43** (die Versionsnummer steht oben rechts in der App).

**Inhalt**

1. Einrichten (einmal pro Tablet)
2. Verkaufen (für das Standpersonal)
3. Bestellungen, Nummern und Bestellstatus
4. Tagesende: Kassensturz, Tagesabschluss, Auswertung
5. Verwaltung (nur mit Passwort)
6. Produkte, Preise und Masken einrichten
7. Daten sichern und wiederherstellen
8. Finanzamt und Prüfung
9. Checkliste
10. PayPal: Wenn der QR-Code nur die Startseite öffnet
11. Worauf du achten solltest
12. Kurzübersicht: Wo finde ich was?

---

## 1. Einrichten (einmal pro Tablet)

**Adressen** (je Stand eine):

| Stand | Adresse |
|---|---|
| Crêpes | `https://bole1605.github.io/code/kasse/#crepes` |
| Burger & Spezi | `https://bole1605.github.io/code/kasse/#burger` |
| Karten | `https://bole1605.github.io/code/kasse/#karten` |

Zum Ausprobieren gibt es eine **Testversion** unter `https://bole1605.github.io/code/kasse-test/` (oben orangefarbener Balken „TESTVERSION“, eigener Speicher, keine echten Buchungen).

**Neue Adresse seit der Umbenennung des Repositorys (`claudecode` → `code`):** Die alten Adressen `…/claudecode/…` funktionieren nicht mehr. Wer die App schon vom Home-Bildschirm nutzt, muss sie **einmal neu installieren**. Die Daten des alten Symbols wandern **nicht** automatisch mit. Deshalb vorher in der alten App unter Verwaltung → Datensicherung eine **Sicherung speichern**, die App am neuen Link installieren und die Sicherung dort **wiederherstellen**. Das Passwort wird dabei nicht übertragen, du legst es neu fest.

**iPad:** Adresse in **Safari** öffnen → Teilen-Symbol → **„Zum Home-Bildschirm“** → Hinzufügen.
**Android-Tablet:** Adresse in **Chrome** öffnen → Menü (⋮) → **„App installieren“** (oder „Zum Startbildschirm“).

Danach die App über das Symbol auf dem Home-Bildschirm starten, nicht über den Browser. (Ausnahme: Für einen **zweiten Monitor** mit der Bestellanzeige öffnest du Kasse und Anzeige beide in Safari, siehe 3.4.) Die App läuft nach dem ersten Laden auch **ohne Internet**. Nur für Updates, PayPal und die Online-Sicherung braucht das Tablet Netz. Starte sie vor dem Markt einmal mit Internet, damit sie sich vollständig speichert.

**Passwort festlegen (wichtig, vor dem Übergeben des Tablets):**
1. Titel oben links **5-mal schnell antippen** (oder 1,5 Sekunden gedrückt halten).
2. Beim ersten Mal wirst du aufgefordert, ein Passwort festzulegen (mindestens 4 Zeichen, Buchstaben und Zahlen möglich). Du gibst es **zweimal** ein.
3. Danach zeigt die App einen **Wiederherstellungscode** (z. B. `ABCD-EF23`). **Notiere ihn auf Papier**, nicht auf dem Tablet.
4. **Das Passwort gilt nur für das jeweilige Tablet.** Auf jedem Gerät wird beim ersten Mal ein eigenes Passwort festgelegt. Nimm auf allen Tablets am besten dasselbe.
5. Wer das Passwort nicht kennt, kommt nicht an Storno, Einnahmen und Einstellungen.

**Tablet auf einen Stand festlegen:** Verwaltung → **„Stand dieses Geräts“** → „Nur Crêpes“ / „Nur Burger & Spezi“ / „Nur Karten“. Dann verschwinden die Reiter oben, und am Stand kann nicht aus Versehen eine andere Seite geöffnet werden. Auch ein Link mit `#burger` oder ein Neustart ändert daran nichts. Die Verwaltung bleibt über den Titel erreichbar. Zurück: „Alle Seiten (Reiter sichtbar)“.

---

## 2. Verkaufen (für das Standpersonal)

Oben wählst du den Stand (Crêpes / Burger & Spezi / Karten). Jeder Stand benutzt nur seine Seite. Auf den Verkaufsseiten sind **keine Einnahmen** zu sehen, die gibt es nur in der Verwaltung.

### 2.1 Grundablauf

1. **Kachel antippen** = Artikel kommt auf den **Bon** (rechte Spalte). Mehrfach tippen = mehrfach. Die Zahl oben rechts an der Kachel zeigt, wie oft der Artikel auf dem aktuellen Bon liegt; eine Kachel mit Zähler hat einen farbigen Rahmen. Klein steht „verkauft: N“ (bereits verbuchte Stück).
2. **Korrigieren:** „−“ an der Kachel oder in der Bon-Zeile nimmt einen Artikel wieder herunter. „Bon leeren“ räumt alles ab. Der Verkauf zählt schon beim Berühren; ein Doppeltipp zählt doppelt.
3. **Bezahlen** antippen und die Zahlart wählen (2.2).
4. Erst mit **Verbuchen** ist der Verkauf gebucht. Danach ist der Bon leer, und es geht weiter mit dem nächsten.

**Wie zuletzt:** Ist der Bon leer, steht dort eine Taste **„Wie zuletzt: …“**. Ein Tipp legt die Artikel der letzten Buchung dieser Sparte noch einmal auf den Bon (gut für Gäste, die das Gleiche noch einmal nehmen).

### 2.2 Bezahlen

- **Bar:** Gib das gegebene Geld ein (Schnelltasten 5/10/20/50/100 € oder Ziffernblock). Unten steht groß das **Rückgeld**. Fehlt Geld, steht in Rot „Es fehlen …“. Dann **Verbuchen**.
  - **„Passend“** bucht **sofort** (genau bezahlt, kein Rückgeld). Das gilt nur, wenn nichts mehr fehlt: Ist vorher eine Spende eingetippt, bucht „Passend“ nicht von selbst. Bei „Nummer von Hand“ folgt danach das Nummernfenster. War eine Buchung falsch, stornierst du sie in der Verwaltung.
  - **Spende bei Barzahlung** (in der Verwaltung abschaltbar): „Spende“ antippen und eingeben oder Schnelltasten (+0,50 / +1 / +2 € / Rest). Das Rückgeld wird danach berechnet. Die Spende zählt nicht zu den Einnahmen und steht getrennt in Verwaltung, Bon, CSV und Berichten.
  - **Taste C** löscht in allen Ziffernblöcken (Bezahlen, Spende, Nummer des Märkchens) den ganzen Wert. Das ⌫ löscht nur die letzte Stelle.
- **PayPal:** Es erscheint ein **QR-Code**. Die Kundin oder der Kunde scannt ihn mit der PayPal-App. **Erst wenn die Zahlung bei dir angekommen ist**, auf „PayPal-Zahlung erhalten · Verbuchen“ tippen. Wenn der QR-Code nur die Startseite öffnet, siehe Abschnitt 10.

### 2.3 Nummer des Märkchens und Bestellnummer

Je nach Einstellung vergibt die Kasse die Bestellnummer selbst (C1, B1 …) oder fragt nach „Verbuchen“ nach der **Nummer des Märkchens** (Standard „Von Hand“). Das Fenster schlägt oben **„Nummer 8 verwenden“** vor (zuletzt vergebene Nummer + 1): ein Tipp bucht. Andere Nummer: einfach eintippen. Alles Weitere in Abschnitt 3.

### 2.4 Konfigurierbare Produkte (Burger & Co.)

Kacheln mit der Markierung **„⚙ konfigurierbar“** öffnen beim Antippen eine **Maske** (Einrichten: Abschnitt 6.2):
- Vorgewählt ist der **Standard**. Zutaten tippst du zum **Abwählen** an („ohne Salat“), Zusätze zum **Dazunehmen** (ein Aufpreis steht an der Auswahl und im Preis der Taste). Bei einer **Wahl** (zum Beispiel Soße) ist genau eine gewählt. Bei Bedarf schreibst du eine **Notiz** („gut durch“, „kein Salat bitte“).
- **„Hinzufügen · Preis“** legt die Zeile auf den Bon. Ohne Änderung ist es die normale Zeile.
- Jede abweichende Auswahl ist eine **eigene Zeile** mit klarem Text, zum Beispiel „Burger – ohne Salat, mit Extra Käse, Notiz: gut durch“. Dieser Text steht auch im **Bestellstatus** (Küche), auf dem Bon und in der Buchung. Gleiche Auswahlen laufen in einer Zeile zusammen.
- „−“ an der Kachel nimmt die zuletzt gewählte Zeile dieses Produkts weg; jede Bon-Zeile hat ihr eigenes „−“.

### 2.5 Rabatt, Gratis und Mengenrabatt

- **Gratis oder Rabatt auf einen Artikel:** Auf dem Bon den **Namen des Artikels antippen**. Es erscheinen die Tasten **Gratis**, **−10 %**, **−25 %**, **−50 %** und **Kein Rabatt** (ein Tipp genügt). Darunter lassen sich eigene Werte eingeben (Prozent oder Betrag je Zeile). Der Rabatt steht als eigene Zeile mit Minusbetrag auf dem Bon, in der Buchung, im Bon-PDF und in den Auswertungen; die MwSt. wird mitgerechnet. Er gilt nur für den aktuellen Bon.
- **Gratis-Produkt als Kachel:** In der Bearbeitung ein Produkt mit dem **Preis 0** anlegen; die Kachel zeigt „Gratis“.
- **Mengenrabatt** am Produkt (zum Beispiel ab 3 Stück 2,50 € statt 3,00 €) richtest du im Bearbeitungsmodus ein (6.3). Die Kasse rechnet ihn automatisch.
- Rabatt- und Gratis-Zeilen zählen nicht als Produkt (kein Zähler, nicht in der Bestellung). Pfand wird nie rabattiert.

### 2.6 Burger, Spezi und Pfand

- **Burger:** beide gibt es als **Vegi** und **Fleisch**, jeweils mit eigener Kachel; auf dem Bon steht die Sorte.
- **Spezi-Pfand:** Beim Tippen auf „Paulaner Spezi“ kommt das **Pfand automatisch** (2,00 €) als eigene Zeile auf den Bon. Gibt jemand eine Flasche zurück, tippst du „Pfand zurück“: Das Pfand wird abgezogen oder, wenn sonst nichts auf dem Bon liegt, **bar ausgezahlt** („Auszahlen“). Das Pfand zählt in den Einnahmen und im Kassenstand mit, die Rückgabe zieht es wieder ab. Die Höhe stellst du im Bearbeitungsmodus beim Artikel „Pfand“ ein.

### 2.7 Spende ohne Einkauf

Unter dem Bon steht die Taste **„Spende buchen“**. Du wählst **Bar** oder **PayPal**, tippst den Betrag (Schnelltasten 1, 2, 5, 10, 20, 50 € oder Ziffernblock) und buchst. Bei PayPal erscheint der QR-Code mit dem Betrag; verbuche erst, wenn die Spende angekommen ist.
- Die Spende ist **keine Einnahme aus Verkauf**: Sie steht getrennt bei den **Spenden** (Verwaltung, Bon, CSV, Kassenbericht). Bar erhöht sie den Kassenstand, PayPal nicht.
- Sie bekommt einen **Bon** und **keine Bestellnummer** und erscheint nicht im Bestellstatus.
- Ein Fehler lässt sich in der Verwaltung mit **Stornieren** zurücknehmen.

### 2.8 Bon für den Kunden: QR-Code, E-Mail, PDF, Drucken

**Wenn eingeschaltet** (Verwaltung → „Bons (PDF & Druck)“ → Schalter **„QR-Code / E-Mail nach dem Verbuchen“**), öffnet sich nach jedem Verbuchen sofort ein Fenster:
- **QR-Code:** Der Kunde scannt ihn mit der Handy-Kamera und sieht seinen Bon online (Seite `bon.html`) und kann ihn als PDF speichern oder drucken. Der Bon steckt komprimiert im Link, **auf unserem Server liegt nichts**. Das Handy des Kunden braucht Internet, das Tablet nicht.
- **E-Mail:** Du tippst die Adresse des Kunden ein und tippst „E-Mail vorbereiten“. Das **Mail-Programm des Tablets** öffnet sich mit fertigem Entwurf; du tippst dort auf „Senden“. Dafür muss im Mail-Programm das Postfach der Gemeinde eingerichtet sein. Die App verschickt nichts selbst, und die Adresse des Kunden wird **nicht gespeichert**.
- **„Fertig – nächster Kunde“** schließt das Fenster. Daneben stehen „PDF“ und „Drucken“.

**Wenn ausgeschaltet:** Der Bon wird trotzdem erzeugt. Unten erscheint nach dem Verbuchen kurz die Leiste mit **„QR / Mail“, „PDF“ und „Drucken“**, und in der Verwaltung hat jede Buchung dieselben drei Tasten.

Kopf (Name, Adresse, Steuernummer **oder Hinweis zur Umsatzsteuer**) und Fußzeile legst du in der Verwaltung unter „Bon-Kopf und Fußzeile festlegen“ fest. Der Online-Bon zeigt den Stand beim Verbuchen; wird die Buchung später storniert, ändert sich der schon verschickte Bon nicht.

---

## 3. Bestellungen, Nummern und Bestellstatus

### 3.1 Bestellnummern

- **Automatisch:** Jede Bestellung bekommt nach dem Verbuchen eine Nummer **je Sparte**, zum Beispiel **C1, C2 …** (Crêpes), **B1, B2 …** (Burger & Spezi), **K1 …** (Karten). Die Zählung **beginnt jeden Tag neu**. Das Kürzel änderst du im Bearbeitungsmodus mit der Taste **„Kürzel“**. „Bestellnummern zurücksetzen“ gibt es in der Verwaltung unter „Bestellungen und Küchenanzeige“.
- **Von Hand (Märkchen, Standard):** Verwaltung → „Bestellungen und Küchenanzeige“ → **Bestellnummer: „Von Hand (Märkchen)“**. Nach „Verbuchen“ fragt die Kasse nach der Nummer (bis 4 Ziffern). Der Vorschlag **„Nummer N verwenden“** (zuletzt vergebene Nummer + 1, belegte werden übersprungen) bucht mit einem Tipp.
  - Die **Nummer 0 ist gesperrt**. Eine Nummer, die noch bei einer offenen oder abholbereiten Bestellung vergeben ist, ist ebenfalls gesperrt; sobald die Bestellung als „abgeholt“ gilt, ist sie wieder frei. Wurde die alte Bestellung längst ausgegeben, hebt **„Bestellung … jetzt als abgeholt markieren“** die Sperre mit einem Tipp auf.
  - Eine reine Pfand-Rückgabe und eine Spende bekommen keine Nummer.
- **Nummer nachträglich ändern:** im Reiter „Bestellungen“ bei einer offenen Bestellung **„Nr. ändern“**, oder in der Verwaltung in der Buchungsliste. Die Nummer ändert sich in der Bestellung, in der Buchung und im Bestellstatus; die Änderung steht im Änderungsprotokoll. Nummer 0 und belegte Nummern sind gesperrt, die eigene bleibt erlaubt.
- Jede Bestellung hat intern eine eigene **Kennung**. Auch wenn nach einem Zurücksetzen der Buchungen dieselbe Nummer noch einmal vorkommt, ändern „Fertig“ und „abgeholt“ immer die richtige Bestellung.

### 3.2 Reiter „Bestellungen“ in der Kasse

In der rechten Spalte steht oben **„Bon | Bestellungen“** (mit der Zahl der offenen Bestellungen). Unter „Bestellungen“:
- **Fertig** meldet eine offene Bestellung als fertig; sie rutscht nach „Fertig · antippen, wenn abgeholt“. Antippen der Nummer dort heißt **„abgeholt“**. **Rückgängig** nimmt den letzten Schritt zurück.
- **Nummer suchen:** Das Feld findet offene und fertige Bestellungen zur eingetippten Zahl (auch Teile der Nummer).
- So braucht ein zweiter Monitor keinen Touch: Der Status wird hier am Tablet bearbeitet.

### 3.3 Bestellstatus (Küchenanzeige)

Oben rechts steht die Taste **„Bestellstatus“** mit der Zahl der offenen Bestellungen. Sie öffnet die Anzeige über der Kasse (Schließen mit „Schließen“). So wechselst du auf einem Tablet zwischen Kasse und Küche.
- Die Anzeige zeigt beim Öffnen **alle Sparten** dieses Tablets (ist das Tablet auf einen Stand festgelegt, nur diesen). Mit den Tasten oben (**Alle**, Sparte) wechselst du den Filter.
- Auf der Anzeige stehen **Nummer, Sparte, Wartezeit** (orange ab 5, rot ab 10 Minuten) und die **Artikel mit Sorte, Auswahl und Notiz**.
- **Fertig**, **abgeholt** und **Rückgängig** funktionieren wie im Reiter. Storniert die Kasse einen Bon, verschwindet die Bestellung aus der Anzeige.
- Der Austausch läuft **nur auf demselben Gerät** (kein Server, keine Verbindung zu anderen Tablets).
- Aus: Verwaltung → „Küchenanzeige“ ausschalten (Bestellnummern gibt es weiter).

### 3.4 Zweiter Monitor

Taste „Bestellstatus“ → **„Zweiter Monitor“**. Die Anzeige im Monitor (`display.html?view=1`) ist nur zum Ansehen, ohne Knöpfe; „Fertig“ tippst du am Tablet im Reiter „Bestellungen“.
- Als **App vom Home-Bildschirm** kann kein zweites Fenster geöffnet werden (es würde die Kasse ersetzen). Die App zeigt dann einen **Link zum Kopieren** für Safari.
- **Safari und die App vom Home-Bildschirm haben getrennte Daten.** Öffne deshalb Kasse und Anzeige im **selben Programm** (beide in Safari), oder **spiegle** den Monitor und lass die Anzeige „Bestellstatus“ offen.
- `#crepes`, `#burger` oder `#karten` am Ende des Links zeigen nur eine Sparte. Die normale Anzeige hat oben „← Zur Kasse“.
- Das alles geht **ohne Internet**, sobald die Kasse einmal geladen wurde.

### 3.5 Bestellprozess je Sparte abschalten

Verwaltung → „Bestellungen und Küchenanzeige“ → unter „Bestellnummer“ steht für jede Sparte ein Schalter. **Aus** heißt: keine Bestellnummer, kein Bestellstatus, kein Eintrag in der Küche und keine Nummernabfrage beim Verbuchen. Das ist für Sparten gedacht, bei denen es nicht nötig ist (zum Beispiel Karten oder Getränke).

### 3.6 Töne

Verwaltung → **„Töne“**: alle Töne ein/aus, Lautstärke (leise, mittel, laut). Zwei Ereignisse, jedes mit **eigenem Schalter und eigenem Klang**:
- **Verbucht:** wenn ein Einkauf oder eine Spende verbucht ist. Ab Werk **an**, Klang „Schiffshorn“.
- **Abholbereit:** wenn eine Bestellung als „Fertig“ gemeldet wird. Ab Werk **aus**, Klang „Heller Dreiklang“.

**Klangbibliothek (12 Klänge):** Schiffshorn, Nebelhorn (tief, lang), Kassenklingel, Glocke, Gong (tief), Türgong (Ding-Dong), Dreiklang, Heller Dreiklang, Xylophon, Fanfare, Schlittenglöckchen, Kurzer Doppelton. Beim Auswählen hörst du den Klang sofort; „Verbucht testen“ und „Abholbereit testen“ spielen den gewählten Klang auch bei ausgeschaltetem Ton. Die Klänge werden im Browser erzeugt, eigene Klangdateien sind nicht vorgesehen.

**Stummer Seitenschalter und Musik (Spotify):** Unter „Bei stummem iPad / Musik“ wählst du:
- **Kurz über stumm (Standard):** Der Ton läuft nur für einen Moment als Medium und ist so auch bei stummem iPad zu hören. Es läuft **kein Dauerton**. Andere Musik kann dabei kurz unterbrochen werden; ob sie danach von selbst weiterläuft, hängt von der App ab.
- **Normal (mit Musik):** Die Töne mischen sich mit der Musik, Spotify läuft ungestört. Bei stummem iPad ist die Kasse aber still.
- **Dauerhaft bereit:** Ein stilles Audio läuft ständig. Immer hörbar bei stumm, aber **blockiert andere Musik**.

Das Verhalten ließ sich nur im Test-Browser prüfen, nicht auf einem echten iPad. Probiere am iPad aus, welche Einstellung mit deiner Musik funktioniert. Ist der Ton still: einmal die Kasse antippen (der Ton wird erst nach einer Berührung freigeschaltet).

---

## 4. Tagesende: Kassensturz, Tagesabschluss, Auswertung

### 4.1 Kassenstand (Bargeld)

Verwaltung → Block **„Kassenstand (Bargeld)“**. Dort steht, was rechnerisch in der Kasse sein müsste: Anfangsbestand + Barverkäufe + Spenden + Einlagen − Entnahmen. PayPal ist nicht enthalten. **„Anfangsbestand festlegen“** setzt den Startbetrag.
- **Einlage / Entnahme …:** Wenn du Wechselgeld nachlegst oder Geld aus der Kasse nimmst (zur Bank, in den Tresor), buchst du das hier mit Betrag und Bemerkung. Sonst stimmt der Kassenstand nicht mehr. Ein Fehler lässt sich mit „Stornieren“ zurücknehmen.

### 4.2 Kassensturz

**„Kassensturz …“**: Du zählst das Bargeld und trägst die **Stückzahlen** je Schein und Münze ein (mit „+“ und „−“ oder direkt). Die App rechnet die Summe aus und zeigt sofort die **Differenz zum Soll**: „Kasse stimmt“, „Überschuss“ oder „Fehlbetrag“ (rot). Mit „Kassensturz speichern“ wird die Zählung samt Uhrzeit und Bemerkung (zum Beispiel „Mittag“) im **Kassensturz-Protokoll** gespeichert. Ein Kassensturz lässt sich nicht löschen. **Empfehlung:** Je ein Kassensturz mittags und am Ende jedes Tages.

### 4.3 Tagesabschluss mit verkauften Produkten

Verwaltung → Karte **„Tagesabschluss“** (oder nach dem Kassensturz die Taste **„Tagesabschluss …“**).
- Das Fenster zeigt für den gewählten **Tag**: Bons (Nr. von bis, Stornos), Umsatz bar und PayPal, Spenden, Ausgaben und **alle verkauften Produkte je Sparte** mit Anzahl und Betrag (bei konfigurierten Produkten mit „davon 2 × ohne Salat“). Rabatte, Gratis und Pfand stehen extra, sodass die Summe wieder den Umsatz ergibt. Darunter der Kassensturz des Tages (Soll/Ist), falls erfasst.
- **„Vorschau (PDF)“** erzeugt den Bericht, ohne ihn festzuschreiben.
- **„Abschluss festschreiben (Nr. N)“** vergibt eine **fortlaufende Nummer**, speichert den Abschluss unveränderlich (er steht in der Liste und im Änderungsprotokoll) und erzeugt das PDF mit Unterschriftszeilen. Alte Abschlüsse lassen sich jederzeit mit **„PDF“** noch einmal ausgeben, sie ändern sich nicht.
- **Empfehlung:** Jeden Verkaufstag mit Kassensturz beenden, dann den Abschluss festschreiben, das PDF und die Sicherung an die Verwaltung der Kirchengemeinde geben.

### 4.4 Kassenbericht

**„Kassenbericht (PDF)“ / „Kassenbericht drucken“:** Der Bericht (DIN A4) enthält Anfangsbestand, Einnahmen, Spenden, Einlagen und Entnahmen, den Soll-Bestand, das Zählprotokoll mit Differenz, die Umsätze je Stand, die **Liste der verkauften Produkte**, die Aufteilung Bar/PayPal, die Mehrwertsteuer (wenn der Rechner an ist), Ausgaben, Wartezeiten und Andrang, Stornos, Pfand-Auszahlungen sowie Zeilen für **Unterschrift und Prüfung**. Direkt nach dem Speichern eines Kassensturzes gibt es die Tasten im Fenster; später steht in der Liste bei jedem Kassensturz eine Taste „Bericht“. Kassensturz-Protokoll, Einlagen und Entnahmen stehen auch in der CSV-Datei und in der Sicherung.

### 4.5 Zahlen speichern (CSV)

Verwaltung → Karte „Datensicherung“ → **„Zahlen speichern (Datei)“**. Es entsteht eine CSV-Datei (öffnet sich in Excel, Numbers, Google Tabellen).
- **iPad:** Das Teilen-Menü öffnet sich → **„In Dateien sichern“** oder per AirDrop/Mail senden. **Android:** Die Datei wird heruntergeladen (Ordner „Downloads“).
- Inhalt: Anzahl und Umsatz je Produkt, Summen je Stand, Gesamtsumme, Zahlarten (Bar/PayPal), MwSt. (wenn eingeschaltet), Ausgaben, Wartezeiten, Andrang und die Liste aller Buchungen.
- **Empfehlung:** Speichere die Zahlen **am Ende jedes Markttags** und schicke dir die Datei selbst zu.

### 4.6 Gesamtauswertung mehrerer Kassen

Verwaltung → Karte **„Gesamtauswertung mehrerer Kassen“**. So rechnest du die Zahlen von mehreren Kassen (zum Beispiel drei iPads) zusammen:
1. Auf **jeder Kasse** die CSV-Datei erzeugen (4.5) und an die Kasse bringen, auf der du auswertest (zum Beispiel per AirDrop oder Mail).
2. Auf dieser Kasse **„CSV-Dateien laden …“** und alle Dateien auswählen (auch mehrere auf einmal; auch die der eigenen Kasse).
3. Die Karte zeigt sofort: Umsatz (bar, PayPal), Spenden, Ausgaben, Gewinn/Verlust, Kosten und Umsatz je Produkt, je Sparte, die meistverkauften Produkte und die stärkste Zeit.
4. **„Gesamtauswertung (CSV)“** und **„Gesamtauswertung (PDF)“** speichern das Ergebnis mit allen Produkten, Ausgaben, Wartezeiten (gewichteter Durchschnitt) und dem Andrang je halbe Stunde.

Dieselbe Datei wird nicht doppelt gezählt. Lädst du von einer Kasse zwei Dateien (zum Beispiel mittags und abends), zählen die Buchungen doppelt: Die Karte weist dann auf „möglicherweise doppelt“ hin; entferne die ältere Datei mit „Entfernen“. Stornierte Buchungen und Spenden zählen nicht zum Umsatz. Die Daten der eigenen Kasse werden nicht verändert; die geladenen Dateien bleiben bis zum „Entfernen“ gespeichert, sind aber nicht in der Sicherung.

---

## 5. Verwaltung (nur mit Passwort)

**Öffnen:** Titel oben links 5-mal schnell antippen (oder 1,5 s halten) → Passwort eingeben. Mit **Fertig** oben rechts geht es zurück zur Kasse. Oben in der Verwaltung führt eine **Sprungleiste** (Kasse, Umsatz, Abschluss, Ausgaben, Zeiten, Gesamt, Finanzamt, Buchungen, Bestellungen, Töne, Design, Strom, Speichern, Sicherung) direkt zum Abschnitt.

### 5.1 Zwischenstand und Buchungen

- **Zwischenstand dieses Geräts:** Einnahmen je Stand und insgesamt, Anzahl Buchungen und Artikel, aufgeteilt nach Bar und PayPal.
- **Buchungen:** alle Bons mit Nummer, Uhrzeit, Artikeln, Zahlart sowie gegebenem Geld und Rückgeld.
  - **Stornieren:** falsche Buchung rückgängig machen (mit Rückfrage). Stornierte Buchungen zählen nicht mehr in die Einnahmen. Mit **„Storno aufheben“** gilt sie wieder. Ein Storno ändert nur die Zahlen in der App; **eine PayPal-Rückzahlung musst du selbst in PayPal machen.**
  - **Nr. ändern:** ändert die Bestellnummer (siehe 3.1).

### 5.2 Ausgaben und Ergebnis (Kostenrechnung)

Karte **„Ausgaben und Ergebnis“**: Einnahmen (ohne Spenden, ohne Storno), die erfassten Ausgaben und das **Ergebnis** (Gewinn oder Verlust; mit Spenden steht daneben das Ergebnis mit Spenden).
- **Ausgabe erfassen …:** Betrag, Bezeichnung (zum Beispiel „Einkauf Metro“) und die Sparte, der die Ausgabe gehört (oder „Allgemein“). Sind Ausgaben Sparten zugeordnet, zeigt die Karte je Sparte Einnahmen − Ausgaben.
- **Aus der Kasse bezahlt:** Der Schalter bucht zusätzlich eine Entnahme, damit der Kassenstand stimmt.
- **Stornieren / Aufheben:** Eine Ausgabe lässt sich stornieren (und wieder aufheben); die Entnahme folgt automatisch.
- **Kosten je Produkt:** Die Karte rechnet die Ausgaben auf die Zahl der verkauften Produkte um (ohne Pfand und Stornos; Gratis-Produkte zählen mit) und zeigt auch Einnahmen und Gewinn je Produkt. Je Sparte steht die Zahl der Produkte und die Kosten je Produkt, soweit die Ausgaben der Sparte zugeordnet sind (allgemeine Ausgaben werden nicht aufgeteilt).
- Ausgaben stehen auch in der CSV-Datei, im Kassenbericht und in der Sicherung.

### 5.3 Wartezeiten und Andrang

Karten **„Wartezeiten“** und **„Andrang nach Uhrzeit“**:
- **Bestellung → fertig** und **Bestellung → Ausgabe:** Zeit von der Buchung bis „Fertig“ bzw. bis „abgeholt“, als Durchschnitt (Ø) und längste Zeit, für alle Sparten und je Sparte.
- Gemessen wird **nur**, was im Bestellstatus (Reiter, Anzeige, zweites Fenster) angetippt wird. Wer „Fertig“ oder „abgeholt“ nicht antippt, fließt nicht ein. „Rückgängig“ nimmt die Zeit wieder heraus, stornierte Buchungen zählen nicht. Die Zeiten bleiben gespeichert, auch wenn die Bestellanzeige geleert wird.
- **Andrang:** Die Balken zeigen die Buchungen je **halbe Stunde** (alle Tage zusammen, ohne Spenden und Stornos). Die stärkste Zeit ist rot markiert.

### 5.4 Einstellungen

| Was | Wo / wie |
|---|---|
| **Mehrwertsteuer-Rechner** an/aus | Schalter oben. Aus = nirgends MwSt. zu sehen. An = MwSt. am Bon, in der Verwaltung und in der Datei. Die Preise gelten als **Brutto**, die MwSt. wird herausgerechnet. |
| **Spende bei Barzahlung** | Schalter; die Spende beim Bezahlen lässt sich ein- oder ausschalten. |
| **PayPal-Link** | „PayPal-Link festlegen“, z. B. `https://paypal.me/DeinName`. Bei paypal.me trägt die App den Betrag automatisch in den QR-Code ein. „PayPal-Link entfernen“ löscht ihn wieder. Probleme: Abschnitt 10. |
| **Bons (PDF & Druck)** | Schalter, „QR-Code / E-Mail nach dem Verbuchen“ und „Bon-Kopf und Fußzeile festlegen“ (siehe 2.8). |
| **Design** | siehe 5.5 |
| **Stromsparen** | siehe 5.6 |
| **Töne** | siehe 3.6 |
| **Bestellungen und Küchenanzeige** | Küchenanzeige ein/aus, Bestellnummer (automatisch oder von Hand), Schalter je Sparte, Nummern zurücksetzen, Anzeige leeren. |
| **Stand dieses Geräts** | Tablet auf einen Stand festlegen (siehe 1). |
| **Datensicherung** | Zahlen speichern, Sicherung speichern/wiederherstellen (siehe 7). |
| **Passwort ändern** | Neues Passwort festlegen (erzeugt auch einen neuen Wiederherstellungscode). |
| **Sortiment auf Standard zurücksetzen** | Stellt das ursprüngliche Sortiment wieder her. Gebuchte Verkäufe bleiben erhalten. |
| **Alle Buchungen auf diesem Gerät löschen** | Löscht alle Buchungen. Gibt es neue Buchungen seit der letzten Sicherung, fragt die Kasse vorher nach einer Sicherung; sie legt außerdem einen internen Stand an und schreibt es ins Änderungsprotokoll. „Gelöschte Buchungen wiederherstellen“ holt sie zurück, solange du nicht erneut löschst. Steuerlich sollen Aufzeichnungen **storniert, nicht gelöscht** werden (Abschnitt 8). |

### 5.5 Design

Verwaltung → **„Design“**. Alles wirkt sofort, auch auf der Bestellanzeige.
- **Thema:** **Logo-Lila** (Standard), **Weihnachten 🎄** (Lichterkette oben, Weihnachtsmütze auf dem Logo, Creme-Hintergrund bzw. im Dunkelmodus schwarz mit festlichen Kacheln in Rot, Grün, Gold und Tannengrün, Schneefall, unten ein Schneehaufen mit kleinem Weihnachtsmarkt) oder **Klassisch (Blau)**.
- **Darstellung:** Automatisch (wie das Tablet), **Immer hell** (draußen in der Sonne oft besser lesbar) oder **Immer dunkel**.
- **Farbe der Knöpfe:** „Automatisch“, fünf Farben oder **eigene Farbe**. Die Schrift wird automatisch schwarz oder weiß, damit sie lesbar bleibt.
- **Logo im Hintergrund:** Aus, Dezent oder Deutlich.
- **Schneefall:** nur im Weihnachtsdesign, ein-/ausschaltbar; blockiert keine Berührung. Bei der Tablet-Einstellung „Bewegung reduzieren“ gibt es keinen Schnee.
- **Design zurücksetzen** stellt Logo-Lila, Automatisch und Logo dezent wieder her. Das Design gilt für dieses Tablet und steht in der Sicherung.

### 5.6 Stromsparen

Karte **„Stromsparen“**:
- **Stromsparmodus:** schaltet Animationen (Schnee, Lichterkette, Effekte) und die Bildschirm-Hintergründe (Logo, Weihnachtsmarkt) ab; die Bestellanzeige aktualisiert seltener.
- **Bildschirm ausschalten lassen:** Die Kasse hält den Bildschirm sonst immer an. Hier darf er nach 5, 10 oder 20 Minuten ohne Berührung ausgehen; ein Tipp weckt ihn wieder. Die Bestellanzeige auf einem Monitor bleibt an.
- **Immer aktiv:** Die Töne halten die Audio-Technik nur für den Moment des Signals wach (außer im Modus „Dauerhaft bereit“), und die Seiten arbeiten nur, solange sie sichtbar sind.
- **Tipps für das iPad:** Helligkeit herunter, **Dunkelmodus**, **Stromsparmodus von iPadOS** (Einstellungen → Batterie), WLAN/Bluetooth abschalten, wenn nicht gebraucht (die Kasse läuft ohne Internet; vorher **einmal mit Netz öffnen**), und ein Ladegerät oder eine Powerbank am Stand.

---

## 6. Produkte, Preise und Masken einrichten

### 6.1 Bearbeitungsmodus: Produkte und Seiten ändern

Verwaltung → **„Bearbeitungsmodus (Produkte & Seiten)“**. Oben erscheint ein orangefarbener Balken, und der Bon ist ausgeblendet. Mit **Fertig** beendest du den Modus.
- **Produkt ändern:** Kachel antippen → Name, Zusatz (z. B. „0,5 l“), **Preis**, Unterkategorie und **MwSt.-Satz** (0 / 7 / 19 %), Mengenrabatt, Optionen und Notiz ändern → Speichern. Dort kannst du es auch **löschen**. Ein Produkt in eine andere Unterkategorie verschieben: im Dialog die Unterkategorie wechseln.
- **Produkt hinzufügen:** In der Unterkategorie auf **„＋ Produkt“** tippen.
- **Unterkategorie** (z. B. „Getränke“): hinzufügen mit „＋ Unterkategorie hinzufügen“. An jeder Überschrift kannst du sie **umbenennen**, **löschen** und mit **↑ ↓** verschieben.
- **Seite (Hauptkategorie):** Mit **＋** in der Leiste oben legst du eine neue Seite an. Die aktuelle Seite kannst du **umbenennen** oder **löschen**. Die letzte Seite lässt sich nicht löschen. Mit **„Kürzel“** änderst du den Buchstaben der Bestellnummer.

### 6.2 Masken: Zutaten, Auswahl und Notizen

So wird zum Beispiel ein Burger „konfigurierbar“ (ohne Salat, mit Extra Käse, Soße zur Wahl, Notiz „gut durch“). Beim Produkt auf **„Optionen und Notiz einrichten …“** tippen:
- **Gruppe** anlegen, Name eingeben, Art wählen: **An/aus** (Zutaten, die der Gast abwählen kann) oder **Eine Wahl** (genau eine, zum Beispiel Soße).
- Je **Auswahl** Name, **Standard** (bei „An/aus“: ist von vornherein dabei; bei „Eine Wahl“: die Vorgabe) und optional ein **Aufpreis** in €.
- **„Vorlage: Burger-Zutaten“** legt Salat, Tomate, Röstzwiebeln, Soße und „Extra Käse (+0,50 €)“ an, damit du nur noch ändern musst.
- **„Notizfeld anbieten“** schaltet ein Freitextfeld ein, zum Beispiel für „kein Salat“.
- Die Kachel zeigt danach **„⚙ konfigurierbar“**. Die Burger im Sortiment sind ab Werk **nicht** konfiguriert; das richtest du selbst ein.
- Wie es beim Bestellen aussieht und was auf Bon, Bestellstatus und im Abschluss steht: Abschnitt 2.4.

### 6.3 Mengenrabatt

Beim Produkt **„Mengenrabatt ab (Stück)“** und **„Stückpreis ab dieser Menge“** eintragen, zum Beispiel ab 3 Stück 2,50 € statt 3,00 €. Die Kachel zeigt „ab 3 Stück 2,50 €“. Ab dieser Menge rechnet die Kasse alle Stücke dieses Artikels zum Mengenpreis und zeigt die Ersparnis als Zeile „Mengenrabatt“. Der Stückpreis muss unter dem normalen Preis liegen. Mengenrabatt und Rabatt am Bon lassen sich kombinieren (erst Menge, dann Rabatt); für konfigurierte Zeilen gilt der Mengenrabatt nicht.

### 6.4 Gut zu wissen

- Schon gebuchte Verkäufe behalten **Name und Preis von damals**. Eine Preisänderung oder das Löschen ändert die alten Buchungen und Einnahmen nicht. Alle Produktänderungen stehen im Änderungsprotokoll.
- Änderungen am Sortiment gelten **nur auf diesem Tablet**. Soll auf allen Tablets dasselbe stehen, musst du es dort jeweils einzeln ändern.
- Neue Seiten haben keinen kurzen Link wie `#burger`. Öffne sie am Tablet und lass sie ausgewählt.
- **Steuersätze:** Voreingestellt sind Crêpes und Burger 7 %, Spezi und Karten 19 %. Das sind nur Vorschläge. Prüfe selbst, was für euren Stand gilt (z. B. Verein, Kleinunternehmer, Verzehr vor Ort oder zum Mitnehmen).

---

## 7. Daten sichern und wiederherstellen

Die Kasse schützt die Daten in mehreren Stufen. Verwaltung → Karte **„Automatisches Speichern“** zeigt den Stand.

### 7.1 Was automatisch passiert (Absturz, Neustart)

Jede Buchung steht **sofort** im Speicher des Geräts: Ein Absturz oder Neustart des Tablets verliert nichts. Zusätzlich legt die Kasse **schon wenige Sekunden** nach jeder Buchung oder Änderung einen eigenen Stand ab (die letzten 25, dazu ältere im 10-Minuten-Abstand). Sind die Daten später **gelöscht oder unlesbar**, erscheint beim Start der Hinweis **„Es gibt einen neueren gespeicherten Stand … Wiederherstellen“**. Ein unlesbarer Stand wird nicht überschrieben, sondern beiseite gelegt. In der Karte steht die Liste der Stände mit **„Wiederherstellen“**; der jetzige Stand wird vorher gesichert.

Gegen **Verlust oder Defekt des Tablets** und gelöschte Browserdaten helfen nur Kopien außerhalb des Geräts (7.2 bis 7.5).

### 7.2 Online-Sicherung (automatisch, auch auf dem iPad)

Die Kasse sendet nach jeder Änderung den kompletten Stand an eine **Adresse, die du selbst festlegst**, zum Beispiel ein kleines Google-Script in deinem Drive. Einrichtung Schritt für Schritt: **Anleitung „Online-Sicherung“** (`docs/ONLINE-SICHERUNG.md`). In der Karte trägst du **Name dieses Geräts**, **Adresse** und **Schlüssel** ein; **„Jetzt senden“** testet. Der Status steht daneben (bestätigt, gesendet ohne Bestätigung, offline, Fehler). Ohne Netz wird nachgeholt; ist die Adresse länger nicht erreichbar, erscheint ein Hinweis mit „Erneut senden“. Das Script ist nur mit einer Nachbildung getestet, nicht mit einem echten Google-Konto: bitte vor dem Markt einmal durchspielen.

### 7.3 Speicherdatei (nur Chrome oder Edge am Computer)

Mit **„Speicherdatei wählen …“** wählst du einmal eine Datei und erlaubst das Schreiben. Danach schreibt die Kasse bei jeder Änderung den kompletten Stand hinein (zum Beispiel in einen Cloud-Ordner). Läuft die Erlaubnis ab, erscheint ein Hinweis **„Erlauben“**. Das ist unabhängig vom „dauerhaften Speicher“.

### 7.4 Erinnerung zum Sichern (iPad und andere Browser ohne Dateizugriff)

Safari erlaubt Webseiten nicht, selbst Dateien zu speichern. Stattdessen erscheint eine **Erinnerung** („N Buchungen sind noch nicht gesichert“) mit **„Jetzt sichern“**: ein Tipp, dann „In Dateien sichern“. Die Zeit bis zur Erinnerung stellst du in der Karte ein (Aus, 15, 30, 60 Minuten).

### 7.5 Sicherungsdatei von Hand und Wiederherstellen

Verwaltung → **„Datensicherung“**:
- **Sicherung speichern (Datei):** erzeugt eine `.json`-Datei mit allen Buchungen, Bestellungen, Tagesabschlüssen, dem Änderungsprotokoll, dem Sortiment und den Einstellungen (ohne Passwort). Auf dem iPad kommt das Teilen-Menü, auf Android wird die Datei heruntergeladen.
- **Sicherung wiederherstellen …:** liest so eine Datei ein, zum Beispiel auf einem Ersatztablet. Die aktuellen Daten des Geräts werden ersetzt (vorher wird der jetzige Stand intern gesichert), das Passwort bleibt.
- Die App zeigt, wann die letzte Sicherung war und wie viele Buchungen seitdem dazugekommen sind.
- **Empfehlung:** Sicherung mittags, abends und am Ende jedes Markttags, und die Datei an dich selbst schicken.

### 7.6 „Dauerhafter Speicher“ lässt sich nicht erlauben?

Das entscheidet der **Browser**, nicht die Kasse, und eine gewählte Speicherdatei ändert nichts daran (sie ist ein eigener, zusätzlicher Schutz). Chrome und Edge sagen nur Ja, wenn die Kasse als **App installiert** ist (Taste „App installieren“ oder Adressleiste) oder ein Lesezeichen hat und regelmäßig genutzt wird. Safari auf dem iPad sagt im Browser meist Nein; Apps vom **Home-Bildschirm** räumt iPadOS nicht von selbst auf. Nach dem Tippen auf „Erlauben“ erklärt die Karte, was für deinen Browser gilt.

---

## 8. Finanzamt und Prüfung

Verwaltung → Karte **„Finanzamt und Prüfung“**. Ausführlich mit Quellen und offenen Fragen: `docs/FINANZAMT.md`.

- **Wichtig:** Die Kasse hat **keine zertifizierte TSE** und ist keine zertifizierte Registrierkasse. Bitte **vor dem Markt** mit der Verwaltung der Kirchengemeinde klären, ob für das Fest eine offene Ladenkasse mit Tagesabschluss genügt oder eine zertifizierte Kasse nötig ist. Das ist keine Steuerberatung.
- **Prüfliste:** zeigt mit ✓ und ✗, was noch fehlt (Bon-Kopf, Umsatzsteuer-Hinweis, Protokoll unverändert, Tagesabschluss und Kassensturz für heute, Sicherung).
- **Änderungsprotokoll:** Jede Buchung und jede Änderung (Storno, Nummer ändern, Preise, Ausgaben, Kassensturz, Abschluss, Sicherung, Einstellungen, Passwort) wird mit Zeit und Prüfsumme (SHA-256) verkettet gespeichert und nicht verändert. **„Protokoll prüfen“** meldet, ob alles lückenlos und unverändert ist, oder den ersten fehlerhaften Eintrag. Es lässt sich als CSV speichern; die Prüfsumme steht auch im Tagesabschluss. Das ist keine TSE und schützt nur vor unbemerkten Änderungen einzelner Einträge.
- **Einzelaufzeichnungen (CSV):** eine Zeile je Position jeder Buchung (Bon, Zeit, Sparte, Artikel, Menge, Preis, MwSt, Zahlart, Status) für die Prüfung.
- **Verfahrensdokumentation (PDF):** Vorlage mit den Daten dieser Kasse, von der verantwortlichen Person zu prüfen und zu unterschreiben.
- **Bon:** Im Bon-Kopf stehen Name und Anschrift; für die Umsatzsteuer schaltest du den MwSt-Rechner ein oder trägst im Feld „Steuernummer oder Hinweis zur Umsatzsteuer“ einen Hinweis ein.
- **Nicht löschen:** Fehlbuchungen werden **storniert**, nicht gelöscht.
- **Aufbewahrung:** Tagesabschlüsse, Sicherungsdateien und Verfahrensdokumentation gehören an einen sicheren Ort der Verwaltung und sind je nach Unterlage 8 bis 10 Jahre aufzubewahren (bitte mit der Verwaltung klären).

---

## 9. Checkliste

**Vor dem Markt (zu Hause, mit Internet):**
- [ ] **TSE und offene Ladenkasse mit der Verwaltung der Kirchengemeinde geklärt** (Abschnitt 8)
- [ ] App auf jedem Tablet über den Home-Bildschirm installiert und gestartet
- [ ] Passwort festgelegt und notiert (nicht auf dem Tablet!)
- [ ] Preise und Produkte stimmen; **Burger-Masken** eingerichtet und ausprobiert (Bearbeitungsmodus)
- [ ] PayPal-Link hinterlegt; **Test-Bon mit PayPal**: QR-Code mit dem Handy scannen und prüfen, dass Betrag und Empfänger stimmen
- [ ] MwSt.-Rechner nach Bedarf ein- oder ausgeschaltet; Steuersätze geprüft; **Bon-Kopf** (Name, Anschrift, Hinweis zur Umsatzsteuer) ausgefüllt; **Prüfliste** unter „Finanzamt und Prüfung“ ohne ✗
- [ ] **Bestellnummer** (Märkchen oder automatisch) eingestellt; **Bestellstatus** am Crêpes- und am Burger-Tablet einmal ausprobiert (Bestellung buchen, „Fertig“, „abgeholt“); zweites Fenster in Safari einmal ohne Internet getestet
- [ ] **Töne** laut genug, auch bei stummem Seitenschalter; Einstellung „Bei stummem iPad / Musik“ mit der Musik am Stand geprüft
- [ ] **Online-Sicherung** eingerichtet und getestet (Datei kommt im Drive an) oder bewusst darauf verzichtet; **Wiederherstellen** einmal ausprobiert
- [ ] **Probe-Tagesabschluss** mit einem Kassensturz und einem festgeschriebenen Abschluss; danach die Testbuchungen entfernen: Verwaltung → „Alle Buchungen auf diesem Gerät löschen“
- [ ] Tablets geladen, Ladekabel oder Powerbank dabei; Stromsparmodus und Bildschirm-Einstellung festgelegt
- [ ] **Geführter Zugriff** (iPad: Einstellungen → Bedienungshilfen) oder Bildschirmfixierung (Android) eingeschaltet
- [ ] App einmal mit Internet gestartet und danach im **Flugmodus** getestet: Sie muss starten und einen Bon verbuchen können
- [ ] Ersatztablet mit installierter App bereit; Sicherungsdatei zum Einspielen
- [ ] Letzte Freigabe liegt mindestens einen Tag zurück (Änderungsstopp), siehe `docs/ENTWICKLUNG.md`

**Während des Markts:**
- Bei Zweifeln zählt die Buchungsliste in der Verwaltung.
- Falsch gebuchter Bon: in der Verwaltung stornieren und neu buchen.
- PayPal: immer erst die Zahlung in der PayPal-App abwarten, dann verbuchen.
- Kassensturz mittags; erscheint die Erinnerung zum Sichern, „Jetzt sichern“ tippen.

**Nach dem Markt (jeden Tag):**
- [ ] **Kassensturz** durchführen
- [ ] **Tagesabschluss festschreiben** und das PDF speichern; **Kassenbericht** speichern oder ausdrucken (Abschnitt 4)
- [ ] **Zahlen speichern (CSV)** und **Sicherung speichern**, beides an dich senden und an die Verwaltung der Kirchengemeinde geben
- [ ] Bei mehreren Kassen: **Gesamtauswertung** erzeugen (4.6)
- [ ] PayPal-Eingänge mit der PayPal-Summe vergleichen

---

## 10. PayPal: Wenn der QR-Code nur die Startseite öffnet

1. **Nicht mit dem eigenen Konto scannen.** PayPal kann sich nicht selbst bezahlen. Teste mit dem Handy einer anderen Person, die mit einem anderen PayPal-Konto angemeldet ist.
2. Verwaltung → PayPal → **„Inhalt des QR-Codes“** ausprobieren und jeweils mit „Link zum Testen öffnen“ prüfen:
   - **paypal.me mit Betrag** (Standard): `paypal.me/Name/7.50`, so ist es bei PayPal dokumentiert.
   - **paypal.me mit Betrag und „EUR“:** `paypal.me/Name/7.50EUR`.
   - **Link ohne Betrag:** Der QR-Code enthält nur `paypal.me/Name`. Die Käuferin oder der Käufer tippt den Betrag, der groß unter dem Code steht, selbst ein.
3. Prüfe, ob der Link im **Browser** (ohne PayPal-App, abgemeldet) die PayPal.Me-Seite mit deinem Namen zeigt. Wenn nicht, stimmt der Link selbst nicht: PayPal-App → Profil → PayPal.Me.
4. Als Notlösung kannst du den Link auch als Text vorlesen: `paypal.me/DeinName`.

---

## 11. Worauf du achten solltest

- **Daten bleiben im Tablet, Kopien außerhalb brauchen eine Einrichtung.** Browserdaten oder Website-Daten löschen, die App vom Home-Bildschirm entfernen und neu anlegen oder das Tablet zurücksetzen löscht **alle Buchungen**. Speichere vorher die Zahlen und richte die Online-Sicherung ein (7).
- **Immer die App vom Home-Bildschirm benutzen**, nicht den Browser oder ein privates Fenster. Dort ist der Speicher getrennt, und die Zähler würden „fehlen“. (Ausnahme zweiter Monitor, siehe 3.4: dann Kasse und Anzeige beide in Safari.)
- **Passwort vergessen:** Auf dem Passwort-Fenster gibt es „Passwort vergessen?“. Dort gibst du den Wiederherstellungscode ein und vergibst ein neues Passwort, ohne Daten zu verlieren. Ohne Code bleibt nur, die Daten des Tablets zu löschen, und dabei gehen die Buchungen verloren.
- **Das Passwort ist ein Schutz gegen versehentliche Bedienung**, kein Schutz gegen jemanden, der sich technisch auskennt.
- **Jedes Tablet zählt für sich.** Dieselben Produkte auf zwei Tablets bedeuten zwei getrennte Zählungen; die Gesamtauswertung (4.6) führt sie zusammen.
- **Updates:** Neue Versionen werden beim Start der App mit Internet geladen. Steht die Versionsnummer oben rechts noch auf einer alten Nummer, schließe die App komplett (aus der App-Übersicht wegwischen) und öffne sie nach ein bis zwei Minuten erneut. Aktualisiere nicht mitten im Verkauf.
- **PayPal:** Die App kann nicht prüfen, ob bezahlt wurde. Verbuche erst nach Eingang. Rückzahlungen musst du selbst in PayPal ausführen.
- **iPad-Tipp:** Mit der Funktion **„Geführter Zugriff“** (Einstellungen → Bedienungshilfen) bleibt das iPad in der Kassen-App, und die Kunden kommen nicht an andere Apps.

---

## 12. Kurzübersicht: Wo finde ich was?

| Ich möchte … | Dann … |
|---|---|
| etwas verkaufen | Kachel antippen → Bezahlen → Verbuchen (bei „Passend“ ein Tipp weniger) |
| Wechselgeld berechnen | Bezahlen → Bar → Betrag eingeben |
| mit PayPal kassieren | Bezahlen → PayPal → QR-Code scannen lassen → „Zahlung erhalten“ |
| einen Burger ohne Salat verkaufen | Burger-Kachel antippen → Salat abwählen → Hinzufügen |
| eine Notiz zur Bestellung schreiben | Kachel mit „⚙ konfigurierbar“ → Notizfeld in der Maske |
| etwas gratis abgeben oder Rabatt geben | Bon → Namen des Artikels antippen → Gratis oder Rabatt |
| dieselbe Bestellung noch einmal buchen | Bei leerem Bon „Wie zuletzt“ antippen |
| einen Fehltipp korrigieren | „−“ an Kachel oder Bon, oder „Bon leeren“ |
| eine Bestellung als fertig oder abgeholt melden | „Bestellstatus“ oder Reiter „Bestellungen“ → Fertig, dann Nummer antippen |
| eine Bestellnummer ändern | Reiter „Bestellungen“ → Nr. ändern |
| eine gebuchte Bestellung rückgängig machen | Verwaltung → Buchungen → Stornieren |
| die Einnahmen sehen | Verwaltung → Zwischenstand |
| Ausgaben und Gewinn sehen | Verwaltung → Ausgaben und Ergebnis |
| wissen, wann am meisten los war | Verwaltung → Andrang nach Uhrzeit |
| wissen, wie lange Bestellungen dauern | Verwaltung → Wartezeiten |
| Produkte, Preise, Masken ändern | Verwaltung → Bearbeitungsmodus |
| den Tag abschließen | Kassensturz → Tagesabschluss festschreiben |
| mehrere Kassen zusammenrechnen | Verwaltung → Gesamtauswertung (CSV-Dateien laden) |
| Zahlen sichern | Verwaltung → Zahlen speichern (Datei) und Sicherung speichern |
| nach einem Absturz Daten zurückholen | Hinweis beim Start „neuerer Stand“ → Wiederherstellen, oder Verwaltung → Automatisches Speichern |
| den Stand automatisch ins Internet sichern | Verwaltung → Automatisches Speichern → Online-Sicherung |
| MwSt. ein-/ausschalten | Verwaltung → Schalter „Mehrwertsteuer-Rechner“ |
| den PayPal-Link ändern | Verwaltung → PayPal-Link festlegen |
| prüfen, ob für das Finanzamt alles stimmt | Verwaltung → Finanzamt und Prüfung → Prüfliste |
| zurück auf null | Verwaltung → Alle Buchungen auf diesem Gerät löschen (erst sichern) |

**Verwaltung öffnen:** Titel oben links **5-mal schnell antippen** oder **1,5 Sekunden gedrückt halten**.
