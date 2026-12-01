# Online-Sicherung (automatisch, auch auf dem iPad)

Stand: Version v43. Die Bedienung in der Kasse steht auch in der Anleitung, Abschnitt 7 (Daten sichern und wiederherstellen).

Safari auf dem iPad erlaubt Webseiten nicht, selbst Dateien zu speichern. Damit der Stand trotzdem **automatisch** außerhalb des Tablets landet, kann die Kasse nach jeder Änderung den kompletten Stand an eine **Adresse senden, die Sie selbst festlegen**. Eine einfache Möglichkeit ist ein kleines **Google-Apps-Script** in Ihrem Google Drive: Es legt die Sicherung als Datei in einen Ordner. Die Daten gehen nur an diese Adresse.

**Voraussetzungen:** ein Google-Konto, Internet am Tablet (ohne Netz holt die Kasse das Senden nach, sobald wieder Netz da ist). Ich konnte das Script hier nicht mit einem echten Google-Konto ausprobieren; die Kasse selbst ist mit einer nachgebauten Gegenstelle getestet. Bitte den Ablauf vor dem Markt einmal durchspielen.

## Einrichten (einmalig, etwa 10 Minuten)

1. Auf <https://script.google.com> ein **neues Projekt** anlegen, den Standardinhalt löschen und den Code unten einfügen.
2. In der ersten Zeile bei `SCHLUESSEL` ein langes, selbst ausgedachtes Wort eintragen (wie ein Passwort).
3. Oben **Bereitstellen → Neue Bereitstellung → Typ: Web-App**. **Ausführen als: Ich.** **Zugriff: Alle.** (Die Adresse ist durch den Schlüssel geschützt.) Bereitstellen, die Berechtigungen erlauben und die angezeigte **Web-App-URL** kopieren (endet auf `/exec`).
4. In der Kasse: **Verwaltung → Automatisches Speichern → Online-Sicherung**: **Name dieses Geräts** (zum Beispiel „Kasse 1“), **Adresse** (die kopierte URL) und denselben **Schlüssel** eintragen. **„Jetzt senden“** tippen. Neben „Online-Sicherung“ steht dann „bestätigt“ (oder „gesendet (ohne Bestätigung)“, wenn der Browser die Antwort nicht lesen durfte).
5. In Google Drive steht im Ordner **„Kasse-Sicherungen“** die Datei `kasse-<Gerätename>.json` (aktueller Stand) und etwa alle 30 Minuten eine Kopie mit Datum und Uhrzeit.

Jedes Tablet bekommt einen eigenen **Gerätenamen**, die Adresse und den Schlüssel kann es sich teilen.

## Das Script

```javascript
const SCHLUESSEL = 'HIER-EIN-LANGES-GEHEIMES-WORT';   // dasselbe in der Kasse eintragen
const ORDNER = 'Kasse-Sicherungen';

function antwort_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function ordner_() {
  const it = DriveApp.getFoldersByName(ORDNER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(ORDNER);
}
function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.key !== SCHLUESSEL) return antwort_({ ok: false, error: 'Schlüssel falsch' });
    const dir = ordner_();
    const geraet = String(d.device || 'Kasse').replace(/[^\wäöüÄÖÜß \-]/g, '').trim() || 'Kasse';
    const name = 'kasse-' + geraet + '.json';
    const text = JSON.stringify(d.backup);
    const dateien = dir.getFilesByName(name);
    if (dateien.hasNext()) dateien.next().setContent(text); else dir.createFile(name, text, 'application/json');
    // etwa alle 30 Minuten zusätzlich eine datierte Kopie
    const props = PropertiesService.getScriptProperties(), merk = 'letzte-kopie-' + geraet, jetzt = Date.now();
    if (jetzt - Number(props.getProperty(merk) || 0) > 30 * 60 * 1000) {
      const stempel = Utilities.formatDate(new Date(), 'Europe/Berlin', 'yyyyMMdd-HHmm');
      dir.createFile('kasse-' + geraet + '-' + stempel + '.json', text, 'application/json');
      props.setProperty(merk, String(jetzt));
    }
    return antwort_({ ok: true, bytes: text.length });
  } catch (err) {
    return antwort_({ ok: false, error: String(err) });
  }
}
```

## Zurückspielen

Datei aus Drive aufs Tablet holen, dann **Verwaltung → Datensicherung → „Sicherung wiederherstellen …“** und die `.json`-Datei wählen. Auch der Stand eines anderen Tablets lässt sich so einspielen.

## Hinweise

- Die Datei enthält alle Buchungen, Bestellungen, Tagesabschlüsse und das Änderungsprotokoll. Teilen Sie den Ordner nur mit Berechtigten.
- Wer die Adresse **und** den Schlüssel kennt, kann Dateien in den Ordner schreiben. Der Schlüssel sollte nur die Kassenführung kennen.
- Das ist eine zusätzliche Sicherung. Sie ersetzt keine Aufbewahrung der Tagesabschlüsse bei der Verwaltung der Kirchengemeinde.
