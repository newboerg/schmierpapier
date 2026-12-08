// @part part-01
// A writing cell is 5 mm. The trigonometric scales advance by π/4 every 10 mm.
const templateRadianScale = 40 / Math.PI;
const templateGuides = [
  { label: 'y = x²', origin: [0, 0], from: -4, to: 4, fn: x => x * x },
  ...[[.5, -23, '½'], [1, -9, '1'], [2, 7, '2']].map(([amplitude, x, label]) => ({
    label: 'A = ' + label, origin: [x, -150], from: 0, to: 2 * Math.PI,
    fn: angle => amplitude * Math.sin(angle), longitudinal: true, argumentScale: templateRadianScale
  })),
  { label: 'y = tan x', origin: [3.5, -58], from: -5 * Math.PI / 12, to: 5 * Math.PI / 12,
    fn: Math.tan, argumentScale: templateRadianScale }
].map(guide => {
  const count = 8 * Math.ceil((guide.to - guide.from) * 55 / 8);
  const points = Array.from({ length: count + 1 }, (_, index) => {
    const argument = guide.from + index / count * (guide.to - guide.from);
    return templateGuidePoint(guide, argument, guide.fn(argument) * 10);
  });
  return { ...guide, points };
});
const templatePivotAngles = templateGuides.map(guide => guide.longitudinal ? -90 : 0);
const templateAngleLabels = ['0', 'π/4', 'π/2', '3π/4', 'π', '5π/4', '3π/2', '7π/4', '2π'];

function templateGuidePoint(guide, argument, amplitude = 0) {
  const [x, y] = guide.origin;
  const offset = argument * (guide.argumentScale ?? 10);
  return guide.longitudinal ? [x + amplitude, y + offset] : [x + offset, y - amplitude];
}

function templateScaleLabel(layer, label, x, y, angle = 0) {
  const [numerator, denominator] = label.split('/');
  const attrs = { x, 'text-anchor': 'middle', 'dominant-baseline': 'central' };
  const group = geoSvg('g', { class: 'function-template-scale-label', 'aria-label': label,
    transform: `rotate(${angle} ${x} ${y})` }, layer);
  if (!denominator) {
    geoSvg('text', { ...attrs, y }, group).textContent = numerator;
    return;
  }
  geoSvg('text', { ...attrs, y: y - 1.4 }, group).textContent = numerator;
  const width = numerator.length === 1 ? 2.8 : 4;
  geoSvg('path', { d: `M${x - width / 2} ${y}h${width}`, class: 'function-template-axis' }, group);
  geoSvg('text', { ...attrs, y: y + 1.4 }, group).textContent = denominator;
}

function drawTemplateScale(layer, guide) {
  const points = [guide.from, guide.to].map(value => templateGuidePoint(guide, value));
  geoSvg('path', { d: templatePath(points), class: 'function-template-axis' }, layer);
  const ticks = guide.longitudinal
    ? templateAngleLabels.map((_, i) => i * Math.PI / 4)
    : [-Math.PI / 4, 0, Math.PI / 4];
  for (const [i, angle] of ticks.entries()) {
    const [x, y] = templateGuidePoint(guide, angle);
    const tick = guide.longitudinal ? `M${x - 1} ${y}h2` : `M${x} ${y - 1}v2`;
    geoSvg('path', { d: tick, class: 'function-template-axis' }, layer);
    if (!guide.longitudinal) templateScaleLabel(layer, ['−π/4', '0', 'π/4'][i], x, y + 6);
  }
}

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
  if (functionTemplate) {
    templatePivotAngles[functionTemplate.guide] = functionTemplate.angle;
    if (functionTemplate.frame) cancelAnimationFrame(functionTemplate.frame);
    functionTemplate.overlay?.root.remove();
  }
  functionTemplate = null;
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
  functionTemplate = { page, document: doc, pivot, angle: templatePivotAngles[0], snap: true, guide: 0, cursor: 220,
    phase: keyboard ? 'move' : 'mouse', gesture: null, start: null };
  $('functionTemplateToggle').setAttribute('aria-pressed', 'true');
  select(pos);
  renderLines();
  renderFunctionTemplate();
  templateStatus();
}

function drawTemplateHandle(layer, x, y, pivot) {
  const rotationHandle = pivot === undefined;
  const radius = rotationHandle ? 2.45 : 1.2;
  const attrs = {
    transform: `translate(${x} ${y})`,
    class: rotationHandle ? 'function-template-rotate' : 'function-template-pivot'
  };
  if (!rotationHandle) attrs['data-pivot'] = pivot;
  const handle = geoSvg('g', attrs, layer);
  geoSvg('circle', { r: 3.2, class: 'function-template-handle-hit' }, handle);
  geoSvg('circle', { r: radius, class: 'function-template-handle-face' }, handle);
  geoSvg('path', { d: 'M 2.5 -4.5 A 5 5 0 1 0 5 0 M 2.5 -7 V -4.5 H 0',
    transform: `scale(${(rotationHandle ? radius : 1.8) / 7})`, class: 'function-template-rotate-icon' }, handle);
  return handle;
}

function buildFunctionTemplateOverlay() {
  const root = geoSvg('svg', { id: 'functionTemplateOverlay', class: 'function-template-overlay',
    viewBox: '0 0 210 297', 'aria-hidden': 'true' });
  const body = geoSvg('g', {}, root);
  const pivots = [];
  const outline = templatePath(templateGuides[0].points) + ' Z';
  geoSvg('path', { d: outline, class: 'function-template-reflection' }, body);
  geoSvg('path', { d: outline, class: 'function-template-body' }, body);
  const sineScale = templateAngleLabels.map((_, index) => {
    const [, y] = templateGuidePoint(templateGuides[1], index * Math.PI / 4);
    return [Math.sqrt(-y * 10) - 4.1, y];
  });
  geoSvg('path', { d: templatePath(sineScale), class: 'function-template-scale-band' }, body);
  for (const [index, guide] of templateGuides.entries()) {
    const [gx, gy] = guide.origin;
    if (index) drawTemplateScale(body, guide);
    geoSvg('path', { d: templatePath(guide.points), class: 'function-template-guide',
      'data-guide': index }, body);
    const tangent = index && !guide.longitudinal;
    const labelX = gx;
    const labelY = gy + (tangent ? 13 : index ? -5 : -8);
    const labelAttrs = { x: labelX, y: labelY, 'text-anchor': 'middle' };
    if (guide.longitudinal) {
      labelAttrs.transform = `rotate(90 ${labelX} ${labelY})`;
      labelAttrs['dominant-baseline'] = 'central';
    }
    geoSvg('text', labelAttrs, body).textContent = guide.label;
    pivots.push(drawTemplateHandle(body, gx, gy, index));
  }
  sineScale.forEach(([x, y], index) => templateScaleLabel(body, templateAngleLabels[index], x, y, 90));
  geoSvg('text', { x: 26, y: -151, 'text-anchor': 'middle', 'dominant-baseline': 'central',
    transform: 'rotate(90 26 -151)' }, body).textContent = 'y = A sin x';
  geoSvg('text', { x: 0, y: -16, 'text-anchor': 'middle' }, body).textContent = '1 = 10 mm';
  geoSvg('path', { d: 'M0 -160v-5', class: 'function-template-axis' }, body);
  drawTemplateHandle(body, 0, -166);
  const preview = geoSvg('path', { class: 'function-template-preview', display: 'none' }, body);
  const pencil = geoSvg('circle', { r: 1.65, class: 'function-template-pencil', display: 'none' }, body);
  $('paper').append(root);
  return { root, body, pivots, preview, pencil };
}

function renderFunctionTemplate() {
  const state = functionTemplate;
  if (!state) return;
  if (state.page !== page || state.document !== doc || tutorial) { stopFunctionTemplate(); return; }
  const overlay = state.overlay ??= buildFunctionTemplateOverlay();
  const [x, y] = state.pivot;
  const [ox, oy] = templateGuides[state.guide].origin;
  const transform = `translate(${x} ${y}) rotate(${state.angle}) translate(${-ox} ${-oy})`;
  if (transform !== overlay.transform) {
    overlay.body.setAttribute('transform', transform);
    overlay.transform = transform;
  }
  if (overlay.activePivot !== state.guide) {
    for (const [index, handle] of overlay.pivots.entries()) {
      const active = index === state.guide;
      handle.classList.toggle('active', active);
      handle.querySelector('.function-template-handle-face').setAttribute('r', active ? 1.8 : 1.2);
    }
    overlay.activePivot = state.guide;
  }
  const pending = state.gesture?.kind === 'draw' ? state.gesture : state.phase === 'end'
    ? { guide: state.guide, start: state.start, end: state.cursor } : null;
  const previewKey = pending ? `${pending.guide}/${pending.start}/${pending.end}` : '';
  if (previewKey !== overlay.previewKey) {
    overlay.preview.setAttribute('display', pending ? 'inline' : 'none');
    if (pending) overlay.preview.setAttribute('d', templatePath(templateRange(pending.guide, pending.start, pending.end)));
    overlay.previewKey = previewKey;
  }
  const showPencil = state.phase === 'start' || state.phase === 'end';
  const pencilKey = showPencil ? `${state.guide}/${state.cursor}` : '';
  if (pencilKey !== overlay.pencilKey) {
    overlay.pencil.setAttribute('display', showPencil ? 'inline' : 'none');
    if (showPencil) {
      const [cx, cy] = templateGuides[state.guide].points[state.cursor];
      overlay.pencil.setAttribute('cx', cx);
      overlay.pencil.setAttribute('cy', cy);
    }
    overlay.pencilKey = pencilKey;
  }
}

function scheduleFunctionTemplateRender(state) {
  if (state.frame) return;
  state.frame = requestAnimationFrame(() => {
    state.frame = null;
    renderFunctionTemplate();
  });
}

function templateChoosePivot(guide) {
  const state = functionTemplate;
  templatePivotAngles[state.guide] = state.angle;
  state.pivot = templatePoint(templateGuides[guide].origin);
  state.guide = guide;
  state.angle = templatePivotAngles[guide];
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
  if (event.type !== 'pointerdown' && state.gesture?.id !== event.pointerId) return;
  const point = event.type === 'pointercancel' ? null : templatePaperPoint(event);
  if (event.type === 'pointerdown') {
    const target = event.target;
    const onBody = target.closest?.('#functionTemplateOverlay');
    if ((!onBody && !penTrace) || state.gesture || ![0, 2].includes(event.button)) return;
    const pivotHandle = target.closest?.('[data-pivot]');
    if (event.button === 2 || penTrace) {
      const samples = templateGuides.map((_, guide) => ({ guide, ...nearestTemplateSample(point, guide) }));
      const { guide, index, distance } = samples.reduce((best, sample) => sample.distance < best.distance ? sample : best);
      if (distance > 16) return;
      state.gesture = { kind: 'draw', guide, start: index, end: index, id: event.pointerId };
    } else if (pivotHandle) {
      templateChoosePivot(Number(pivotHandle.dataset.pivot));
      state.gesture = { kind: 'move', offset: [state.pivot[0] - point[0], state.pivot[1] - point[1]], id: event.pointerId };
    } else if (target.closest?.('.function-template-rotate')) {
      state.gesture = { kind: 'rotate', angle: state.angle - templatePointerAngle(point), id: event.pointerId };
    }
    if (state.gesture) {
      state.phase = 'mouse';
      $('paper').setPointerCapture(event.pointerId);
    }
  } else {
    const gesture = state.gesture;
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
  if (event.type === 'pointermove') scheduleFunctionTemplateRender(state);
  else renderFunctionTemplate();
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
    templateChoosePivot((state.guide + (event.shiftKey ? templateGuides.length - 1 : 1)) % templateGuides.length);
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
