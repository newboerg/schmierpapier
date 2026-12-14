// Saving records the producing app release independently of the document schema.
// Add future user-visible release summaries here, with matching locale keys.
// @part part-01
const APP_VERSION = '{{version}}';
const RELEASE_NOTES = [
  { version: '0.9.1', items: [
    "Bei langen Dokumenten reagiert die App beim Schreiben und Blättern schneller. Auch die Druckansicht ist schneller bereit.",
    "Schnelle Tastenfolgen behalten ihre Reihenfolge. Eigene Beschriftungen bleiben beim Sprachwechsel und mit Esc am Zahlenstrahl erhalten.",
    "Bei aktivierter Browsersicherung speichert die App ausstehende Änderungen auch beim Verlassen des Tabs und vor dem Tutorial.",
    "Beim Laden endet eine offene Bereichsauswahl. Rückgängig stellt auch die vorherigen Dokumenteinstellungen wieder her.",
    "PDF und kopierte Bildausschnitte zeigen den Stand zu Beginn des Exports. Die Druckansicht enthält keine Zeichenvorschau."
  ] },
  { version: '0.9', items: ["Bei Zustimmung merkt sich die Browsersicherung die aktive Seite. .schmier-Dateien öffnen immer auf Seite 1.", "Am linken und rechten Blattrand blättern Flächen zur vorherigen oder nächsten Seite beziehungsweise Doppelseite.", "Ausgewählte Kästchen lassen sich als Bild in die Zwischenablage kopieren."] },
  { version: '0.8.9', items: ["Die Werkzeugleiste ist kompakter. Die Sprachwahl zeigt eine Flagge, das Geodreieck nur sein Symbol, und der Datei-Button heißt „Speichern“. Die Symbolsuche trägt eine Lupe mit π."] },
  { version: '0.8.8', items: ["Die Funktionsschablone lässt sich flüssiger verschieben, drehen und nachzeichnen. Bei aktiver Schablone ist die Eckenauswahl für normale Rasterstriche pausiert."] },
  { version: '0.8.7', items: ["Der A4-Spickzettel legt die Tastenkürzel quer auf eine Blatthälfte. Auf der anderen Hälfte steht das umgedrehte Schmierpapier-Logo."] },
  { version: '0.8.6', items: ["Die Hilfe bietet einen faltbaren A4-Spickzettel mit der aktuellen Tastenbelegung."] },
  { version: '0.8.5', items: ["Die Funktionsschablone bietet drei Sinuskurven mit halber, einfacher und doppelter Amplitude. Auf der Skala entsprechen zwei Kästchen π/4.", "Beschriftungen am Zahlenstrahl wandeln griechische Namen wie pi in Symbole um und zeigen pi/2 als kleinen Bruch."] },
  { version: '0.8.1', items: ["Mathematische Symbole per Button oder F2 suchen und direkt ins Kästchen einfügen."] },
  { version: '0.8.0', items: ["Beim Beschriften von Zahlenstrahlen wechseln Pfeiltasten zwischen den Feldern. Enter holt übersprungene Felder nach.", "Funktionsschablone für Parabel, Sinus, Kosinus und Tangens mit Maus- und Tastaturbedienung."] },
  { version: '0.7.5', items: ["Komma und Punkt werden an doppelhohen Zeichen größer und unten rechts angezeigt."] },
  { version: '0.7.0', items: ["Beim Einfügen eines Bruchs stehen Zähler und Nenner rechtsbündig untereinander.", "Unter „Einstellungen → Tasten neu belegen“ kannst du die Tastenkürzel anpassen.", "Return und Nummernblock-Enter können beide ein Gleichzeichen schreiben. Doppelte Belegungen werden vor dem Speichern markiert."] },
  { version: '0.6.5', items: ["Vorschau und Piktogramme der Homepage liegen als separate SVG-Dateien vor; auch die handschriftliche Beispielrechnung ist vektorisiert.", "Homepage in HTML, CSS, JavaScript, Sprach- und Bilddateien aufgeteilt; erkennbare Bots und Vorabrufe erhöhen den Downloadzähler nicht.", "Doppelhohe Schrift gilt für alle Symbole, einschließlich Logik, Mengenlehre, Währungs- und Satzzeichen sowie ↯. Angeheftetes Komma und Punkt bleiben klein.", "Starthinweis zur Shift-Taste mit optionaler Erinnerungssperre; mehr Satz- und Währungszeichen sowie der Widerspruchsblitz in den Symbolmenüs.", "Optional dunkles Papier im Darkmode: in den Einstellungen aktivierbar, standardmäßig aus; PDF und Druck bleiben hell.", "Wurzel- und Integralmenüs zeigen kompakte Symbole mit getrennten Größenpfeilen; alle Zeichen bleiben innerhalb ihrer Buttons.", "Beschriftungsfelder am Zahlenstrahl sind im Darkmode dunkel mit heller Schrift; Papier und gespeicherte Beschriftungsfarben bleiben unverändert.", "G oder K lange halten schaltet das aktive Geodreieck beziehungsweise den Zirkel aus; kurzes Drücken bestätigt weiterhin den Schritt.", "Nach dem Setzen oder Bearbeiten eines Punkts schaltet sich das Punkt-Werkzeug automatisch aus. Für einen weiteren Punkt erneut aktivieren.", "Einheitliche Bestätigung per Enter oder Werkzeugtaste; Eingabedialoge warten auf das Loslassen gehaltener Tasten.", "Linien durchgezogen oder gestrichelt zeichnen (J halten) und beschriftete Konstruktionspunkte setzen (H halten)."] },
  { version: '0.6', items: ["Brüche bequem aus Zähler und Nenner als normale Kästchenschrift mit Bruchstrich einsetzen (V halten).", "Dunkles Farbschema nach Systemeinstellung oder eigener Wahl; Bilder in Kästchen einfügen und anpassen; Parallelzeichen."] },
  { version: '0.5.5', items: ['Werkzeugleiste oben, unten, links oder rechts anordnen; seitlich passen sich Breite und Spalten an das Fenster an.'] },
  { version: '0.5', items: [
    'Komma und Punkt sparen Kästchen; Aufgabenbezeichnungen passen in zwei Kästchen.',
    'Geodreieck: Skalenwerte an Strichanfang und Strichende besser sichtbar.',
    'Einstellungen für Haltezeit und Schrift; gespeicherte Dokumente merken sich die App-Version.'
  ] },
  { version: '0.4.4', items: ['Frei wählbare Höhen für Klammern, Wurzeln und Integrale; doppelhohe Schrift und gemischte Brüche im Tutorial.'] },
  { version: '0.4.3', items: ['Bestimmte Integrale, weitere mathematische Symbolmenüs und sichtbarer Fortschritt beim Halten von Tasten.'] },
  { version: '0.4.2', items: ['Mehr Werkzeuge per Tastatur bedienen; Symbol- und Größenmenüs sowie Tastenhinweise.'] },
  { version: '0.4', items: ['Erweiterte Tastaturbedienung und ein verständlicheres Tutorial.'] }
];
function compareAppVersions(a, b) {
  const left = a.split('.').map(Number), right = b.split('.').map(Number);
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const delta = (left[i] || 0) - (right[i] || 0);
    if (delta) return Math.sign(delta);
  }
  return 0;
}
function documentForSave() {
  return { ...doc, activePage: page, savedWith: APP_VERSION, settings: { ...settings } };
}
function showSavedReleaseNotes(savedDocument) {
  // No version means an old file. Do not guess an exact release for it.
  if (savedDocument.savedWith === undefined || savedDocument.savedWith && compareAppVersions(savedDocument.savedWith, APP_VERSION) >= 0) return;
  const releases = RELEASE_NOTES.filter(release => compareAppVersions(release.version, APP_VERSION) <= 0 &&
    (!savedDocument.savedWith || compareAppVersions(release.version, savedDocument.savedWith) > 0));
  if (!releases.length) return;
  const dialog = $('releaseDialog');
  $('releaseOrigin').textContent = savedDocument.savedWith
    ? tr('Gespeichert mit Version:') + ' ' + savedDocument.savedWith + ' · ' + tr('Aktuelle Version:') + ' ' + APP_VERSION
    : tr('Dieser ältere Stand enthält keine Versionsangabe. Die folgenden Versionsübersichten dienen zur Orientierung.');
  $('releaseContent').replaceChildren();
  for (const release of releases) {
    const heading = document.createElement('h3'); heading.textContent = 'v' + release.version;
    const list = document.createElement('ul');
    for (const item of release.items) {
      const entry = document.createElement('li'); entry.textContent = tr(item); list.append(entry);
    }
    $('releaseContent').append(heading, list);
  }
  dialog.showModal();
  $('releaseClose').focus();
}
$('releaseClose').onclick = () => $('releaseDialog').close();
$('releaseDialog').addEventListener('close', () => select(pos));
