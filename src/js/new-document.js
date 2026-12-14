// new-document — assembled in src/build.json order; shared classic-script scope.

// @part part-01
// A pending cut or drawing gesture must never refer to a different document.
function prepareDocumentReplacement(restoreSettings = false) {
  finishPenGesture();
  endGuidedPen();
  cancelImageSession(false);
  cancelConstructionPoint(false);
  cancelStretchBracket(false);
  finishMark();
  finishNumberLabels(false);
  cancelKeyboardArea();
  cancelKeyboardLine();
  cancelStrike();
  hideCompass(false, false);
  stopFunctionTemplate();
  Object.assign(geo, { visible: false, placing: false, gesture: null, keyboard: null, edgeHover: null });
  cancelNumberLine(false);
  cancelRegion();
  resetCorner();
  decimalInput = null;
  checkpoint({ restoreSettings });
}

$('newFile').onclick = async () => {
  const hasContent = doc.pages.some(p => Object.keys(p).length) || ['lines', 'pencilLines', 'numberLines', 'freehand',
      'tallBrackets', 'images', 'constructionPoints'
    ].some(field => doc[field].some(p => p.length)) || ['highlights', 'carries', 'powers', 'fractionEquals', 'decimalMarks', 'taskLabels']
    .some(field => doc[field].some(p => Object.keys(p).length));
  if (hasContent && !await requestConfirmation(
      'Neue Datei erstellen? Das aktuelle Dokument wird ersetzt. Speichere es vorher bei Bedarf als .schmier-Datei.'
      )) return;
  prepareDocumentReplacement();
  doc = validate({
    version: 1,
    grid: 'inset-a4',
    name: 'Mein Rechenblatt',
    pages: [{}]
  });
  page = 0;
  pos = 0;
  returnColumn = 0;
  changed();
  select(pos);
};
