// @part part-01
const shortcutSheetGroups = [
  ['Schreiben und Navigation', 'newline equal left right up down home end tab backtab backspace escape zoomIn zoomOut'],
  ['Mathematische Zeichen', 'fraction fractionDown fractionUp squareOpen squareClose digit8 digit9 multiply divide integral greek greekUp root rootDirect rootUp logic sets misc symbolSearch label large'],
  ['Hoch- und Tiefstellen', 'powers carries'],
  ['Geometriewerkzeuge', 'point compass ruler template axis style'],
  ['Stifte und Bearbeiten', 'digit1 digit2 digit3 digit4 digit5 digit6 digit7 strike cut copy copyImage erase image undo redo redoAlt'],
  ['Seiten und Ansicht', 'previous next add delete spread fullscreen'],
  ['Datei und Hilfe', 'new load loadHold save pdf print help hints settings']
];

const shortcutSheetCss = `
  .shortcut-sheet { font: var(--sheet-size, 8.2pt)/1.22 system-ui, sans-serif; position: relative; }
  .shortcut-sheet h3 { margin: 0 0 1.3mm; font-size: 15pt; line-height: 1.12; }
  .shortcut-sheet .sheet-heading { display: flex; align-items: baseline; gap: 3mm; }
  .shortcut-sheet .sheet-version { font-size: 8pt; white-space: nowrap; }
  .shortcut-sheet .sheet-meta {
    display: flex; flex-wrap: wrap; column-gap: 4mm;
    margin: 0 0 3mm; font-size: 8pt; color: #384b40;
  }
  .shortcut-sheet .sheet-meta strong { margin-inline-end: .8mm; }
  .shortcut-sheet .sheet-columns { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 3mm; }
  .shortcut-sheet .sheet-column h4 {
    font-size: 9.3pt; margin: 2.4mm 0 .7mm; padding-bottom: .5mm;
    border-bottom: .2mm solid #65786c;
  }
  .shortcut-sheet dl { margin: 0; }
  .shortcut-sheet .sheet-row {
    display: grid; grid-template-columns: minmax(0, 1.18fr) minmax(0, 1fr);
    gap: 2mm; align-items: baseline; padding: .55mm 0;
    border-bottom: .12mm solid #cbd4ce; break-inside: avoid;
  }
  .shortcut-sheet dt, .shortcut-sheet dd { margin: 0; overflow-wrap: anywhere; }
  .shortcut-sheet dd { text-align: right; font-weight: 650; }
  .shortcut-sheet .sheet-hints { color: #a02225; }
  :root[data-theme="dark"] .shortcut-sheet .sheet-hints { color: #ffa5a1; }
  .shortcut-sheet .sheet-fold, .shortcut-sheet .sheet-cover { display: none; }
  .shortcut-sheet.sheet-print {
    width: 194mm; height: 280mm;
    --sheet-size: 7.6pt;
  }
  .sheet-print .sheet-fold {
    display: block; position: absolute; left: 50%; top: 0; bottom: 0;
    border-inline-start: .25mm dashed #74877b; pointer-events: none;
  }
  .sheet-print :is(.sheet-panel, .sheet-cover) {
    position: absolute; box-sizing: border-box; top: 0;
    width: 280mm; height: 97mm; padding: 2mm;
    transform-origin: top left; transform: translateX(97mm) rotate(90deg);
  }
  .sheet-print .sheet-panel { left: 0; }
  .sheet-print .sheet-cover {
    display: grid; place-items: center; left: 50%;
  }
  .sheet-cover img { width: 270mm; height: auto; transform: rotate(180deg); }
  .sheet-print h3 { font-size: 13pt; margin-bottom: .6mm; }
  .sheet-print .sheet-meta { margin-bottom: .9mm; font-size: 7pt; }
  .sheet-print .sheet-column h4 { margin: 1mm 0 .45mm; padding-bottom: .25mm; font-size: 8.4pt; }
  .sheet-print .sheet-row {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    padding-block: .13mm; gap: 1mm; line-height: 1.05;
  }
  .sheet-print dt, .sheet-print dd { font-size: inherit; }
  .sheet-print h4 { line-height: 1.1; }
  .sheet-print.sheet-compact .sheet-row { padding-block: .1mm; }

`;

function shortcutSheetSections() {
  const groups = shortcutSheetGroups.map(([title, ids]) => ({ title, ids: ids.split(' ') }));
  const known = new Set(groups.flatMap(group => group.ids));
  for (const definition of shortcutDefinitions) {
    if (known.has(definition.id)) continue;
    if (/^(power|carry)\d$/.test(definition.id)) groups[2].ids.push(definition.id);
    else groups.at(-1).ids.push(definition.id);
  }
  const shortcuts = settings.shortcuts;
  const display = definition => shortcutTriggers(definition, shortcuts)
    .map(binding => shortcutLabel(binding) + (definition.hold ? '…' : ''));
  return groups.map(({ title, ids }) => {
    const rows = [];
    for (const id of ids) {
      if (id === 'newline' && settings.combineEnter) continue;
      const definition = shortcutById.get(id);
      const digit = /^(power|carry)(\d)$/.exec(id);
      if (digit && !Array.from({ length: 10 }, (_, n) => shortcuts[digit[1] + n]).some(Boolean)) {
        if (digit[2] === '0') rows.push({
          name: tr(digit[1] === 'power' ? 'Hochgestellte Ziffern 0–9' : 'Tiefgestellte Ziffern 0–9'),
          keys: tr(digit[1] === 'power' ? 'Shift + (0–9 / Num 0–9)' : 'Strg + (0–9 / Num 0–9)')
        });
        continue;
      }
      const keys = display(definition);
      if (id === 'equal' && settings.combineEnter) keys.unshift(...display(shortcutById.get('newline')));
      rows.push({ id, name: tr(definition.label) + (digit ? ' ' + digit[2] : ''),
        keys: [...new Set(keys)].join(' / ').replaceAll(' + ', '+') });
    }
    rows.sort((a, b) => a.name.localeCompare(b.name, language, { numeric: true }));
    return { title: tr(title), rows };
  });
}

function shortcutSheetColumns(sections) {
  const count = sections.reduce((total, section) => total + section.rows.length + 2, 0);
  const target = Math.ceil(count / 4);
  const columns = [[], [], [], []];
  let column = 0;
  let height = 0;
  for (const section of sections) {
    let remaining = section.rows;
    while (remaining.length) {
      if (column < columns.length - 1 && height + 3 > target) {
        column++;
        height = 0;
      }
      const capacity = column < columns.length - 1 ? target - height - 2 : remaining.length;
      const rows = remaining.slice(0, capacity);
      columns[column].push({ ...section, rows });
      height += rows.length + 2;
      remaining = remaining.slice(rows.length);
    }
  }
  return columns;
}

function shortcutSheetElement() {
  const sheet = document.createElement('section');
  sheet.className = 'shortcut-sheet';
  const heading = document.createElement('h3');
  heading.textContent = tr('Schmierpapier · Spickzettel');
  const titleRow = document.createElement('div');
  titleRow.className = 'sheet-heading';
  const version = document.createElement('span');
  version.className = 'sheet-version';
  version.textContent = 'v' + APP_VERSION;
  titleRow.append(heading, version);
  const legend = document.createElement('p');
  legend.className = 'sheet-meta';
  for (const [symbol, description] of [
    ['…', 'Taste gedrückt halten'],
    ['+', 'Tasten gleichzeitig drücken'],
    ['/', 'Eine der gezeigten Belegungen verwenden']
  ]) {
    const item = document.createElement('span');
    const sign = document.createElement('strong');
    sign.textContent = symbol;
    item.append(sign, document.createTextNode(' ' + tr(description)));
    legend.append(item);
  }
  const columns = document.createElement('div');
  columns.className = 'sheet-columns';
  for (const sections of shortcutSheetColumns(shortcutSheetSections())) {
    const column = document.createElement('div');
    column.className = 'sheet-column';
    for (const { title, rows } of sections) {
      const header = document.createElement('h4');
      header.textContent = title;
      const list = document.createElement('dl');
      for (const { id, name, keys } of rows) {
        const row = document.createElement('div');
        row.className = 'sheet-row';
        const term = document.createElement('dt'), value = document.createElement('dd');
        if (id === 'hints') row.classList.add('sheet-hints');
        term.textContent = name;
        value.textContent = keys;
        row.append(term, value);
        list.append(row);
      }
      column.append(header, list);
    }
    columns.append(column);
  }
  const fold = document.createElement('div');
  fold.className = 'sheet-fold';
  fold.setAttribute('aria-hidden', 'true');
  const panel = document.createElement('div');
  panel.className = 'sheet-panel';
  panel.append(titleRow, legend, columns);
  sheet.append(fold, panel);
  return sheet;
}

async function printShortcutSheet() {
  document.getElementById('shortcutSheetPrintFrame')?.remove();
  const frame = document.createElement('iframe');
  frame.id = 'shortcutSheetPrintFrame';
  frame.tabIndex = -1;
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed; inset:0 auto auto 0; width:194mm; height:278mm; border:0; opacity:0; pointer-events:none';
  document.body.append(frame);
  const sheetDoc = frame.contentDocument;
  sheetDoc.documentElement.lang = language;
  sheetDoc.title = tr('Schmierpapier · Spickzettel');
  const style = sheetDoc.createElement('style');
  style.textContent = `@page { size: A4 portrait; margin: 8mm; }
    body { margin: 0; color: #17231d; background: white; }${shortcutSheetCss}`;
  sheetDoc.head.append(style);
  const sheet = shortcutSheetElement();
  sheet.classList.add('sheet-print');
  const cover = sheetDoc.createElement('div');
  cover.className = 'sheet-cover';
  const wordmark = document.querySelector('.brand img').cloneNode();
  cover.append(wordmark);
  sheet.append(cover);
  sheetDoc.body.append(sheet);
  const panel = sheet.querySelector('.sheet-panel');
  if (panel.scrollHeight > panel.clientHeight) {
    sheet.classList.add('sheet-compact');
    for (let tenths = 74; tenths >= 54 && panel.scrollHeight > panel.clientHeight; tenths -= 2) {
      sheet.style.setProperty('--sheet-size', tenths / 10 + 'pt');
    }
  }
  await wordmark.decode().catch(() => {});
  if (!frame.isConnected) return;
  frame.contentWindow.addEventListener('afterprint', () => frame.remove(), { once: true });
  frame.contentWindow.print();
}

function renderShortcutSheetArticle() {
  const button = document.createElement('button');
  button.id = 'shortcutSheetPrint';
  button.type = 'button';
  button.textContent = tr('Spickzettel drucken');
  button.onclick = printShortcutSheet;
  const style = document.createElement('style');
  style.textContent = shortcutSheetCss;
  const box = document.createElement('div');
  box.className = 'shortcut-sheet-preview';
  box.append(shortcutSheetElement());
  const content = document.createElement('div');
  content.append(style, button, box);
  return content;
}
