// 首页：进入即抽取、连续抽取、闪光随机、上一/下一个、抽取历史、收藏与分享。

import {
  announce,
  buildPool,
  copyLinkWithToast,
  copyText,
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
  showToast,
  typeName,
  updateUrl,
} from './shared.js';
import {
  getDrawCount,
  isCollected,
  pushHistory,
  toggleCollection,
  bumpDrawCount,
} from './storage.js';
import { trackCollected, trackPokemonGenerated, trackReroll, trackShare } from './analytics.js';

const PATH = '/';
const TRAIL_LIMIT = 40;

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
  actions: document.getElementById('home-actions'),
  again: document.getElementById('home-again'),
  shiny: document.getElementById('home-shiny-random'),
  prev: document.getElementById('home-prev'),
  next: document.getElementById('home-next'),
  collect: document.getElementById('home-collect'),
  copyName: document.getElementById('home-copy-name'),
  share: document.getElementById('home-share'),
  stats: document.getElementById('home-stats'),
  history: document.getElementById('home-history'),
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
  trail: [],
  trailIndex: -1,
  draws: getDrawCount(),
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
  state.pendingResultId =
    Number.isInteger(rawResult) && rawResult >= 1 && rawResult <= 1025 ? rawResult : null;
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
    els.again.disabled = true;
    return;
  }
  if (!state.pokemon) {
    els.poolNote.textContent = 'Pokémon data unavailable.';
    els.poolNote.classList.add('is-empty');
    els.generate.disabled = true;
    els.again.disabled = true;
    return;
  }
  if (!state.pool.length) {
    els.poolNote.textContent =
      'No Pokémon match these filters. Try removing a type or choosing another generation.';
    els.poolNote.classList.add('is-empty');
    els.generate.disabled = true;
    els.again.disabled = true;
    return;
  }
  els.poolNote.innerHTML = `<strong>${formatNumber(state.pool.length)}</strong> Pokémon in the draw pool`;
  els.poolNote.classList.remove('is-empty');
  els.generate.disabled = false;
  els.again.disabled = false;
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

function collectionLabel() {
  if (!state.current) return 'Add to Collection';
  return isCollected(state.current.id, state.shiny) ? 'In Collection ✓' : 'Add to Collection';
}

function syncActionUi() {
  const has = Boolean(state.current);
  els.actions.hidden = !has;
  if (!has) {
    els.stats.textContent = '';
    return;
  }
  els.prev.disabled = state.trailIndex <= 0;
  els.next.disabled = state.trailIndex >= state.trail.length - 1;
  els.collect.textContent = collectionLabel();
  els.collect.classList.toggle('is-collected', isCollected(state.current.id, state.shiny));
  els.stats.innerHTML = `Draws this session: <strong>${formatNumber(
    state.trail.length,
  )}</strong> · All-time draws: <strong>${formatNumber(state.draws)}</strong>`;
}

function renderHistory() {
  if (!state.trail.length) {
    els.history.innerHTML = '<p class="muted history-empty">Your recent draws will appear here.</p>';
    return;
  }
  const recent = state.trail.slice(-12).reverse();
  els.history.innerHTML = `
    <div class="history-head">
      <h3>Recent draws</h3>
      <span class="muted">Tap a Pokémon to bring it back</span>
    </div>
    <div class="history-row">
      ${recent
        .map(
          (item) => `
        <button type="button" class="history-thumb" data-id="${item.id}" data-shiny="${item.shiny ? '1' : '0'}" title="${escapeHtml(item.name)}">
          <img src="${escapeHtml(item.shiny ? item.shinySprite : item.sprite)}" alt="${escapeHtml(item.name)}" width="64" height="64" loading="lazy" decoding="async">
          <span>${escapeHtml(item.name)}</span>
        </button>`,
        )
        .join('')}
    </div>`;
}

function renderResult() {
  if (!state.current) return;
  const card = createResultCard(state.current, {
    headingLevel: 'h2',
    shiny: state.shiny,
    showPickAgain: false,
    onShinyChange: (shiny) => {
      state.shiny = shiny;
      if (state.trailIndex >= 0 && state.trail[state.trailIndex]) {
        state.trail[state.trailIndex].shiny = shiny;
      }
      writeUrl();
      syncActionUi();
      renderHistory();
    },
  });
  els.result.replaceChildren(card);
  syncActionUi();
}

function pushTrail(pokemon, shiny) {
  state.trail.push({
    id: pokemon.id,
    name: pokemon.name,
    shiny,
    sprite: pokemon.sprite,
    shinySprite: pokemon.shinySprite,
  });
  if (state.trail.length > TRAIL_LIMIT) state.trail.shift();
  state.trailIndex = state.trail.length - 1;
  pushHistory(pokemon.id, shiny);
}

function draw({ shiny = null, record = true, source = 'homepage' } = {}) {
  if (state.loading || !state.pool.length) return;
  const previous = state.current;
  const next = state.pool[randomInt(state.pool.length)];
  state.current = next;
  state.shiny = shiny === null ? state.shiny : shiny;
  if (record) {
    pushTrail(next, state.shiny);
    state.draws = bumpDrawCount();
    if (previous) {
      trackReroll({ pokemon: next, source });
    } else {
      trackPokemonGenerated({ pokemon: next, source, filters: { gen: state.gen } });
    }
  }
  renderResult();
  renderHistory();
  writeUrl();
  announce(
    `Random result: ${next.name}, ${next.types.map(typeName).join(' and ')} type, number ${next.id}.`,
  );
}

function restoreFromTrail(index) {
  const item = state.trail[index];
  if (!item) return;
  const match = state.pool.find((entry) => entry.id === item.id) || state.pokemon?.find((entry) => entry.id === item.id);
  if (!match) return;
  state.trailIndex = index;
  state.current = match;
  state.shiny = item.shiny;
  renderResult();
  renderHistory();
  writeUrl();
}

function showEmpty() {
  renderEmpty(
    els.result,
    'No Pokémon match these filters',
    'Relax one filter to bring Pokémon back into the draw pool.',
  );
  els.actions.hidden = true;
  els.stats.textContent = '';
}

function recomputePool({ redraw = true } = {}) {
  if (!state.pokemon) return;
  state.pool = buildPool(state.pokemon, filters());
  updatePoolUi();
  if (!state.pool.length) {
    state.current = null;
    showEmpty();
    writeUrl();
    return;
  }
  if (redraw) draw({ source: 'filters' });
}

function handleFilterChange({ reloadData = false } = {}) {
  state.current = null;
  state.pendingResultId = null;
  els.matchField.hidden = state.types.length !== 2;
  if (reloadData) {
    loadCurrentData({ clearResult: true }).then((ok) => {
      if (ok && state.pool.length) draw({ source: 'filters' });
      else if (ok) showEmpty();
      writeUrl();
    });
  } else {
    recomputePool();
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
  } else {
    loadCurrentData({ clearResult: true }).then((ok) => {
      if (ok && state.pool.length) draw({ source: 'reset-filters' });
      else if (ok) showEmpty();
      writeUrl();
    });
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

function initHistoryEvents() {
  els.history.addEventListener('click', (event) => {
    const button = event.target.closest('.history-thumb');
    if (!button) return;
    const id = Number(button.dataset.id);
    const index = state.trail.findIndex((item) => item.id === id);
    if (index >= 0) restoreFromTrail(index);
  });
}

function initActions() {
  els.again.addEventListener('click', () => draw({ source: 'random-again' }));
  els.shiny.addEventListener('click', () => draw({ shiny: true, source: 'shiny-random' }));
  els.generate.addEventListener('click', () => draw({ source: 'generate-button' }));
  els.prev.addEventListener('click', () => restoreFromTrail(state.trailIndex - 1));
  els.next.addEventListener('click', () => restoreFromTrail(state.trailIndex + 1));

  els.collect.addEventListener('click', () => {
    if (!state.current) return;
    const added = toggleCollection(state.current.id, state.shiny);
    trackCollected({ pokemon: state.current, shiny: state.shiny, removed: !added });
    showToast(added ? `${state.current.name} added to your collection` : `${state.current.name} removed from your collection`);
    syncActionUi();
  });

  els.copyName.addEventListener('click', async () => {
    if (!state.current) return;
    const ok = await copyText(state.current.name);
    showToast(ok ? `Copied “${state.current.name}”` : 'Copy the name from the dialog');
  });

  els.share.addEventListener('click', async () => {
    if (!state.current) return;
    trackShare({ source: 'homepage', pokemon: state.current });
    const text = `I drew ${state.current.name} (#${state.current.dexNumber}) on DexShuffle!`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'DexShuffle', text, url: location.href });
        return;
      } catch {
        // 用户取消或不支持时回退到复制链接
      }
    }
    await copyLinkWithToast();
  });
}

async function loadCurrentData({ clearResult = true } = {}) {
  const token = ++state.loadToken;
  state.loading = true;
  state.pokemon = null;
  state.pool = [];
  if (clearResult) {
    state.current = null;
    els.actions.hidden = true;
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

async function init() {
  parseUrl();
  syncControls();
  initTypePicker();
  initHistoryEvents();
  initActions();
  renderHistory();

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
  els.reset.addEventListener('click', resetFilters);

  const ok = await loadCurrentData({ clearResult: true });
  if (!ok) return;

  els.actions.hidden = false;

  if (state.pendingResultId) {
    const match = state.pool.find((entry) => entry.id === state.pendingResultId);
    state.pendingResultId = null;
    if (match) {
      state.current = match;
      pushTrail(match, state.shiny);
      renderResult();
      renderHistory();
      announce(`Loaded shared result: ${match.name}, number ${match.id}.`);
      return;
    }
  }

  if (state.pool.length) draw({ source: 'initial-load' });
  else showEmpty();
}

init();
