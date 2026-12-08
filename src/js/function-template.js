// @part part-01
// All coordinates are millimetres. One graph unit is 10 mm on both axes.
const templateGuides = [
  { label: 'y = x²', origin: [0, 0], from: -4, to: 4, fn: x => x * x },
  { label: 'y = sin x', origin: [-10 * Math.PI, -113], from: 0, to: 2 * Math.PI, fn: Math.sin },
  { label: 'y = cos x', origin: [-10 * Math.PI, -141], from: 0, to: 2 * Math.PI, fn: Math.cos },
  { label: 'y = tan x', origin: [-12, -65], from: -Math.PI / 4, to: Math.PI / 4, fn: Math.tan }
].map(guide => {
  const count = Math.ceil((guide.to - guide.from) * 55);
  const points = Array.from({ length: count + 1 }, (_, index) => {
    const x = guide.from + index / count * (guide.to - guide.from);
    return [guide.origin[0] + x * 10, guide.origin[1] - guide.fn(x) * 10];
  });
  return { ...guide, points };
});
let functionTemplate = null;

function templatePoint(point, inverse = false) {
  const { angle, pivot, guide } = functionTemplate;
  const origin = templateGuides[guide].origin;
  const from = inverse ? pivot : origin;
  const to = inverse ? origin : pivot;
  const radians = (inverse ? -angle : angle) * Math.PI / 180;
  const x = point[0] - from[0], y = point[1] - from[1];
  return [to[0] + x * Math.cos(radians) - y * Math.sin(radians),
    to[1] + x * Math.sin(radians) + y * Math.cos(radians)];
}

function templatePath(points) {
  return points.map((point, index) => (index ? 'L' : 'M') + point.join(' ')).join(' ');
}

function templateRange(guide, start, end) {
  return templateGuides[guide].points.slice(Math.min(start, end), Math.max(start, end) + 1);
}

function stopFunctionTemplate() {
  functionTemplate = null;
  $('functionTemplateOverlay')?.remove();
  $('functionTemplateToggle').setAttribute('aria-pressed', 'false');
}

function templateStatus() {
  const state = functionTemplate;
  status(tr({
    move: 'Schablone: Pfeiltasten verschieben den Drehpunkt. Tab wechselt die Kurve. Enter oder Y bestätigt.',
    rotate: 'Schablone: Links/Rechts dreht. Leertaste wechselt zwischen Raster und freier Drehung. Enter oder Y bestätigt.',
    start: 'Schablone: Links/Rechts wählt den Anfang. Tab wechselt die Kurve. Enter oder Y bestätigt.',
    end: 'Schablone: Links/Rechts wählt das Ende. Enter oder Y zeichnet den Abschnitt.',
    mouse: 'Schablone: Drehpunkt ziehen, am Griff drehen, mit rechts eine Kurve nachziehen. Umschalt löst die Winkelrastung.'
  }[state.phase]));
}

function toggleFunctionTemplate(keyboard = false) {
  if (tutorial) return;
  if (functionTemplate) { stopFunctionTemplate(); select(pos); return; }
  finishMark();
  if (imageSession) cancelImageSession();
  if (constructionPointTool) cancelConstructionPoint();
  cancelStretchBracket();
  hideCompass();
  if (geo.visible) toggleGeo();
  cancelNumberLine(true, true);
  cancelKeyboardLine();
  cancelRegion();
  cancelKeyboardArea();
  cancelStrike();
  resetCorner();
  tool = 'pen';
  const pivot = keyboard
    ? [Math.max(45, Math.min(165, (pos % COLS + 1) * 5)), Math.max(165, (Math.floor(pos / COLS) + 1) * 5)]
    : [105, 195];
  functionTemplate = { page, document: doc, pivot, angle: 0, snap: true, guide: 0, cursor: 220,
    phase: keyboard ? 'move' : 'mouse', gesture: null, start: null };
  $('functionTemplateToggle').setAttribute('aria-pressed', 'true');
  select(pos);
  renderFunctionTemplate();
  templateStatus();
}

function renderFunctionTemplate() {
  $('functionTemplateOverlay')?.remove();
  const state = functionTemplate;
  if (!state) return;
  if (state.page !== page || state.document !== doc || tutorial) { stopFunctionTemplate(); return; }
  const root = geoSvg('svg', { id: 'functionTemplateOverlay', class: 'function-template-overlay',
    viewBox: '0 0 210 297', 'aria-hidden': 'true' }, $('paper'));
  const [x, y] = state.pivot;
  const [ox, oy] = templateGuides[state.guide].origin;
  const body = geoSvg('g', { transform: `translate(${x} ${y}) rotate(${state.angle}) translate(${-ox} ${-oy})` }, root);
  geoSvg('path', { d: templatePath(templateGuides[0].points) + ' Z', class: 'function-template-body' }, body);
  for (const [index, guide] of templateGuides.entries()) {
    const [gx, gy] = guide.origin;
    if (index) {
      const first = guide.points[0][0], last = guide.points.at(-1)[0];
      geoSvg('path', { d: `M${first} ${gy}H${last}`, class: 'function-template-axis' }, body);
      const ticks = index === 3 ? [-Math.PI / 4, 0, Math.PI / 4] : [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2, 2 * Math.PI];
      const labels = index === 3 ? ['−π/4', '0', 'π/4'] : ['0', 'π/2', 'π', '3π/2', '2π'];
      ticks.forEach((value, i) => {
        const tx = gx + value * 10;
        geoSvg('path', { d: `M${tx} ${gy - 1}v2`, class: 'function-template-axis' }, body);
        geoSvg('text', { x: tx, y: gy + 4.8, 'text-anchor': 'middle' }, body).textContent = labels[i];
      });
    }
    geoSvg('path', { d: templatePath(guide.points), class: 'function-template-guide',
      'data-guide': index }, body);
    geoSvg('text', { x: gx + (index ? 5 : -5), y: gy - (index ? 5 : 8) }, body).textContent = guide.label;
    geoSvg('circle', { cx: gx, cy: gy, r: 2.2, 'data-pivot': index,
      class: 'function-template-pivot' + (state.guide === index ? ' active' : '') }, body);
  }
  geoSvg('text', { x: 0, y: -16, 'text-anchor': 'middle' }, body).textContent = '1 = 10 mm';
  geoSvg('path', { d: 'M0 -160v-5', class: 'function-template-axis' }, body);
  geoSvg('circle', { cx: 0, cy: -166, r: 3, class: 'function-template-rotate' }, body);
  const pending = state.gesture?.kind === 'draw' ? state.gesture : state.phase === 'end'
    ? { guide: state.guide, start: state.start, end: state.cursor } : null;
  if (pending) geoSvg('path', { d: templatePath(templateRange(pending.guide, pending.start, pending.end)),
    class: 'function-template-preview' }, body);
  if (state.phase === 'start' || state.phase === 'end') {
    const [cx, cy] = templateGuides[state.guide].points[state.cursor];
    geoSvg('circle', { cx, cy, r: 1.65, class: 'function-template-pencil' }, body);
  }
}

function templateChoosePivot(guide) {
  const state = functionTemplate;
  state.pivot = templatePoint(templateGuides[guide].origin);
  state.guide = guide;
  state.cursor = Math.floor(templateGuides[guide].points.length / 2);
}

function nearestTemplateSample(point, guide) {
  const [x, y] = templatePoint(point, true);
  let nearest = 0, best = Infinity;
  templateGuides[guide].points.forEach(([px, py], index) => {
    const distance = (x - px) ** 2 + (y - py) ** 2;
    if (distance < best) { best = distance; nearest = index; }
  });
  return { index: nearest, distance: best };
}

function drawTemplateRange(guide, start, end) {
  const points = templateRange(guide, start, end).map(point => templatePoint(point));
  addGroupedPencilStroke({ points, page, id: newPencilStrokeId(), dashed: dashedLines() });
}

function templatePaperPoint(event) {
  const r = $('paper').getBoundingClientRect();
  return [(event.clientX - r.left) * 210 / r.width, (event.clientY - r.top) * 297 / r.height];
}

function templateSnappedPoint([x, y]) {
  const step = paperTypeAt() === 'millimeter' ? 1 : 5;
  return [Math.max(0, Math.min(210, Math.round(x / step) * step)),
    Math.max(0, Math.min(297, Math.round(y / step) * step))];
}

function templatePointer(event, penTrace = false) {
  const state = functionTemplate;
  if (!state || state.page !== page || tutorial) return;
  const point = event.type === 'pointercancel' ? null : templatePaperPoint(event);
  const target = event.target;
  const onBody = target.closest?.('#functionTemplateOverlay');
  if (event.type === 'pointerdown') {
    if ((!onBody && !penTrace) || state.gesture || ![0, 2].includes(event.button)) return;
    if (event.button === 2 || penTrace) {
      const samples = templateGuides.map((_, guide) => ({ guide, ...nearestTemplateSample(point, guide) }));
      const { guide, index, distance } = samples.reduce((best, sample) => sample.distance < best.distance ? sample : best);
      if (distance > 16) return;
      state.gesture = { kind: 'draw', guide, start: index, end: index, id: event.pointerId };
    } else if (target.hasAttribute('data-pivot')) {
      templateChoosePivot(Number(target.dataset.pivot));
      state.gesture = { kind: 'move', offset: [state.pivot[0] - point[0], state.pivot[1] - point[1]], id: event.pointerId };
    } else if (target.classList.contains('function-template-rotate')) {
      state.gesture = { kind: 'rotate', angle: state.angle - templatePointerAngle(point), id: event.pointerId };
    }
    if (state.gesture) {
      state.phase = 'mouse';
      $('paper').setPointerCapture(event.pointerId);
    }
  } else {
    const gesture = state.gesture;
    if (!gesture || gesture.id !== event.pointerId) return;
    if (event.type !== 'pointercancel') {
      if (gesture.kind === 'move') state.pivot = templateSnappedPoint(point.map((value, i) => value + gesture.offset[i]));
      if (gesture.kind === 'rotate') {
        const angle = gesture.angle + templatePointerAngle(point);
        const snapped = Math.round(angle / 45) * 45;
        state.angle = !event.shiftKey && Math.abs(angle - snapped) <= 6 ? snapped : angle;
      }
      if (gesture.kind === 'draw') gesture.end = nearestTemplateSample(point, gesture.guide).index;
    }
    if (event.type !== 'pointermove') {
      state.gesture = null;
      if (gesture.kind === 'draw' && event.type === 'pointerup') drawTemplateRange(gesture.guide, gesture.start, gesture.end);
    }
  }
  event.preventDefault();
  event.stopImmediatePropagation();
  renderFunctionTemplate();
}

function templatePointerAngle([x, y]) {
  const [px, py] = functionTemplate.pivot;
  return Math.atan2(y - py, x - px) * 180 / Math.PI;
}

document.addEventListener('DOMContentLoaded', () => {
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
    $('paper').addEventListener(type, templatePointer, true);
  }
  $('paper').addEventListener('click', event => {
    if (!event.target.closest?.('#functionTemplateOverlay')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  $('functionTemplateToggle').onclick = () => toggleFunctionTemplate();
  $('toolbar').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (functionTemplate && button && !['functionTemplateToggle', 'lineStyleToggle',
      'zoomIn', 'zoomOut', 'undo', 'redo'].includes(button.id)) stopFunctionTemplate();
  }, true);
});

function confirmFunctionTemplate() {
  const state = functionTemplate;
  if (!state || state.gesture) return;
  if (state.phase === 'mouse') state.phase = 'move';
  else if (state.phase === 'move') state.phase = 'rotate';
  else if (state.phase === 'rotate') state.phase = 'start';
  else if (state.phase === 'start') { state.start = state.cursor; state.phase = 'end'; }
  else {
    drawTemplateRange(state.guide, state.start, state.cursor);
    state.start = null;
    state.phase = 'start';
  }
  renderFunctionTemplate();
  templateStatus();
}

function handleFunctionTemplateKey(event) {
  const state = functionTemplate;
  if (!state || state.gesture || event.target !== $('editor') || event.ctrlKey || event.altKey || event.metaKey) return;
  const { key } = event;
  const confirm = key === 'Enter';
  const arrow = key.startsWith('Arrow');
  if (!confirm && !arrow && !['Escape', 'Tab', ' '].includes(key)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (key === 'Escape') {
    if (state.phase === 'end') { state.phase = 'start'; state.start = null; }
    else { stopFunctionTemplate(); return; }
  } else if (key === 'Tab' && state.phase !== 'end' && !event.repeat) {
    templateChoosePivot((state.guide + (event.shiftKey ? 3 : 1)) % templateGuides.length);
  } else if (confirm && !event.repeat) {
    confirmFunctionTemplate();
    return;
  } else if (state.phase === 'rotate') {
    if (key === ' ' && !event.repeat) state.snap = !state.snap;
    if (arrow) {
      const step = state.snap && !event.shiftKey ? 45 : 1;
      const direction = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
      state.angle = (Math.round(state.angle / step) + direction) * step % 360;
    }
  } else if (arrow && (state.phase === 'move' || state.phase === 'mouse')) {
    state.phase = 'move';
    const step = paperTypeAt() === 'millimeter' ? 1 : 5;
    const offsets = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    state.pivot = templateSnappedPoint(state.pivot.map((value, i) => value + offsets[key][i]));
  } else if (arrow) {
    const direction = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
    const points = templateGuides[state.guide].points;
    state.cursor = Math.max(0, Math.min(points.length - 1, state.cursor + direction * (event.shiftKey ? 16 : 4)));
  }
  renderFunctionTemplate();
  templateStatus();
}
window.addEventListener('keydown', handleFunctionTemplateKey, true);
