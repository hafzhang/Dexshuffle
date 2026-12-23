// Wheel 页：SVG 转盘、等分扇区、crypto 选格与指针旋转。

import {
  announce,
  buildPool,
  createResultCard,
  escapeHtml,
  formatNumber,
  getQuery,
  loadPokemon,
  parseGenParam,
  parseLegendaryParam,
  parseTypeParam,
  randomInt,
  renderEmpty,
  renderError,
  sampleUnique,
  shuffleInPlace,
  updateUrl,
  TYPE_META,
} from './shared.js';

const PATH = '/pokemon-wheel-spinner/';
const SVG_NS = 'http://www.w3.org/2000/svg';

const els = {
  controls: document.querySelector('.wheel-controls'),
  segmentsRadios: [...document.querySelectorAll('input[name="wheel-segments"]')],
  gen: document.getElementById('wheel-gen'),
  typePicker: document.getElementById('wheel-type-picker'),
  matchField: document.getElementById('wheel-match-field'),
  matchRadios: [...document.querySelectorAll('input[name="wheel-typemode"]')],
  legendary: document.getElementById('wheel-legendary'),
  poolNote: document.getElementById('wheel-pool-note'),
  spin: document.getElementById('wheel-spin'),
  reset: document.getElementById('wheel-reset'),
  svg: document.getElementById('wheel-svg'),
  rotor: document.getElementById('wheel-rotor'),
  status: document.getElementById('wheel-status'),
  legend: document.getElementById('wheel-legend'),
  result: document.getElementById('wheel-result'),
};

const state = {
  allPokemon: null,
  pool: [],
  filters: { gen: 'all', types: [], typemode: 'any', legendary: 'any' },
  segments: 12,
  shiny: false,
  segPokemon: [],
  current: null,
  pendingResultId: null,
  rotation: 0,
  spinning: false,
  loading: true,
  highlightedIndex: -1,
};

function parseUrl() {
  const query = getQuery();
  state.filters.gen = parseGenParam(query.get('gen'), { allowMultiple: false });
  state.filters.types = parseTypeParam(query.get('type'));
  state.filters.typemode = query.get('typemode') === 'all' ? 'all' : 'any';
  state.filters.legendary = parseLegendaryParam(query.get('legendary'));
  const segments = Number(query.get('segments'));
  state.segments = [8, 12, 16, 24].includes(segments) ? segments : 12;
  state.shiny = query.get('shiny') === '1';
  const rawResult = Number(query.get('r'));
  state.pendingResultId =
    Number.isInteger(rawResult) && rawResult >= 1 && rawResult <= 1025 ? rawResult : null;
}

function poolFilters() {
  return {
    gens: state.filters.gen === 'all' ? [] : [state.filters.gen],
    types: state.filters.types,
    typemode: state.filters.typemode,
    legendary: state.filters.legendary,
  };
}

function syncControls() {
  for (const radio of els.segmentsRadios) radio.checked = Number(radio.value) === state.segments;
  els.gen.value = String(state.filters.gen);
  for (const box of els.typePicker.querySelectorAll('input[type="checkbox"]')) {
    box.checked = state.filters.types.includes(box.value);
  }
  els.matchField.hidden = state.filters.types.length !== 2;
  for (const radio of els.matchRadios) radio.checked = radio.value === state.filters.typemode;
  els.legendary.value = state.filters.legendary;
}

function isLightColor(hex) {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.68;
}

function shadeColor(hex, amount) {
  const value = hex.replace('#', '');
  let r = parseInt(value.slice(0, 2), 16);
  let g = parseInt(value.slice(2, 4), 16);
  let b = parseInt(value.slice(4, 6), 16);
  const target = amount < 0 ? 0 : 255;
  const ratio = Math.abs(amount) / 100;
  r = Math.round(r + (target - r) * ratio);
  g = Math.round(g + (target - g) * ratio);
  b = Math.round(b + (target - b) * ratio);
  return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

function truncate(text, maxLength) {
  return text.length > maxLength ? `${text.slice(0, Math.max(1, maxLength - 1))}…` : text;
}

function svgElement(tag, attributes = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attributes)) {
    node.setAttribute(key, String(value));
  }
  return node;
}

function updateLegend() {
  if (!state.segPokemon.length) {
    els.legend.innerHTML = '';
    return;
  }
  els.legend.innerHTML = `<ol>${state.segPokemon
    .map((pokemon) => `<li>${escapeHtml(pokemon.name)}</li>`)
    .join('')}</ol>`;
}

function highlightWinner(index) {
  els.rotor.querySelectorAll('.wheel-segment').forEach((path, pathIndex) => {
    path.classList.toggle('is-winner', pathIndex === index);
  });
  state.highlightedIndex = index;
}

function updateWheelUi() {
  if (state.loading) {
    els.poolNote.textContent = 'Loading Pokémon data…';
    els.status.textContent = 'Loading Pokémon data…';
    els.spin.disabled = true;
    return;
  }
  if (!state.allPokemon) {
    els.poolNote.textContent = 'Pokémon data unavailable.';
    els.poolNote.classList.add('is-empty');
    els.status.textContent = 'Pokémon data unavailable.';
    els.spin.disabled = true;
    return;
  }
  if (state.pool.length < state.segments) {
    const message = `Only ${formatNumber(state.pool.length)} Pokémon match. Lower the segment count or relax filters.`;
    els.poolNote.textContent = message;
    els.poolNote.classList.add('is-empty');
    els.status.textContent = message;
    els.spin.disabled = true;
    return;
  }
  els.poolNote.classList.remove('is-empty');
  els.poolNote.textContent = `${formatNumber(state.pool.length)} Pokémon match`;
  els.status.textContent = `${formatNumber(state.pool.length)} Pokémon match — wheel uses ${state.segments} unique entries.`;
  els.spin.disabled = state.spinning;
}

function drawWheel() {
  els.rotor.innerHTML = '';
  const segments = state.segments;
  const segAngle = 360 / segments;
  const cx = 200;
  const cy = 200;
  const radius = 178;
  const startOffset = -90;
  let previousFill = null;

  state.segPokemon.forEach((pokemon, index) => {
    const start = startOffset + index * segAngle;
    const end = start + segAngle;
    const startRad = (start * Math.PI) / 180;
    const endRad = (end * Math.PI) / 180;
    const x1 = cx + radius * Math.cos(startRad);
    const y1 = cy + radius * Math.sin(startRad);
    const x2 = cx + radius * Math.cos(endRad);
    const y2 = cy + radius * Math.sin(endRad);
    const largeArc = segAngle > 180 ? 1 : 0;
    const baseColor = TYPE_META[pokemon.types[0]]?.color || '#4f46e5';
    let fill = baseColor;
    if (previousFill === fill) {
      fill = shadeColor(baseColor, isLightColor(baseColor) ? -12 : 16);
    }
    previousFill = fill;

    const path = svgElement('path', {
      d: `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`,
      fill,
      stroke: '#ffffff',
      'stroke-width': '1.5',
      class: 'wheel-segment',
      'data-index': index,
    });
    els.rotor.appendChild(path);

    const mid = start + segAngle / 2;
    const midRad = (mid * Math.PI) / 180;
    const labelRadius = radius * 0.64;
    const lx = cx + labelRadius * Math.cos(midRad);
    const ly = cy + labelRadius * Math.sin(midRad);
    const maxChars = segments === 8 || segments === 12 ? 12 : segments === 16 ? 10 : 9;
    const fontSize = segments === 24 ? 9 : segments === 16 ? 10 : 11;
    let rotation = mid;
    if (mid > 90 || mid < -90) rotation += 180;
    const text = svgElement('text', {
      x: lx.toFixed(2),
      y: ly.toFixed(2),
      'text-anchor': 'middle',
      'dominant-baseline': 'middle',
      'font-size': fontSize,
      transform: `rotate(${rotation.toFixed(2)} ${lx.toFixed(2)} ${ly.toFixed(2)})`,
      class: `wheel-label${isLightColor(baseColor) ? ' is-light' : ''}`,
    });
    text.textContent = truncate(pokemon.name, maxChars);
    els.rotor.appendChild(text);
  });

  els.svg.setAttribute('aria-label', `Pokémon wheel with ${segments} segments`);
  updateLegend();
}

function rebuildWheel({ includeResult = null } = {}) {
  state.segPokemon = [];
  state.highlightedIndex = -1;
  state.rotation = 0;
  els.rotor.style.transition = 'none';
  els.rotor.style.transform = 'rotate(0deg)';

  if (!state.allPokemon || state.pool.length < state.segments) {
    els.rotor.innerHTML = '';
    updateLegend();
    updateWheelUi();
    return;
  }

  let picks;
  if (includeResult && state.pool.some((pokemon) => pokemon.id === includeResult.id)) {
    const restPool = state.pool.filter((pokemon) => pokemon.id !== includeResult.id);
    const rest = sampleUnique(restPool, state.segments - 1) || [];
    picks = [includeResult, ...rest];
    shuffleInPlace(picks);
  } else {
    picks = sampleUnique(state.pool, state.segments);
  }
  if (!picks) {
    updateWheelUi();
    return;
  }
  state.segPokemon = picks;
  drawWheel();

  if (state.current) {
    const index = state.segPokemon.findIndex((pokemon) => pokemon.id === state.current.id);
    if (index >= 0) highlightWinner(index);
  }
  updateWheelUi();
}

function renderResult() {
  if (!state.current) {
    renderEmpty(
      els.result,
      'Ready to spin',
      'Press “Spin the wheel” to see where the pointer lands.',
    );
    return;
  }
  const card = createResultCard(state.current, {
    headingLevel: 'h3',
    shiny: state.shiny,
    onPickAgain: spin,
    pickAgainLabel: 'Spin again',
    onShinyChange: (shiny) => {
      state.shiny = shiny;
      writeUrl();
    },
  });
  els.result.replaceChildren(card);
}

function writeUrl() {
  const entries = [];
  if (state.filters.gen !== 'all') entries.push(['gen', state.filters.gen]);
  if (state.filters.types.length) entries.push(['type', state.filters.types.join(',')]);
  if (state.filters.types.length === 2 && state.filters.typemode === 'all') {
    entries.push(['typemode', 'all']);
  }
  if (state.filters.legendary !== 'any') entries.push(['legendary', state.filters.legendary]);
  if (state.shiny) entries.push(['shiny', '1']);
  if (state.segments !== 12) entries.push(['segments', state.segments]);
  if (state.current) entries.push(['r', state.current.id]);
  updateUrl(PATH, entries);
}

function setControlsDisabled(disabled) {
  if (!els.controls) return;
  for (const control of els.controls.querySelectorAll('input, select, button')) {
    control.disabled = disabled;
  }
  if (!disabled) updateWheelUi();
}

function spin() {
  if (state.spinning || state.loading || state.pool.length < state.segments || !state.segPokemon.length) {
    return;
  }
  state.spinning = true;
  setControlsDisabled(true);
  els.spin.setAttribute('aria-busy', 'true');
  els.status.textContent = 'Spinning…';

  const winnerIndex = randomInt(state.segments);
  const winner = state.segPokemon[winnerIndex];
  const segAngle = 360 / state.segments;
  const base = (360 - (((winnerIndex + 0.5) * segAngle) % 360)) % 360;
  const jitter = ((randomInt(1_000_000) / 1_000_000) * 2 - 1) * 0.3 * segAngle;
  const current = state.rotation;
  const delta = (((base + jitter - current) % 360) + 360) % 360;
  const target = current + 360 * 5 + delta;
  state.rotation = target;

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    state.spinning = false;
    state.current = winner;
    highlightWinner(winnerIndex);
    els.rotor.style.transition = '';
    els.spin.removeAttribute('aria-busy');
    setControlsDisabled(false);
    renderResult();
    writeUrl();
    announce(`Wheel result: ${winner.name}.`);
  };

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) {
    els.rotor.style.transition = 'none';
    els.rotor.style.transform = `rotate(${target}deg)`;
    window.requestAnimationFrame(finish);
    return;
  }

  els.rotor.style.transition = 'transform 4.2s cubic-bezier(0.12, 0.72, 0.16, 1)';
  els.rotor.style.transform = `rotate(${target}deg)`;
  let timer = null;
  const onEnd = (event) => {
    if (event.target !== els.rotor || event.propertyName !== 'transform') return;
    els.rotor.removeEventListener('transitionend', onEnd);
    window.clearTimeout(timer);
    finish();
  };
  els.rotor.addEventListener('transitionend', onEnd);
  timer = window.setTimeout(() => {
    els.rotor.removeEventListener('transitionend', onEnd);
    finish();
  }, 4500);
}

function handleFilterChange() {
  if (state.spinning) return;
  state.current = null;
  state.pendingResultId = null;
  els.matchField.hidden = state.filters.types.length !== 2;
  state.pool = state.allPokemon ? buildPool(state.allPokemon, poolFilters()) : [];
  rebuildWheel();
  renderResult();
  writeUrl();
}

function resetFilters() {
  if (state.spinning) return;
  state.filters = { gen: 'all', types: [], typemode: 'any', legendary: 'any' };
  state.segments = 12;
  state.shiny = false;
  state.current = null;
  state.pendingResultId = null;
  syncControls();
  state.pool = state.allPokemon ? buildPool(state.allPokemon, poolFilters()) : [];
  rebuildWheel();
  renderResult();
  writeUrl();
}

function initEvents() {
  for (const radio of els.segmentsRadios) {
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      state.segments = Number(radio.value);
      handleFilterChange();
    });
  }
  els.gen.addEventListener('change', () => {
    state.filters.gen = els.gen.value === 'all' ? 'all' : Number(els.gen.value);
    handleFilterChange();
  });
  els.typePicker.addEventListener('change', (event) => {
    const box = event.target;
    if (!(box instanceof HTMLInputElement)) return;
    const type = box.value;
    if (box.checked) {
      if (!state.filters.types.includes(type)) state.filters.types.push(type);
      if (state.filters.types.length > 2) {
        const removed = state.filters.types.shift();
        const oldBox = els.typePicker.querySelector(`input[value="${removed}"]`);
        if (oldBox) oldBox.checked = false;
      }
    } else {
      state.filters.types = state.filters.types.filter((item) => item !== type);
    }
    handleFilterChange();
  });
  for (const radio of els.matchRadios) {
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      state.filters.typemode = radio.value === 'all' ? 'all' : 'any';
      handleFilterChange();
    });
  }
  els.legendary.addEventListener('change', () => {
    state.filters.legendary = parseLegendaryParam(els.legendary.value);
    handleFilterChange();
  });
  els.spin.addEventListener('click', spin);
  els.reset.addEventListener('click', resetFilters);
}

async function init() {
  parseUrl();
  syncControls();
  initEvents();
  updateWheelUi();
  try {
    const data = await loadPokemon({ gen: 'all' });
    state.allPokemon = data;
    state.loading = false;
    state.pool = buildPool(data, poolFilters());

    if (state.pendingResultId) {
      const shared = state.pool.find((pokemon) => pokemon.id === state.pendingResultId);
      state.pendingResultId = null;
      if (shared) {
        state.current = shared;
        rebuildWheel({ includeResult: shared });
        renderResult();
        writeUrl();
        announce(`Loaded shared result: ${shared.name}.`);
        return;
      }
      state.current = null;
    }
    rebuildWheel();
    renderResult();
    if (state.pendingResultId === null) writeUrl();
  } catch {
    state.loading = false;
    state.allPokemon = null;
    updateWheelUi();
    renderError(els.result, 'Check your connection and reload the page.');
  }
}

init();
