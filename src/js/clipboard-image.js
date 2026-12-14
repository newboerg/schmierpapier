// @part part-01
function copyRegionImage(sourcePage, rect) {
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
    status(tr('Bild-Zwischenablage ist in diesem Browser nicht verfügbar.'));
    return;
  }
  // Start the clipboard operation during the user's click or key event. Safari
  // accepts a promise for the PNG while the canvas is being prepared.
  const image = (async () => {
    const source = {}, fontName = settings.font;
    // Keep only the selected page, even in a long document.
    for (const [field, values] of Object.entries(doc)) {
      if (Array.isArray(values)) source[field] = [structuredClone(values[sourcePage])];
    }
    await document.fonts.ready;
    const canvas = await renderExportPage(0, source, fontName, rect);
    return await new Promise((resolve, reject) => canvas.toBlob(blob =>
      blob ? resolve(blob) : reject(new Error('PNG')), 'image/png'));
  })();
  image.catch(() => {}); // Clipboard access may fail before the browser consumes the image.
  try {
    navigator.clipboard.write([new ClipboardItem({ 'image/png': image })])
      .then(() => status(tr('Bereich als Bild in die Zwischenablage kopiert.')))
      .catch(() => status(tr('Bild konnte nicht in die Zwischenablage kopiert werden.')));
  } catch {
    status(tr('Bild konnte nicht in die Zwischenablage kopiert werden.'));
  }
}
