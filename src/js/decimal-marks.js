// Decimal separators are a third cell layer, independent of the main character.
// @part part-01
// Slightly beyond the cell edge, leaving room for the right-aligned subscript.
const DECIMAL_MARK_X = 10.5;
let decimalInput = null;
function writeDecimalMark(character, index) {
  const owner = doc.tallBrackets[page].find(entry => entry.text && bracketOccupies(entry, index));
  doc.decimalMarks[page][owner?.upper ?? index] = { text: character, color: ink };
}

function decimalMarkLayout(index, tall) {
  return {
    x: (tall ? 10.4 : DECIMAL_MARK_X) + index % COLS * 5,
    y: (tall ? 10 : 9.7) + Math.floor(index / COLS) * 5,
    size: tall ? 11 : 4.2
  };
}

function pageDecimalMarks(p, source = doc) {
  const tallOwners = new Set(source.tallBrackets[p].filter(entry => entry.text).map(entry => entry.upper));
  return Object.entries(source.decimalMarks[p]).map(([index, mark]) => {
    const tall = tallOwners.has(+index);
    return { mark, tall, ...decimalMarkLayout(+index, tall) };
  });
}

function drawDecimalMarks(layer, p) {
  for (const { mark, tall, x, y, size } of pageDecimalMarks(p)) {
    geoSvg('text', { x, y, class: 'decimal-mark', 'font-size': size, fill: mark.color,
      'text-anchor': tall ? 'middle' : 'start',
      'dominant-baseline': tall ? 'central' : 'alphabetic' }, layer).textContent = mark.text;
  }
}
