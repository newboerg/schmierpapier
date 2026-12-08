// @part part-01
const shortcutSheetGroups = [
  ['Schreiben und Navigation', 'newline equal left right up down home end tab backtab backspace escape zoomIn zoomOut'],
  ['Mathematische Zeichen', 'fraction fractionDown fractionUp squareOpen squareClose digit8 digit9 multiply divide integral greek greekUp root rootDirect rootUp logic sets misc symbolSearch label large'],
  ['Hoch- und Tiefstellen', 'powers carries'],
  ['Geometriewerkzeuge', 'point compass ruler template axis style'],
  ['Stifte und Bearbeiten', 'digit1 digit2 digit3 digit4 digit5 digit6 digit7 strike cut copy erase image undo redo redoAlt'],
  ['Seiten und Ansicht', 'previous next add delete spread fullscreen'],
  ['Datei und Hilfe', 'new load loadHold save pdf print help hints settings']
];

const shortcutSheetCss = `
  .shortcut-sheet { font: var(--sheet-size, 8.2pt)/1.22 system-ui, sans-serif; position: relative; }
  .shortcut-sheet h3 { margin: 0 0 1.3mm; font-size: 15pt; line-height: 1.12; }
  .shortcut-sheet .sheet-meta { margin: 0 0 3mm; font-size: 8pt; color: #384b40; }
  .shortcut-sheet .sheet-columns { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12mm; }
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
  .shortcut-sheet .sheet-fold {
    position: absolute; left: 50%; top: 0; bottom: 0;
    border-inline-start: .25mm dashed #74877b; pointer-events: none;
  }
  .shortcut-sheet.sheet-compact .sheet-row { padding-block: .22mm; }
  .shortcut-sheet.sheet-compact .sheet-column h4 { margin-block: 1.5mm .5mm; }
  @media print {
    .shortcut-sheet { min-height: 279mm; }
    .shortcut-sheet :is(h3, .sheet-meta) { max-width: 90mm; }
  }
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
      rows.push({ name: tr(definition.label) + (digit ? ' ' + digit[2] : ''),
        keys: [...new Set(keys)].join(' / ') });
    }
    rows.sort((a, b) => a.name.localeCompare(b.name, language, { numeric: true }));
    return { title: tr(title), rows };
  });
}

function shortcutSheetColumns(sections) {
  const count = sections.reduce((total, section) => total + section.rows.length + 2, 0);
  const target = Math.ceil(count / 2);
  const columns = [[], []];
  let height = 0;
  for (const section of sections) {
    const fit = Math.max(0, Math.min(section.rows.length, target - height - 2));
    if (fit) {
      columns[0].push({ ...section, rows: section.rows.slice(0, fit) });
      height += fit + 2;
    }
    if (fit < section.rows.length) {
      columns[1].push({ ...section, rows: section.rows.slice(fit) });
      height = target;
    }
  }
  return columns;
}

function shortcutSheetElement() {
  const sheet = document.createElement('section');
  sheet.className = 'shortcut-sheet';
  const heading = document.createElement('h3');
  heading.textContent = tr('Schmierpapier · Spickzettel');
  const legend = document.createElement('p');
  legend.className = 'sheet-meta';
  legend.textContent = 'v' + APP_VERSION + ' · ' + tr('… = halten · + = gleichzeitig · / = Alternative');
  const columns = document.createElement('div');
  columns.className = 'sheet-columns';
  for (const sections of shortcutSheetColumns(shortcutSheetSections())) {
    const column = document.createElement('div');
    column.className = 'sheet-column';
    for (const { title, rows } of sections) {
      const header = document.createElement('h4');
      header.textContent = title;
      const list = document.createElement('dl');
      for (const { name, keys } of rows) {
        const row = document.createElement('div');
        row.className = 'sheet-row';
        const term = document.createElement('dt'), value = document.createElement('dd');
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
  sheet.append(fold, heading, legend, columns);
  return sheet;
}

function printShortcutSheet() {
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
  sheetDoc.body.append(sheet);
  const heightLimit = frame.clientHeight;
  if (sheet.scrollHeight > heightLimit) {
    sheet.classList.add('sheet-compact');
    for (let size = 8; size >= 6 && sheet.scrollHeight > heightLimit; size -= .2) {
      sheet.style.setProperty('--sheet-size', size.toFixed(1) + 'pt');
    }
  }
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
