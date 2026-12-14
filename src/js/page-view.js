// page-view — assembled in src/build.json order; shared classic-script scope.

// @part part-01
let pageView = '2';
try {
  pageView = readAppStorage('schmierpapier.pageView') === '1' ? '1' : '2'
} catch {}
$('pageView').value = pageView;
$('pageView').onchange = () => {
  pageView = $('pageView').value;
  try {
    if (!tutorial) writeAppStorage('schmierpapier.pageView', pageView)
  } catch {}
  renderSpread()
};

// @part part-02
// The companion and print pages have no editor. Position just the occupied cells
// on the same fixed grid and draw from the requested page without switching focus.
function staticPaper(p) {
  const sheet = document.createElement('div');
  sheet.className = 'paper' + (paperTypeAt(p) === 'millimeter' ? ' millimeter' : '');
  setPaperGrid(sheet, paperTypeAt(p));
  const cells = document.createElement('div');
  cells.className = 'cells';
  for (const i of occupiedCells(p)) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.dataset.index = i;
    cell.style.gridColumnStart = i % COLS + 1;
    cell.style.gridRowStart = Math.floor(i / COLS) + 1;
    paintCell(cell, i, p);
    cells.append(cell);
  }
  const layer = $('lineLayer').cloneNode(false);
  layer.removeAttribute('id');
  sheet.append(cells, layer);
  renderImages(true, sheet, p);
  renderFreehand(sheet, p);
  drawDocumentLines(layer, p);
  return sheet;
}

let companionCache;
function renderSpread() {
  scaleSpread();
  const spread = $('spread');
  spread.dataset.view = pageView;
  const first = pageView === '2' ? page - page % 2 : page;
  const last = pageView === '2' ? Math.min(first + 1, doc.pages.length - 1) : page;
  $('pageEdgePrevious').disabled = !!tutorial || first === 0;
  $('pageEdgeNext').disabled = !!tutorial || last >= doc.pages.length - 1;
  $('pageEdgePrevious').onclick = () => { if (!tutorial && first > 0) travel(first - 1 - page); };
  $('pageEdgeNext').onclick = () => { if (!tutorial && last < doc.pages.length - 1) travel(last + 1 - page); };
  const other = page % 2 === 0 ? page + 1 : page - 1;
  if (pageView === '2' && companionCache?.index === other && companionCache.cells === doc.pages[other] &&
      companionCache.font === settings.font && companionCache.element.parentNode === spread) return;
  companionCache = null;
  spread.querySelector('.companion')?.remove();
  spread.querySelectorAll('.paper-badge').forEach(el => el.remove());
  const badge = document.createElement('span');
  badge.className = 'paper-badge';
  badge.textContent = `Blatt ${page+1}`;
  $('paper').append(badge);
  if (pageView === '1') return;
  if (other >= doc.pages.length) {
    const blank = document.createElement('div');
    blank.className = 'paper companion blank-page';
    setPaperGrid(blank, 'blank');
    const button = document.createElement('button');
    button.textContent = '＋ Neues Blatt';
    button.title = 'Ein zweites Blatt hinzufügen';
    button.onclick = () => $('add').click();
    blank.append(button);
    companionCache = { index: other, cells: undefined, font: settings.font, element: blank };
    spread.append(blank);
    return
  }
  const companion = staticPaper(other);
  companion.classList.add('companion');
  const otherBadge = document.createElement('span');
  otherBadge.className = 'paper-badge';
  otherBadge.textContent = `Blatt ${other+1}`;
  companion.append(otherBadge);
  companion.addEventListener('click', e => {
    const r = companion.getBoundingClientRect(),
      x = (e.clientX - r.left) * 210 / r.width,
      y = (e.clientY - r.top) * 297 / r.height,
      col = Math.floor((x - 5) / 5),
      row = Math.floor((y - 5) / 5);
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return;
    if (region?.phase === 'place' && !regionFits(col, row)) return;
    page = other;
    persist();
    pos = row * COLS + col;
    if (region?.phase === 'place') {
      pasteRegion([col, row]);
      return
    }
    render();
    select(pos, true, true)
  });
  companionCache = { index: other, cells: doc.pages[other], font: settings.font, element: companion };
  if (other < page) spread.insertBefore(companion, $('paper'));
  else spread.append(companion);
}

// Feature action called by the shared keyboard dispatcher.
function holdPageTravel(code) {
  if (keyboardArea?.phase === 'select') cancelKeyboardArea();
  const delta = code === 'PageUp' ? -1 : 1;
  if (page + delta >= 0 && page + delta < doc.pages.length) travel(delta);
  if (keyboardArea?.phase === 'place' && region) {
    region.target = { x: pos % COLS, y: Math.floor(pos / COLS) }; renderRegion();
  }
}

// Feature action called by the shared keyboard dispatcher.
function holdPageView(code) {
  $('pageView').value = pageView === '2' ? '1' : '2';
  $('pageView').dispatchEvent(new Event('change', { bubbles: true }));
}
