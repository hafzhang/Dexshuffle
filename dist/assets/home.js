// 首页：单只随机抽取、筛选、URL 还原与全名单搜索。

import {
  announce,
  buildPool,
  createResultCard,
  formatNumber,
  getQuery,
  loadPokemon,
  parseGenParam,
  parseLegendaryParam,
  parseTypeParam,
  randomInt,
  renderEmpty,
  renderError,
  typeName,
  updateUrl,
} from './shared.js';

const PATH = '/';
const els = {
  gen: document.getElementById('home-gen'),
  typePicker: document.getElementById('home-type-picker'),
  matchField: document.getElementById('home-match-field'),
  matchRadios: [...document.querySelectorAll('input[name="home-typemode"]')],
  legendary: document.getElementById('home-legendary'),
  poolNote: document.getElementById('home-pool-note'),
  generate: document.getElementById('home-generate'),
  reset: document.getElementById('home-reset'),
  result: document.getElementById('home-result'),
};

const state = {
  gen: 'all',
  types: [],
  typemode: 'any',
  legendary: 'any',
  shiny: false,
  pokemon: null,
  loadedGen: null,
  pool: [],
  current: null,
  loading: false,
  loadToken: 0,
};

function filters() {
  return {
    gens: state.gen === 'all' ? [] : [state.gen],
    types: state.types,
    typemode: state.typemode,
    legendary: state.legendary,
  };
}

function parseUrl() {
  const query = getQuery();
  state.gen = parseGenParam(query.get('gen'), { allowMultiple: false });
  state.types = parseTypeParam(query.get('type'));
  state.typemode = query.get('typemode') === 'all' ? 'all' : 'any';
  state.legendary = parseLegendaryParam(query.get('legendary'));
  state.shiny = query.get('shiny') === '1';
  const rawResult = Number(query.get('r'));
  state.pendingResultId = Number.isInteger(rawResult) && rawResult >= 1 && rawResult <= 1025 ? rawResult : null;
}

function syncControls() {
  els.gen.value = String(state.gen);
  const boxes = [...els.typePicker.querySelectorAll('input[type="checkbox"]')];
  for (const box of boxes) box.checked = state.types.includes(box.value);
  els.matchField.hidden = state.types.length !== 2;
  for (const radio of els.matchRadios) radio.checked = radio.value === state.typemode;
  els.legendary.value = state.legendary;
}

function updatePoolUi() {
  if (state.loading) {
    els.poolNote.textContent = 'Loading Pokémon data…';
    els.poolNote.classList.remove('is-empty');
    els.generate.disabled = true;
    return;
  }
  if (!state.pokemon) {
    els.poolNote.textContent = 'Pokémon data unavailable.';
    els.poolNote.classList.add('is-empty');
    els.generate.disabled = true;
    return;
  }
  if (!state.pool.length) {
    els.poolNote.textContent = 'No Pokémon match these filters. Try removing a type or choosing another generation.';
    els.poolNote.classList.add('is-empty');
    els.generate.disabled = true;
    return;
  }
  els.poolNote.innerHTML = `<strong>${formatNumber(state.pool.length)}</strong> Pokémon match`;
  els.poolNote.classList.remove('is-empty');
  els.generate.disabled = false;
}

function showEmpty() {
  renderEmpty(
    els.result,
    'Ready when you are',
    'Click “Generate Pokémon” to pick your first Pokémon from the current pool.',
  );
}

function writeUrl() {
  const entries = [];
  if (state.gen !== 'all') entries.push(['gen', state.gen]);
  if (state.types.length) entries.push(['type', state.types.join(',')]);
  if (state.types.length === 2 && state.typemode === 'all') entries.push(['typemode', 'all']);
  if (state.legendary !== 'any') entries.push(['legendary', state.legendary]);
  if (state.shiny) entries.push(['shiny', '1']);
  if (state.current) entries.push(['r', state.current.id]);
  updateUrl(PATH, entries);
}

function renderResult() {
  if (!state.current) return;
  const card = createResultCard(state.current, {
    headingLevel: 'h2',
    shiny: state.shiny,
    onPickAgain: generate,
    onShinyChange: (shiny) => {
      state.shiny = shiny;
      writeUrl();
    },
  });
  els.result.replaceChildren(card);
}

function generate() {
  if (state.loading || !state.pool.length) return;
  state.current = state.pool[randomInt(state.pool.length)];
  renderResult();
  writeUrl();
  announce(
    `Random result: ${state.current.name}, ${state.current.types.map(typeName).join(' and ')} type, number ${state.current.id}.`,
  );
}

async function loadCurrentData({ clearResult = true } = {}) {
  const token = ++state.loadToken;
  state.loading = true;
  state.pokemon = null;
  state.pool = [];
  if (clearResult) {
    state.current = null;
    showEmpty();
  }
  updatePoolUi();
  try {
    const data = await loadPokemon({ gen: state.gen });
    if (token !== state.loadToken) return false;
    state.pokemon = data;
    state.loadedGen = state.gen;
    state.loading = false;
    state.pool = buildPool(data, filters());
    updatePoolUi();
    return true;
  } catch {
    if (token !== state.loadToken) return false;
    state.loading = false;
    state.pokemon = null;
    state.pool = [];
    updatePoolUi();
    renderError(els.result, 'Check your connection and reload the page.');
    return false;
  }
}

function recomputePool() {
  if (!state.pokemon) return;
  state.pool = buildPool(state.pokemon, filters());
  updatePoolUi();
}

function handleFilterChange({ reloadData = false } = {}) {
  state.current = null;
  state.pendingResultId = null;
  els.matchField.hidden = state.types.length !== 2;
  if (reloadData) {
    loadCurrentData({ clearResult: true }).then(() => writeUrl());
  } else {
    recomputePool();
    showEmpty();
    writeUrl();
  }
}

function resetFilters() {
  state.gen = 'all';
  state.types = [];
  state.typemode = 'any';
  state.legendary = 'any';
  state.shiny = false;
  state.current = null;
  state.pendingResultId = null;
  syncControls();
  if (state.loadedGen === 'all' && state.pokemon) {
    recomputePool();
    showEmpty();
    writeUrl();
  } else {
    loadCurrentData({ clearResult: true }).then(() => writeUrl());
  }
}

function initTypePicker() {
  els.typePicker.addEventListener('change', (event) => {
    const box = event.target;
    if (!(box instanceof HTMLInputElement)) return;
    const type = box.value;
    if (box.checked) {
      if (!state.types.includes(type)) state.types.push(type);
      if (state.types.length > 2) {
        const removed = state.types.shift();
        const oldBox = els.typePicker.querySelector(`input[value="${removed}"]`);
        if (oldBox) oldBox.checked = false;
      }
    } else {
      state.types = state.types.filter((item) => item !== type);
    }
    handleFilterChange();
  });
}

function initRosterSearch() {
  const search = document.getElementById('roster-search');
  const count = document.getElementById('roster-count');
  if (!search || !count) return;
  const tbodies = [...document.querySelectorAll('.roster-table tbody[data-gen-body]')];
  const rows = [...document.querySelectorAll('.roster-table tbody tr[id^="pokemon-"]')];
  search.addEventListener('input', () => {
    const query = search.value.trim().toLowerCase();
    let visible = 0;
    for (const row of rows) {
      const haystack = row.textContent.toLowerCase();
      const match = !query || haystack.includes(query);
      row.hidden = !match;
      if (match) visible += 1;
    }
    for (const tbody of tbodies) {
      const anyVisible = [...tbody.querySelectorAll('tr[id^="pokemon-"]')].some((row) => !row.hidden);
      const marker = tbody.querySelector('.gen-row-marker');
      if (marker) marker.hidden = !anyVisible;
      tbody.hidden = !anyVisible;
    }
    count.textContent = `Showing ${formatNumber(visible)} of 1,025 Pokémon`;
  });
}

async function init() {
  parseUrl();
  syncControls();
  initTypePicker();
  initRosterSearch();

  els.gen.addEventListener('change', () => {
    state.gen = els.gen.value === 'all' ? 'all' : Number(els.gen.value);
    handleFilterChange({ reloadData: true });
  });
  for (const radio of els.matchRadios) {
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      state.typemode = radio.value === 'all' ? 'all' : 'any';
      handleFilterChange();
    });
  }
  els.legendary.addEventListener('change', () => {
    state.legendary = parseLegendaryParam(els.legendary.value);
    handleFilterChange();
  });
  els.generate.addEventListener('click', generate);
  els.reset.addEventListener('click', resetFilters);

  const ok = await loadCurrentData({ clearResult: true });
  if (!ok) return;

  if (state.pendingResultId) {
    const match = state.pool.find((entry) => entry.id === state.pendingResultId);
    state.pendingResultId = null;
    if (match) {
      state.current = match;
      renderResult();
      announce(`Loaded shared result: ${match.name}, number ${match.id}.`);
    } else {
      state.current = null;
      showEmpty();
      writeUrl();
    }
  }
}

init();
