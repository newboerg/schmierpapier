// @part part-01
function copyRegionImage(sourcePage, rect) {
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
    status(tr('Bild-Zwischenablage ist in diesem Browser nicht verfügbar.'));
    return;
  }
  // Start the clipboard operation during the user's click or key event. Safari
  // accepts a promise for the PNG while the canvas is being prepared.
  const image = (async () => {
    await document.fonts.ready;
    const full = await renderExportPage(sourcePage);
    const scale = 8;
    const canvas = document.createElement('canvas');
    canvas.width = rect.w * 5 * scale;
    canvas.height = rect.h * 5 * scale;
    canvas.getContext('2d').drawImage(full, (5 + rect.x * 5) * scale, (5 + rect.y * 5) * scale,
      canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => canvas.toBlob(blob =>
      blob ? resolve(blob) : reject(new Error('PNG')), 'image/png'));
  })();
  try {
    navigator.clipboard.write([new ClipboardItem({ 'image/png': image })])
      .then(() => status(tr('Bereich als Bild in die Zwischenablage kopiert.')))
      .catch(() => status(tr('Bild konnte nicht in die Zwischenablage kopiert werden.')));
  } catch {
    image.catch(() => {});
    status(tr('Bild konnte nicht in die Zwischenablage kopiert werden.'));
  }
}
