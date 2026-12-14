# Quellen und Zusammenbau

Die fertige Datei ist `../schmierpapier.html`. Sie wird aus diesen Quellen erzeugt und nicht direkt bearbeitet. Alle App-Teilquellen liegen unter `src/`; `../build.py` ist das einzige benötigte Build-Werkzeug. Es verwendet nur die Python-Standardbibliothek (Python 3.10 oder neuer).

```sh
python3 build.py          # Einmalig erzeugen (im Projekt-Hauptordner)
python3 build.py --watch  # Nach jedem Speichern einer Quelle automatisch neu erzeugen
python3 build.py --check  # Prüfen, ob die erzeugte Datei aktuell ist; nichts schreiben
python3 -m unittest discover -s src/tests -v
```

Unter Windows gegebenenfalls `py -3` statt `python3` verwenden. `--watch` läuft, bis du Strg+C drückst. Die fertige Datei im Browser neu laden, um Änderungen zu sehen. `src/index.html` enthält Build-Platzhalter und ist keine ausführbare Vorschau.

Für die Build-Tests genügt Python. Die optionalen Browsertests öffnen die fertige Datei lokal in einem eigenen Browserkontext. Ohne Playwright oder passenden Browser überspringt der Testlauf diese Tests.

Mit installiertem Google Chrome oder Chromium kannst du die gesamte Testsuite zum Beispiel mit `uv` ausführen. Für Firefox und WebKit benötigst du zusätzlich die jeweilige Playwright-Browserinstallation.

```sh
uv run --with playwright python -m unittest discover -s src/tests -v
SP_BROWSER=firefox uv run --with playwright python -m unittest discover -s src/tests -v
SP_BROWSER=webkit uv run --with playwright python -m unittest discover -s src/tests -v
```

| Quelle | Inhalt |
|---|---|
| `index.html` | Grundgerüst und Buttons, mit deutschen Fallback-Texten |
| `styles.css` | Layout, Papier und Werkzeugdarstellung |
| `version.txt` | Aktuelle Entwicklungsversion |
| `js/basics.js`, `js/editor.js`, `js/rendering.js` | Gemeinsamer Zustand, Kästchen, Schreiben und Darstellung |
| `js/history.js`, `js/undo.js`, `js/redo.js` | Gemeinsame Historie und ihre Buttons |
| `js/settings.js`, `js/decimal-marks.js`, `js/task-labels.js`, `js/release-notes.js` | Einstellungen, Satzzeichenebene, zweispaltige Aufgabenbezeichnungen und Offline-Versionsübersichten |
| `js/toolbar-layout.js` | Andocken und gruppiertes Packen der Leiste, sichtbare Arbeitsfläche und Menüpositionierung |
| `js/hold-progress.js` | Gemeinsamer Fortschrittsrahmen und Buttonzuordnung der Halte-Tasten |
| `js/keyboard.js` | Halte-Tasten, Tastenkombinationen und Weiterleitung an Features |
| `js/regions.js`, `js/geometry.js` | Gemeinsame Bereichsauswahl und Geometriehilfen |
| `js/file-io.js` | Lesen, Speichern, Dokumentprüfung und lokale Sicherung |
| `js/export.js` | PDF und Druck |
| `js/compass.js`, `js/set-square.js`, `js/number-line.js`, `js/function-template.js` | Geometriewerkzeuge |
| `js/brackets.js` | Klammerformen und gemeinsame freie Höhenwahl für Klammern, Wurzeln und Integrale |
| `js/large-text.js` | Einrastender U-Modus, doppelhohe Buchstaben/Zahlen und ihre Darstellung |
| `js/integral.js` | Unbestimmte und bestimmte Integrale, Eingabe und Zuordnung der Grenzen |
| `js/symbol-search.js` | Lokale Symbolsuche über die vorhandenen Paletten und Symbolnamen |
| `js/symbol-menus.js`, `js/logic.js`, `js/sets.js`, `js/percent.js` | Gemeinsame Symbolmenüs und deren Logik-, Mengen- und verschiedene Zeichen |
| Übrige `js/*.js` | Einzelne Features wie Wurzeln, Integral, Marker, Radierer, Durchstreichen, Ansichten, Seiten, Hilfe und Tutorial |
| `i18n/de.js`, `i18n/en.js`, `i18n/fr.js` | Je Sprache UI-Texte, Hilfe, Tutorial-Übersetzungen, Meldungsformate und Speicherhinweise |
| `i18n/consent-eu.js` | Zusätzliche EU-Sprachen nur für den Speicherhinweis |
| `assets/fonts/` | Eingebettete Schriften mit unveränderten Lizenz-Metadaten |
| `assets/logos/` | Eingebettete SVG-Logos |
| `build.json` | Verwendete Dateien, Assets und genaue Zusammenbaureihenfolge |
| `tests/test_build.py` | Tests für Build, Übersetzungsprüfung, Assets und Watch-Modus |
| `tests/test_browser.py` | Optionale Browsertests für Eingabe, Werkzeuge, Seitenwechsel, Speichern und Export |

## JavaScript-Reihenfolge

Dies ist bewusst kein neues ES-Modulsystem. Der Build setzt die Dateien zu **einem klassischen Script mit gemeinsamem Gültigkeitsbereich** zusammen. Das erhält die bisherige Funktionssichtbarkeit und die Reihenfolge der Ereignisbehandlung, die etwa für Tutorial und Tastaturwerkzeuge wichtig ist.

Einige Feature-Dateien haben mehrere Abschnitte, markiert mit `// @part part-01` usw. `build.json` legt fest, an welcher Stelle jeder Abschnitt im fertigen Script steht. Ein Abschnitt wird genau einmal eingebunden. Vorhandene Abschnitte beim Bearbeiten nicht umbenennen oder löschen, ohne das Manifest anzupassen. Innerhalb eines passenden Abschnitts lassen sich Funktionen normal ändern und ergänzen. Für eine neue JS-Datei einen Abschnitt anlegen und in `build.json` aufnehmen; unaufgeführte JS-Dateien meldet der Build als Fehler.

Deutschsprachige Texte dienen weiterhin auch als stabile Übersetzungsschlüssel in HTML und Logik. Die eigentlichen Sprachdaten liegen in den drei Sprachdateien. `helpInitial` und `helpAdditions` bewahren die bestehende Reihenfolge der Hilfeartikel; neue Artikel in allen drei Sprachdateien unter `helpAdditions` ergänzen, sie werden automatisch übernommen. `dynamicPatterns` übersetzt zusammengesetzte Meldungen. Neue UI-Schlüssel müssen in allen drei Sprachdateien vorkommen; die Gesamtzahl der Hilfeartikel muss übereinstimmen.

## Assets und Ausgabe

`{{styles}}` und `{{scripts}}` im HTML-Grundgerüst werden durch CSS und JavaScript ersetzt. `{{version}}` stammt aus `version.txt`. Asset-Platzhalter wie `{{asset:assets/logos/wordmark.svg}}` werden anhand von `build.json` als Base64-Daten-URLs eingebettet. Daher benötigt die fertige HTML-Datei weiterhin keine zusätzlichen Dateien und kein Internet.

Der Build schreibt reproduzierbar und ersetzt die Ausgabe erst nach erfolgreicher Prüfung. Bei fehlenden Quellen, nicht aufgeführten Abschnitten oder unvollständigen Sprachdaten bleibt die letzte gültige HTML-Datei erhalten. `--check` ist eine Quellen-/Ausgabeprüfung, kein Ersatz für Funktionstests im Browser. Eine alternative Ausgabe ist mit `python3 build.py --output /tmp/schmierpapier-test.html` möglich.

Die Lizenzen und Herkunftshinweise der Caveat-/DejaVu-Schriften bleiben in HTML und Schrift-Metadaten erhalten. Schriftdateien nicht ohne ihre Hinweise ersetzen.

**Kein Upload:** Build und Watch-Modus arbeiten ausschließlich lokal. Sie laden keine Pakete und übertragen keine Dateien. Zur Veröffentlichung wird die erzeugte `schmierpapier.html` benötigt, nicht der `src`-Ordner. Die bestehende Homepage ist eine separate Quelle in `../homepage/`.

Neue Release-Übersichten in `js/release-notes.js` pflegen, einschließlich aller UI-Übersetzungen. `savedWith` ist die speichernde App-Version; `version: 1` bleibt die Dateiformat-Version. `settings` enthält Haltezeit und Schrift; `decimalMarks` und `taskLabels` sind seitenparallele Kästchen-Maps. Neue Persistenzschlüssel immer in der Widerrufsliste von `storage-consent.js` führen.

`settings.toolbarPosition` akzeptiert `top`, `bottom`, `left`, `right` (Standard: `top`). Die seitliche Packung misst die echten übersetzten Gruppen bei mehreren Breiten und wählt die schmalste passende Anordnung. Die CSS-Variablen `--toolbar-top/bottom/left/right` reservieren Platz; `workspaceViewport()` beschreibt die unverdeckte Fläche. Neue Button-Gruppen im Header als `.toolbar-group` mit übersetztem `aria-label` ergänzen. `positionToolbarMenu()` setzt Menüs zur Arbeitsfläche hin. Layoutbeobachter dürfen durch unveränderte Zoom-Beschriftungen keine weiteren Layouts auslösen.

`js/images.js` verwaltet die transaktionale Bildauswahl, normalisierte PNG-Ausschnitte mit DPI-Metadaten und `doc.images` als parallele Seitenliste. Bereiche sind in Schreibkästchen gespeichert, Auflösung in dpi. Bilder werden vor der Schrift gerendert; `paintImages` übernimmt sie in PDF. Externe URLs und SVG-Bilder werden beim Import nicht akzeptiert. `settings.theme` ist `system`, `light` oder `dark`; `settings.imageDpi` liegt zwischen 100 und 600 in Hunderterschritten.

Die eingebettete Symbolschrift enthält zusätzlich das Parallelzeichen U+2225 aus DejaVu Sans Oblique. Die Original-Lizenz- und Herkunftsmetadaten bleiben erhalten. Große Dokumente begrenzen den Umfang der Rückgängig-Historie auf einen Speicherrahmen.

Die Bildsitzung hält das Original als dekodiertes Raster mit temporärer Blob-URL; kein DPI-Resampling beim Laden. Erst `applyImageSession` erzeugt den endgültigen Ausschnitt und seine DPI-Metadaten. Blob-URLs werden bei Ersetzen und Beenden der Sitzung freigegeben.

`js/fractions.js`: Bruch-Komforteingabe (V halten), erzeugt normale Kästchenzeichen, Satzzeichen und deduplizierte Stiftlinien in einer Historienaktion; kein neues Speicherformat.

`js/line-style.js` verwaltet `settings.lineStyle` (`solid`/`dashed`) und die gemeinsamen J/H-Langdruckaktionen vor der Geometrie-Ereignisbehandlung. Normale Linien und Bleistiftsegmente können an Index 5 `true` tragen; Bleistiftsegmente ohne Gruppen-ID verwenden dann `''` an Index 4. Zahlenstrahlen tragen optional `true` an Index 6. Bestehende Arrayformen bleiben gültig. Metadaten beim Teilen/Kopieren bewahren. Gruppierte Bleistiftpfade werden auch im PDF zusammen gezeichnet, damit Zirkel-Strichelungen nicht je Segment neu beginnen.

`js/construction-points.js` speichert `doc.constructionPoints` als parallele Seitenliste aus `{x,y,label,color}` in Millimetern. Punkte sind keine Kästchenzeichen; Platzierung rastet am Papier-Zeichenraster ein. SVG/PDF-Darstellung, Importprüfung und transaktionale Platzierung liegen zusammen. Vorschaumarkierungen nicht in Druck und Begleitseite kopieren.

`js/input-dialog.js` wird direkt nach dem Grundlagen-Start eingebunden. Der erste Capture-Handler merkt physisch gehaltene Tasten, schützt neue Eingabefelder bis zum Loslassen und vereinheitlicht Werkzeugbestätigungen. `requestInput` und `requestConfirmation` sind asynchron; Aufrufer müssen das Ergebnis abwarten. Die native Dateiauswahl bleibt erhalten. Tutorial-Prüfungen dürfen durch den gemeinsamen Dispatcher nicht umgangen werden.

`js/keyboard-notice.js` zeigt den Tastatur-Starthinweis nach Speicherabfrage und Versionshinweisen. Die Unterdrückung ist eine Browserpräferenz, kein Dokumentinhalt; der Schlüssel ist in `APP_STORAGE_KEYS` enthalten. Die bereits eingebettete OfflineConsole-Schrift dient als zusätzlicher Fallback für Währungs-/Satzzeichen und ↯, auch beim PDF-Export.

Die Tastaturbelegung liegt in `settings.shortcuts` (nur Abweichungen von den Standardwerten) und `settings.combineEnter`. `js/shortcut-bindings.js` enthält den Katalog, die Konfliktprüfung und die Zuordnung zu den vorhandenen Werkzeugabläufen. `js/shortcut-editor.js` bearbeitet eine Kopie und übernimmt sie erst beim Speichern. `.schmier` behält das Dateischema `version: 1`.
