// @part part-01
const searchOperators = [
  ['=', 'Gleich'], ['≠', 'Ungleich'], ['<', 'Kleiner als'], ['>', 'Größer als'],
  ['≤', 'Kleiner oder gleich'], ['≥', 'Größer oder gleich'], ['≈', 'Ungefähr gleich'],
  ['≡', 'Identisch'], ['∝', 'Proportional zu'],
  ['+', 'Plus'], ['−', 'Minus', '-'], ['·', 'Malpunkt', '* × multiplikation multiplication'],
  ['√', 'Quadratwurzel', 'wurzel root racine'], ['∫', 'Integral'],
  ['∑', 'Summenzeichen', 'summe sum sigma somme'], ['∏', 'Produktzeichen', 'produkt product produit']
];
let symbolSearchMatches = [];
let symbolSearchIndex = -1;

function symbolSearchFold(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ß', 'ss');
}

function symbolSearchCatalog() {
  const greek = greekChoices.map(([symbol, name]) => ({
    symbol, label: tr(name).split(' · ')[1], key: name.split(' · ')[1].split(' ')[0],
    suffix: name.endsWith('am Wortende'), greek: true
  }));
  const operators = searchOperators.map(([symbol, name, aliases]) => ({
    symbol, label: tr(name), name, aliases
  }));
  const buttons = [...document.querySelectorAll('#miscMenu [data-symbol], #setsMenu [data-symbol], #logicMenu [data-symbol], #bracketOpenMenu [data-symbol]:not([data-size]), #bracketCloseMenu [data-symbol]:not([data-size])')];
  const existing = new Set(operators.map(entry => entry.symbol));
  const palette = buttons.filter(button => {
    if (existing.has(button.dataset.symbol)) return false;
    existing.add(button.dataset.symbol);
    return true;
  }).map(button => ({
    symbol: button.dataset.symbol, label: button.title,
    name: localeSources.get(button)?.title?.source
  }));
  return [...greek, ...operators, ...palette];
}

function findSymbols(catalog, input) {
  const raw = input.trim();
  if (!raw) return catalog;
  const exactSymbol = catalog.filter(entry => entry.symbol === raw);
  if (exactSymbol.length) return exactSymbol;
  const query = symbolSearchFold(raw);
  const greekQuery = raw.match(/^(\p{L}+)(?:[\s-]+(\p{L}+))?$/u);
  if (greekQuery) {
    const [, name, suffix] = greekQuery;
    const variant = symbolSearchFold(suffix || '');
    const lower = ['klein', 'lowercase', 'minuscule', 'small'].includes(variant);
    const upper = ['gross', 'uppercase', 'majuscule', 'capital'].includes(variant);
    const wantUpper = upper || !lower && /^\p{Lu}/u.test(name);
    if (!suffix || lower || upper) {
      const greek = catalog.filter(entry => entry.greek && !entry.suffix &&
        [entry.key, entry.label.split(' ')[0]].some(key => symbolSearchFold(key) === symbolSearchFold(name)) &&
        wantUpper === (entry.symbol === entry.symbol.toUpperCase()));
      if (greek.length) return greek;
    }
  }
  const terms = query.split(/\s+/);
  return catalog.filter(entry => {
    const searchable = symbolSearchFold([entry.symbol, entry.label, entry.name, entry.key, entry.aliases].join(' '));
    return terms.every(term => searchable.includes(term));
  });
}

function updateSymbolSearch() {
  const list = $('symbolSearchResults');
  symbolSearchMatches = findSymbols(symbolSearchCatalog(), $('symbolSearchInput').value);
  symbolSearchIndex = -1;
  $('symbolSearchInput').removeAttribute('aria-activedescendant');
  $('symbolSearchEmpty').hidden = symbolSearchMatches.length > 0;
  list.replaceChildren(...symbolSearchMatches.map((entry, index) => {
    const option = document.createElement('div');
    option.className = 'symbol-search-option';
    option.id = 'symbol-search-option-' + index;
    option.dataset.index = index;
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', 'false');
    const glyph = document.createElement('span');
    glyph.className = 'symbol-search-glyph';
    glyph.textContent = entry.symbol;
    option.append(glyph, document.createTextNode(entry.label));
    return option;
  }));
  list.scrollTop = 0;
}

function moveSymbolSearch(step) {
  if (!symbolSearchMatches.length) return;
  const options = $('symbolSearchResults').children;
  options[symbolSearchIndex]?.setAttribute('aria-selected', 'false');
  if (symbolSearchIndex < 0) symbolSearchIndex = step > 0 ? 0 : options.length - 1;
  else symbolSearchIndex = (symbolSearchIndex + step + options.length) % options.length;
  const option = options[symbolSearchIndex];
  option.setAttribute('aria-selected', 'true');
  $('symbolSearchInput').setAttribute('aria-activedescendant', option.id);
  option.scrollIntoView({ block: 'nearest' });
}

function closeSymbolSearch() {
  $('symbolSearchDialog').close();
  select(pos);
}

function chooseSearchSymbol(index) {
  const entry = symbolSearchMatches[index];
  if (!entry || !$('symbolSearchDialog').open) return;
  closeSymbolSearch();
  if (entry.greek) insertGreek(entry.symbol);
  else if (relationSymbols.includes(entry.symbol)) insertRelation(entry.symbol);
  else insertMathSymbol(entry.symbol);
}

function openSymbolSearch() {
  if (tutorial || document.querySelector('dialog[open]')) return;
  closeExtraMenu();
  closeRelationMenu();
  closeGreekMenu();
  clearPendingInputShortcuts();
  const field = $('symbolSearchInput');
  field.value = '';
  updateSymbolSearch();
  $('symbolSearchDialog').showModal();
  field.focus();
}

function handleSymbolSearchKey(event) {
  if (event.isComposing) return false;
  const dialog = $('symbolSearchDialog');
  if (dialog.open) {
    const fromInput = event.target === $('symbolSearchInput');
    if (event.key !== 'Escape' && (!fromInput || !['ArrowUp', 'ArrowDown', 'Enter'].includes(event.key))) return false;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.key === 'Escape') {
      swallowedInputKeys.add(inputKeyCode(event));
      closeSymbolSearch();
    } else if (event.key !== 'Enter') {
      moveSymbolSearch(event.key === 'ArrowDown' ? 1 : -1);
    } else if (!event.repeat) {
      swallowedInputKeys.add(inputKeyCode(event));
      chooseSearchSymbol(symbolSearchMatches.length === 1 ? 0 : symbolSearchIndex);
    }
    return true;
  }
  if (event.key !== 'F2' || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey ||
      editableDialogField(event.target) || tutorial || document.querySelector('dialog[open]')) return false;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (!event.repeat) openSymbolSearch();
  return true;
}

$('symbolSearchOpen').onclick = openSymbolSearch;
$('symbolSearchClose').onclick = closeSymbolSearch;
$('symbolSearchDialog').addEventListener('cancel', event => {
  event.preventDefault();
  closeSymbolSearch();
});
$('symbolSearchInput').addEventListener('input', updateSymbolSearch);
$('symbolSearchResults').addEventListener('click', event => {
  const option = event.target.closest('[role="option"]');
  if (option) chooseSearchSymbol(Number(option.dataset.index));
});
