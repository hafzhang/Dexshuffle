// Generator 页：多维筛选、1/6/12 只无重复抽取与单格重抽。

import {
  announce,
  buildPool,
  clampStatValue,
  copyLinkWithToast,
  createTeamCard,
  escapeHtml,
  formatNumber,
  getQuery,
  loadPokemon,
  parseGenParam,
  parseLegendaryParam,
  parseStatsParam,
  parseTypeParam,
  randomInt,
  renderEmpty,
  renderError,
  sampleUnique,
  serializeStatsParam,
  STAT_MAX,
  updateUrl,
} from './shared.js';

const PATH = '/pokemon-generator/';
const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

const els = {
  genPicker: document.getElementById('gen-picker'),
  genAll: document.getElementById('gen-all'),
  typePicker: document.getElementById('gen-type-picker'),
  matchField: document.getElementById('gen-match-field'),
  matchRadios: [...document.querySelectorAll('input[name="gen-typemode"]')],
  legendary: document.getElementById('gen-legendary'),
  sliders: [...document.querySelectorAll('input[type="range"][data-stat]')],
  ability: document.getElementById('gen-ability'),
  countRadios: [...document.querySelectorAll('input[name="gen-count"]')],
  poolNote: document.getElementById('gen-pool-note'),
  generate: document.getElementById('gen-generate'),
  reset: document.getElementById('gen-reset'),
  shiny: document.getElementById('gen-shiny'),
  copyLink: document.getElementById('gen-copy-link'),
  results: document.getElementById('gen-results'),
};

function defaultFilters() {
  return {
    gens: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    types: [],
    typemode: 'any',
    legendary: 'any',
    stats: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    ability: '',
  };
}

const state = {
  allPokemon: null,
  abilities: new Map(),
  filters: defaultFilters(),
  count: 6,
  shiny: false,
  results: [],
  pool: [],
  pendingResultIds: [],
  loading: true,
};

function parseUrl() {
  const query = getQuery();
  const gens = parseGenParam(query.get('gen'), { allowMultiple: true });
  state.filters = defaultFilters();
  if (gens) state.filters.gens = gens;
  state.filters.types = parseTypeParam(query.get('type'));
  state.filters.typemode = query.get('typemode') === 'all' ? 'all' : 'any';
  state.filters.legendary = parseLegendaryParam(query.get('legendary'));
  state.filters.stats = parseStatsParam(query.get('stats'));
  state.filters.ability = (query.get('ability') || '').trim().toLowerCase();
  const count = Number(query.get('count'));
  state.count = [1, 6, 12].includes(count) ? count : 6;
  state.shiny = query.get('shiny') === '1';
  const rawIds = (query.get('r') || '')
    .split(',')
    .map((part) => Number(part.trim()))
    .filter((id) => Number.isInteger(id) && id >= 1 && id <= 1025);
  state.pendingResultIds = [...new Set(rawIds)];
}

function poolFilters() {
  return {
    gens: state.filters.gens,
    types: state.filters.types,
    typemode: state.filters.typemode,
    legendary: state.filters.legendary,
    stats: state.filters.stats,
    ability: state.filters.ability,
  };
}

function syncControls() {
  for (const box of els.genPicker.querySelectorAll('input[type="checkbox"]')) {
    box.checked = state.filters.gens.includes(Number(box.value));
  }
  for (const box of els.typePicker.querySelectorAll('input[type="checkbox"]')) {
    box.checked = state.filters.types.includes(box.value);
  }
  els.matchField.hidden = state.filters.types.length !== 2;
  for (const radio of els.matchRadios) radio.checked = radio.value === state.filters.typemode;
  els.legendary.value = state.filters.legendary;
  for (const slider of els.sliders) {
    const key = slider.dataset.stat;
    const value = state.filters.stats[key] || 0;
    slider.value = String(value);
    const output = document.getElementById(`stat-${key}-out`);
    if (output) output.textContent = value > 0 ? `≥ ${value}` : 'Any';
  }
  if (state.abilities.size) {
    if (state.filters.ability && els.ability.querySelector(`option[value="${state.filters.ability}"]`)) {
      els.ability.value = state.filters.ability;
    } else {
      els.ability.value = '';
      state.filters.ability = '';
    }
  } else {
    els.ability.value = '';
  }
  for (const radio of els.countRadios) radio.checked = Number(radio.value) === state.count;
  els.shiny.checked = state.shiny;
}

function updatePoolUi() {
  if (state.loading) {
    els.poolNote.textContent = 'Loading Pokémon data…';
    els.poolNote.classList.remove('is-empty');
    els.generate.disabled = true;
    els.copyLink.disabled = state.results.length === 0;
    return;
  }
  if (!state.allPokemon) {
    els.poolNote.textContent = 'Pokémon data unavailable.';
    els.poolNote.classList.add('is-empty');
    els.generate.disabled = true;
    return;
  }
  if (state.pool.length === 0) {
    els.poolNote.textContent = 'No Pokémon match these filters. Try removing a type, ability, or stat minimum.';
    els.poolNote.classList.add('is-empty');
    els.generate.disabled = true;
  } else if (state.pool.length < state.count) {
    els.poolNote.textContent = `Only ${formatNumber(state.pool.length)} Pokémon match — choose a smaller count or relax filters.`;
    els.poolNote.classList.add('is-empty');
    els.generate.disabled = true;
  } else {
    els.poolNote.textContent = `${formatNumber(state.pool.length)} Pokémon match — ready to generate ${state.count}.`;
    els.poolNote.classList.remove('is-empty');
    els.generate.disabled = false;
  }
  els.copyLink.disabled = state.results.length === 0;
}

function renderEmptyResults() {
  renderEmpty(
    els.results,
    'No draws yet',
    'Set your filters and press “Generate” to draw Pokémon.',
  );
}

function renderResults({ focusSlot = null } = {}) {
  if (!state.results.length) {
    renderEmptyResults();
    updatePoolUi();
    return;
  }
  const remaining = state.pool.length - state.results.length;
  const grid = document.createElement('div');
  grid.className = `team-grid${state.results.length === 1 ? ' is-single' : ''}`;
  state.results.forEach((pokemon, slotIndex) => {
    const card = createTeamCard(pokemon, {
      shiny: state.shiny,
      slotIndex,
      onReroll: rerollSlot,
      rerollDisabled: remaining <= 0,
    });
    grid.appendChild(card);
  });
  els.results.replaceChildren(grid);
  updatePoolUi();
  if (focusSlot !== null) {
    const target = els.results.querySelector(
      `.team-card[data-slot="${focusSlot}"] .reroll-slot`,
    );
    if (target && !target.disabled) target.focus();
  }
}

function writeUrl() {
  const entries = [];
  if (state.filters.gens.length !== 9) entries.push(['gen', state.filters.gens.join(',')]);
  if (state.filters.types.length) entries.push(['type', state.filters.types.join(',')]);
  if (state.filters.types.length === 2 && state.filters.typemode === 'all') {
    entries.push(['typemode', 'all']);
  }
  if (state.filters.legendary !== 'any') entries.push(['legendary', state.filters.legendary]);
  if (state.filters.ability) entries.push(['ability', state.filters.ability]);
  const statsParam = serializeStatsParam(state.filters.stats);
  if (statsParam) entries.push(['stats', statsParam]);
  if (state.count !== 6) entries.push(['count', state.count]);
  if (state.shiny) entries.push(['shiny', '1']);
  if (state.results.length) entries.push(['r', state.results.map((p) => p.id).join(',')]);
  updateUrl(PATH, entries);
}

function recomputePool() {
  if (!state.allPokemon) return;
  state.pool = buildPool(state.allPokemon, poolFilters());
}

function handleFilterChange() {
  state.results = [];
  recomputePool();
  renderResults();
  writeUrl();
}

function generate() {
  if (state.loading || !state.allPokemon || state.pool.length < state.count) return;
  const picks = sampleUnique(state.pool, state.count);
  if (!picks) return;
  state.results = picks;
  renderResults();
  writeUrl();
  announce(`Generated ${picks.length} Pokémon.`);
}

function rerollSlot(slotIndex) {
  if (state.loading || state.pool.length <= state.results.length) return;
  const currentIds = new Set(state.results.map((pokemon) => pokemon.id));
  const remaining = state.pool.filter((pokemon) => !currentIds.has(pokemon.id));
  if (!remaining.length) return;
  const replacement = remaining[randomInt(remaining.length)];
  state.results[slotIndex] = replacement;
  renderResults({ focusSlot: slotIndex });
  writeUrl();
  announce(`Slot ${slotIndex + 1} rerolled: ${replacement.name}.`);
}

function resetFilters() {
  state.filters = defaultFilters();
  state.count = 6;
  state.shiny = false;
  state.results = [];
  syncControls();
  recomputePool();
  renderResults();
  writeUrl();
}

function populateAbilities() {
  const unique = new Map();
  for (const pokemon of state.allPokemon) {
    for (const ability of pokemon.abilities) {
      if (!unique.has(ability.slug)) unique.set(ability.slug, ability.name);
    }
  }
  state.abilities = unique;
  const options = [...unique.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  els.ability.innerHTML =
    '<option value="">Any ability</option>' +
    options
      .map(([slug, name]) => `<option value="${escapeHtml(slug)}">${escapeHtml(name)}</option>`)
      .join('');
}

function initEvents() {
  els.genPicker.addEventListener('change', (event) => {
    const boxes = [...els.genPicker.querySelectorAll('input[type="checkbox"]')];
    const checked = boxes.filter((box) => box.checked).map((box) => Number(box.value));
    if (!checked.length) {
      if (event.target instanceof HTMLInputElement) event.target.checked = true;
      return;
    }
    state.filters.gens = checked.sort((a, b) => a - b);
    handleFilterChange();
  });
  els.genAll.addEventListener('click', () => {
    state.filters.gens = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    syncControls();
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
    els.matchField.hidden = state.filters.types.length !== 2;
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

  for (const slider of els.sliders) {
    slider.addEventListener('input', () => {
      const key = slider.dataset.stat;
      const value = clampStatValue(key, slider.value);
      state.filters.stats[key] = value;
      const output = document.getElementById(`stat-${key}-out`);
      if (output) output.textContent = value > 0 ? `≥ ${value}` : 'Any';
      handleFilterChange();
    });
  }

  els.ability.addEventListener('change', () => {
    state.filters.ability = els.ability.value;
    handleFilterChange();
  });

  for (const radio of els.countRadios) {
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      state.count = Number(radio.value);
      state.results = [];
      renderResults();
      writeUrl();
    });
  }

  els.generate.addEventListener('click', generate);
  els.reset.addEventListener('click', resetFilters);
  els.shiny.addEventListener('change', () => {
    state.shiny = els.shiny.checked;
    renderResults();
    writeUrl();
  });
  els.copyLink.addEventListener('click', copyLinkWithToast);
}

async function init() {
  parseUrl();
  syncControls();
  initEvents();

  state.loading = true;
  updatePoolUi();
  try {
    const data = await loadPokemon({ gen: 'all' });
    state.allPokemon = data;
    state.loading = false;
    populateAbilities();
    if (state.filters.ability && !state.abilities.has(state.filters.ability)) {
      state.filters.ability = '';
    }
    syncControls();
    recomputePool();
    updatePoolUi();

    if (state.pendingResultIds.length) {
      const ids = state.pendingResultIds;
      state.pendingResultIds = [];
      const unique = new Set(ids);
      const valid =
        ids.length === state.count &&
        unique.size === ids.length &&
        ids.every((id) => state.pool.some((pokemon) => pokemon.id === id));
      if (valid) {
        state.results = ids.map((id) => state.pool.find((pokemon) => pokemon.id === id));
        renderResults();
        writeUrl();
      } else {
        state.results = [];
        renderResults();
        writeUrl();
      }
    } else {
      renderResults();
    }
  } catch {
    state.loading = false;
    state.allPokemon = null;
    updatePoolUi();
    renderError(els.results, 'Check your connection and reload the page.');
  }
}

init();
