// 收藏页：读取 localStorage 收藏，展示统计、筛选、缺卡与随机补全。

import {
  escapeHtml,
  formatNumber,
  loadPokemon,
  randomInt,
  showToast,
  typeBadgeHtml,
} from './shared.js';
import { clearCollection, getCollection, getDrawCount, removeFromCollection, addToCollection, isCollected } from './storage.js';
import { trackCollected, trackCollectionViewed } from './analytics.js';

const PAGE_SIZE = 60;

const els = {
  total: document.getElementById('collection-total'),
  shiny: document.getElementById('collection-shiny'),
  completion: document.getElementById('collection-completion'),
  draws: document.getElementById('collection-draws'),
  search: document.getElementById('collection-search'),
  gen: document.getElementById('collection-gen'),
  type: document.getElementById('collection-type'),
  status: document.getElementById('collection-status'),
  random: document.getElementById('collection-random'),
  clear: document.getElementById('collection-clear'),
  count: document.getElementById('collection-count'),
  grid: document.getElementById('collection-grid'),
  empty: document.getElementById('collection-empty'),
  more: document.getElementById('collection-more'),
  spotlight: null,
};

const state = {
  pokemon: [],
  byId: new Map(),
  entries: [],
  visible: PAGE_SIZE,
};

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

function entryKey(entry) {
  return `${entry.pokemonId}:${entry.shiny ? 1 : 0}`;
}

function filteredEntries() {
  const query = els.search.value.trim().toLowerCase();
  const gen = els.gen.value;
  const type = els.type.value;
  const status = els.status.value;

  let list = state.entries.slice();
  if (status === 'shiny') list = list.filter((entry) => entry.shiny);

  list = list.filter((entry) => {
    const pokemon = state.byId.get(entry.pokemonId);
    if (!pokemon) return false;
    if (gen !== 'all' && String(pokemon.gen) !== gen) return false;
    if (type !== 'all' && !pokemon.types.includes(type)) return false;
    if (query && !`${pokemon.name} ${pokemon.dexNumber} ${pokemon.id}`.toLowerCase().includes(query)) return false;
    return true;
  });

  return list.sort((a, b) => String(b.collectedAt).localeCompare(String(a.collectedAt)));
}

function missingSpecies() {
  const owned = new Set(state.entries.map((entry) => entry.pokemonId));
  const gen = els.gen.value;
  const type = els.type.value;
  const query = els.search.value.trim().toLowerCase();
  return state.pokemon.filter((pokemon) => {
    if (owned.has(pokemon.id)) return false;
    if (gen !== 'all' && String(pokemon.gen) !== gen) return false;
    if (type !== 'all' && !pokemon.types.includes(type)) return false;
    if (query && !`${pokemon.name} ${pokemon.dexNumber}`.toLowerCase().includes(query)) return false;
    return true;
  });
}

function cardMarkup(entry, { missing = false } = {}) {
  const pokemon = state.byId.get(entry.pokemonId);
  if (!pokemon) return '';
  const image = entry.shiny ? pokemon.shinySprite : pokemon.sprite;
  const label = entry.shiny ? 'Shiny' : 'Normal';
  return `
    <article class="collection-card${entry.shiny ? ' is-shiny' : ''}">
      <a class="collection-link" href="/pokemon/${escapeHtml(pokemon.slug)}/">
        <img src="${escapeHtml(image)}" alt="${escapeHtml(pokemon.name)}${entry.shiny ? ' shiny' : ''} artwork" width="475" height="475" loading="lazy" decoding="async">
        <span class="pokemon-card-no">${escapeHtml(pokemon.dexNumber)}</span>
        <h3>${escapeHtml(pokemon.name)}</h3>
        <span class="type-row">${pokemon.types.map(typeBadgeHtml).join('')}</span>
      </a>
      <div class="collection-card-foot">
        <span class="collection-badge${entry.shiny ? ' is-shiny' : ''}">${missing ? 'Not collected' : label}</span>
        ${
          missing
            ? `<button type="button" class="link-button" data-add="${pokemon.id}">Add</button>`
            : `<button type="button" class="link-button" data-remove="${pokemon.id}" data-shiny="${entry.shiny ? 1 : 0}">Remove</button>`
        }
      </div>
    </article>`;
}

function renderStats() {
  const species = new Set(state.entries.map((entry) => entry.pokemonId));
  const shinyCount = state.entries.filter((entry) => entry.shiny).length;
  const total = state.pokemon.length || 1025;
  els.total.textContent = formatNumber(species.size);
  els.shiny.textContent = formatNumber(shinyCount);
  els.completion.textContent = `${((species.size / total) * 100).toFixed(1)}%`;
  els.draws.textContent = formatNumber(getDrawCount());
}

function renderGrid() {
  state.entries = getCollection();
  const status = els.status.value;

  if (status === 'missing') {
    const missing = missingSpecies();
    const visible = missing.slice(0, state.visible);
    els.grid.innerHTML = visible
      .map((pokemon) => cardMarkup({ pokemonId: pokemon.id, shiny: false, collectedAt: '' }, { missing: true }))
      .join('');
    els.empty.hidden = missing.length > 0;
    els.more.hidden = missing.length <= state.visible;
    els.count.textContent = `Showing ${formatNumber(visible.length)} of ${formatNumber(missing.length)} Pokémon you have not collected`;
    return;
  }

  const list = filteredEntries();
  const visible = list.slice(0, state.visible);
  els.grid.innerHTML = visible.map((entry) => cardMarkup(entry)).join('');
  els.empty.hidden = list.length > 0;
  els.more.hidden = list.length <= state.visible;
  els.count.textContent = `Showing ${formatNumber(visible.length)} of ${formatNumber(list.length)} saved entries`;
}

function renderAll() {
  renderStats();
  renderGrid();
}

function showSpotlight(pokemon) {
  let container = els.spotlight;
  if (!container) {
    container = document.createElement('div');
    container.id = 'collection-draw';
    container.className = 'panel draw-spotlight';
    els.grid.before(container);
    els.spotlight = container;
  }
  const owned = isCollected(pokemon.id, false);
  container.innerHTML = `
    <div class="spotlight-media">
      <img src="${escapeHtml(pokemon.sprite)}" alt="${escapeHtml(pokemon.name)} official artwork" width="475" height="475" decoding="async">
    </div>
    <div class="spotlight-body">
      <span class="eyebrow">Random uncollected draw</span>
      <h2>${escapeHtml(pokemon.name)} <span class="muted">${escapeHtml(pokemon.dexNumber)}</span></h2>
      <div class="type-row">${pokemon.types.map(typeBadgeHtml).join('')}</div>
      <p class="muted">${escapeHtml(pokemon.genus)}</p>
      <div class="result-actions">
        <button type="button" class="button button-primary" id="spotlight-add" ${owned ? 'disabled' : ''}>${owned ? 'In Collection ✓' : 'Add to Collection'}</button>
        <a class="button button-secondary" href="/pokemon/${escapeHtml(pokemon.slug)}/">View details</a>
        <button type="button" class="button button-secondary" id="spotlight-again">Pick another</button>
      </div>
    </div>`;
  container.querySelector('#spotlight-again')?.addEventListener('click', drawRandomMissing);
  container.querySelector('#spotlight-add')?.addEventListener('click', () => {
    const added = addToCollection(pokemon.id, false);
    if (added) {
      trackCollected({ pokemon, shiny: false });
      showToast(`${pokemon.name} added to your collection`);
      renderAll();
    }
    const button = container.querySelector('#spotlight-add');
    if (button) {
      button.disabled = true;
      button.textContent = 'In Collection ✓';
    }
  });
  container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function drawRandomMissing() {
  const missing = missingSpecies();
  if (!missing.length) {
    showToast('You have already collected every Pokémon in this filter');
    return;
  }
  showSpotlight(missing[randomInt(missing.length)]);
}

function initEvents() {
  els.search.addEventListener('input', () => {
    state.visible = PAGE_SIZE;
    renderGrid();
  });
  els.gen.addEventListener('change', () => {
    state.visible = PAGE_SIZE;
    renderGrid();
  });
  els.type.addEventListener('change', () => {
    state.visible = PAGE_SIZE;
    renderGrid();
  });
  els.status.addEventListener('change', () => {
    state.visible = PAGE_SIZE;
    renderGrid();
  });
  els.more.addEventListener('click', () => {
    state.visible += PAGE_SIZE;
    renderGrid();
  });
  els.random.addEventListener('click', drawRandomMissing);
  els.clear.addEventListener('click', () => {
    if (!state.entries.length) {
      showToast('Your collection is already empty');
      return;
    }
    if (!window.confirm('Remove every Pokémon from this browser collection? This cannot be undone.')) return;
    clearCollection();
    if (els.spotlight) els.spotlight.remove();
    els.spotlight = null;
    renderAll();
    showToast('Collection cleared');
  });

  els.grid.addEventListener('click', (event) => {
    const removeButton = event.target.closest('[data-remove]');
    if (removeButton) {
      const pokemonId = Number(removeButton.dataset.remove);
      const shiny = removeButton.dataset.shiny === '1';
      removeFromCollection(pokemonId, shiny);
      const pokemon = state.byId.get(pokemonId);
      trackCollected({ pokemon: pokemon || { id: pokemonId }, shiny, removed: true });
      renderAll();
      showToast('Removed from your collection');
      return;
    }
    const addButton = event.target.closest('[data-add]');
    if (addButton) {
      const pokemonId = Number(addButton.dataset.add);
      const pokemon = state.byId.get(pokemonId);
      if (pokemon && addToCollection(pokemonId, false)) {
        trackCollected({ pokemon, shiny: false });
        renderAll();
        showToast(`${pokemon.name} added to your collection`);
      }
    }
  });
}

async function init() {
  initEvents();
  try {
    state.pokemon = await loadPokemon({ gen: 'all' });
  } catch {
    els.count.textContent = "Couldn't load Pokémon data. Check your connection and reload.";
    return;
  }
  state.byId = new Map(state.pokemon.map((pokemon) => [pokemon.id, pokemon]));
  state.entries = getCollection();
  if (!state.entries.length) els.status.value = 'missing';
  renderAll();
  trackCollectionViewed({ size: state.entries.length });
}

init();
