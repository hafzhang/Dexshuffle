// 浏览器端共享工具：加密随机、筛选、数据加载、结果卡渲染、复制与提示。

import { TYPE_META, TYPE_ORDER } from './content.js';

export const STAT_KEY_MAP = {
  hp: 'hp',
  atk: 'attack',
  def: 'defense',
  spa: 'specialAttack',
  spd: 'specialDefense',
  spe: 'speed',
};

export const STAT_LABELS = {
  hp: 'HP',
  attack: 'Attack',
  defense: 'Defense',
  specialAttack: 'Sp. Atk',
  specialDefense: 'Sp. Def',
  speed: 'Speed',
};

export const STAT_MAX = {
  hp: 255,
  atk: 185,
  def: 230,
  spa: 175,
  spd: 230,
  spe: 200,
};

const DATA_CACHE = new Map();

export function randomInt(maxExclusive) {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new RangeError('maxExclusive must be a positive integer');
  }
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  const buffer = new Uint32Array(1);
  let value;
  do {
    crypto.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);
  return value % maxExclusive;
}

export function randomFloat() {
  return randomInt(1_000_000) / 1_000_000;
}

export function shuffleInPlace(array) {
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

export function sampleUnique(pool, count) {
  if (count > pool.length) return null;
  const array = pool.slice();
  for (let i = 0; i < count; i += 1) {
    const j = i + randomInt(array.length - i);
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array.slice(0, count);
}

export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatNumber(value) {
  return Number(value).toLocaleString('en-US');
}

export function typeName(type) {
  return TYPE_META[type]?.name || type;
}

export function typeBadgeHtml(type) {
  const name = typeName(type);
  return `<span class="type-badge type-${escapeHtml(type)}">${escapeHtml(name)}</span>`;
}

export function parseTypeParam(value) {
  if (!value) return [];
  const seen = new Set();
  const result = [];
  for (const raw of String(value).split(',')) {
    const type = raw.trim().toLowerCase();
    if (TYPE_ORDER.includes(type) && !seen.has(type)) {
      seen.add(type);
      result.push(type);
    }
    if (result.length === 2) break;
  }
  return result;
}

export function parseLegendaryParam(value) {
  return value === 'rare' || value === 'exclude' ? value : 'any';
}

export function parseGenParam(value, { allowMultiple = false } = {}) {
  if (!value || value === 'all') return allowMultiple ? null : 'all';
  const parts = String(value)
    .split(',')
    .map((part) => Number(part.trim()))
    .filter((num) => Number.isInteger(num) && num >= 1 && num <= 9);
  if (!parts.length) return allowMultiple ? null : 'all';
  const unique = [...new Set(parts)].sort((a, b) => a - b);
  if (!allowMultiple) return unique.length === 1 ? unique[0] : 'all';
  return unique;
}

export function clampStatValue(shortKey, value) {
  const max = STAT_MAX[shortKey];
  if (!max) return 0;
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;
  const rounded = Math.round(numeric / 5) * 5;
  return Math.min(max, Math.max(0, rounded));
}

export function parseStatsParam(value) {
  const stats = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
  if (!value) return stats;
  for (const part of String(value).split(',')) {
    const [rawKey, rawValue] = part.split(':');
    const key = String(rawKey || '').trim().toLowerCase();
    if (!(key in STAT_KEY_MAP)) continue;
    stats[key] = clampStatValue(key, rawValue);
  }
  return stats;
}

export function serializeStatsParam(stats) {
  const parts = [];
  for (const key of ['hp', 'atk', 'def', 'spa', 'spd', 'spe']) {
    if (stats[key] > 0) parts.push(`${key}:${stats[key]}`);
  }
  return parts.join(',');
}

export function buildPool(allPokemon, filters = {}) {
  const gens = filters.gens?.length ? new Set(filters.gens) : null;
  const types = filters.types || [];
  const typemode = filters.typemode === 'all' ? 'all' : 'any';
  const legendary = filters.legendary || 'any';
  const stats = filters.stats || {};
  const ability = filters.ability || '';

  return allPokemon.filter((pokemon) => {
    if (gens && !gens.has(pokemon.gen)) return false;
    if (types.length) {
      const matched =
        typemode === 'all'
          ? types.every((type) => pokemon.types.includes(type))
          : types.some((type) => pokemon.types.includes(type));
      if (!matched) return false;
    }
    if (legendary === 'rare' && !(pokemon.legendary || pokemon.mythical)) return false;
    if (legendary === 'exclude' && (pokemon.legendary || pokemon.mythical)) return false;
    for (const [shortKey, min] of Object.entries(stats)) {
      const statKey = STAT_KEY_MAP[shortKey];
      if (!statKey) continue;
      if (min > 0 && pokemon.stats[statKey] < min) return false;
    }
    if (ability && !pokemon.abilities.some((entry) => entry.slug === ability)) return false;
    return true;
  });
}

export async function fetchJson(url) {
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.json();
}

export async function loadPokemon({ gen = 'all' } = {}) {
  const url =
    gen && gen !== 'all'
      ? `/data/generations/gen-${Number(gen)}.json`
      : '/data/pokemon.json';
  if (!DATA_CACHE.has(url)) {
    DATA_CACHE.set(
      url,
      fetchJson(url).catch((error) => {
        DATA_CACHE.delete(url);
        throw error;
      }),
    );
  }
  return DATA_CACHE.get(url);
}

export function updateUrl(pathname, entries) {
  const params = new URLSearchParams();
  for (const [key, value] of entries) {
    if (value === undefined || value === null || value === '' || value === false) continue;
    params.set(key, String(value));
  }
  const query = params.toString();
  const target = query ? `${pathname}?${query}` : pathname;
  if (`${location.pathname}${location.search}` !== target) {
    history.replaceState(null, '', target);
  }
}

export function getQuery() {
  return new URLSearchParams(location.search);
}

export function announce(message) {
  const region = document.getElementById('announcer');
  if (!region) return;
  region.textContent = '';
  window.setTimeout(() => {
    region.textContent = message;
  }, 30);
}

let toastTimer = null;
export function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 2800);
}

export async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 降级到 execCommand
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    textarea.remove();
    if (ok) return true;
  } catch {
    // 最后使用 prompt 让用户手动复制
  }
  window.prompt('Copy this link:', text);
  return false;
}

export async function copyLinkWithToast() {
  const ok = await copyText(location.href);
  showToast(ok ? 'Link copied' : 'Copy the link from the dialog');
}

export function renderEmpty(container, title, text) {
  container.innerHTML = `
    <div class="empty-state">
      <div class="empty-icon" aria-hidden="true">✦</div>
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(text)}</p>
    </div>
  `;
}

export function renderError(container, message) {
  container.innerHTML = `
    <div class="empty-state empty-error" role="alert">
      <div class="empty-icon" aria-hidden="true">!</div>
      <h3>Couldn't load Pokémon data</h3>
      <p>${escapeHtml(message)}</p>
    </div>
  `;
}

// 分享面板：直接展示可复制的文案与链接，不依赖 Web Share 是否可用。
let shareDialog = null;

function ensureShareDialog() {
  if (shareDialog) return shareDialog;
  shareDialog = document.createElement('dialog');
  shareDialog.className = 'share-dialog';
  shareDialog.innerHTML = `
    <form method="dialog" class="share-dialog-inner">
      <h2 class="share-title">Share your result</h2>
      <textarea class="share-message" rows="3" readonly aria-label="Share text"></textarea>
      <p class="share-hint muted">Copy the text below, or copy just the link. Some browsers also support the device share sheet.</p>
      <div class="share-actions">
        <button type="button" class="button button-primary share-copy-text">Copy text</button>
        <button type="button" class="button button-secondary share-copy-link">Copy link</button>
        <button type="button" class="button button-secondary share-native" hidden>Share via device</button>
        <button value="close" class="button button-ghost share-close">Close</button>
      </div>
    </form>`;
  document.body.appendChild(shareDialog);
  shareDialog.addEventListener('click', (event) => {
    if (event.target === shareDialog) shareDialog.close();
  });
  return shareDialog;
}

export function openSharePanel({ title = 'Share your result', text, url = location.href } = {}) {
  const dialog = ensureShareDialog();
  const base = String(text || '').trim();
  const message = base && base.includes(url) ? base : base ? `${base}\n${url}` : url;
  const titleNode = dialog.querySelector('.share-title');
  const textarea = dialog.querySelector('.share-message');
  const nativeButton = dialog.querySelector('.share-native');
  titleNode.textContent = title;
  textarea.value = message;

  const canNative = typeof navigator.share === 'function';
  nativeButton.hidden = !canNative;
  nativeButton.onclick = async () => {
    try {
      await navigator.share({ title, text: text || message, url });
    } catch (error) {
      if (error?.name !== 'AbortError') showToast('Sharing was blocked — copy the text instead');
    }
  };

  dialog.querySelector('.share-copy-text').onclick = async () => {
    const ok = await copyText(message);
    showToast(ok ? 'Result copied' : 'Select the text and copy it manually');
    if (ok) textarea.select();
  };
  dialog.querySelector('.share-copy-link').onclick = async () => {
    const ok = await copyText(url);
    showToast(ok ? 'Link copied' : 'Select the link and copy it manually');
  };

  if (typeof dialog.showModal === 'function') {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }
  window.setTimeout(() => dialog.querySelector('.share-copy-text')?.focus(), 40);
  return dialog;
}

export function shareResult(options) {
  return openSharePanel(options);
}

function statRowsHtml(stats) {
  const keys = ['hp', 'attack', 'defense', 'specialAttack', 'specialDefense', 'speed'];
  const rows = keys
    .map((key) => {
      const value = stats[key];
      const width = Math.max(3, Math.min(100, (value / 255) * 100));
      return `
        <div class="stat-row">
          <span class="stat-label">${STAT_LABELS[key]}</span>
          <span class="stat-value">${value}</span>
          <span class="stat-bar" aria-hidden="true"><span style="width:${width.toFixed(1)}%"></span></span>
        </div>`;
    })
    .join('');
  return `${rows}
    <div class="stat-row stat-total">
      <span class="stat-label">Total</span>
      <span class="stat-value">${stats.total}</span>
      <span class="stat-bar" aria-hidden="true"><span style="width:${Math.max(3, Math.min(100, (stats.total / 720) * 100)).toFixed(1)}%"></span></span>
    </div>`;
}

function formsHtml(forms) {
  const extra = (forms || []).filter((form) => !form.isDefault);
  if (!extra.length) return '';
  const visible = extra.slice(0, 6);
  const hidden = extra.slice(6);
  const chips = visible
    .map((form) => `<span class="form-chip">${escapeHtml(form.name)}</span>`)
    .join('');
  const hiddenChips = hidden
    .map((form) => `<span class="form-chip" hidden>${escapeHtml(form.name)}</span>`)
    .join('');
  const more =
    hidden.length > 0
      ? `<button type="button" class="link-button forms-more" data-more-count="${hidden.length}">+${hidden.length} more</button>`
      : '';
  return `
    <div class="forms-block">
      <div class="forms-title">Alternate forms <span class="muted">(text only — they do not change the draw odds)</span></div>
      <div class="form-chips">${chips}${hiddenChips}${more}</div>
    </div>`;
}

export function createResultCard(pokemon, options = {}) {
  const {
    headingLevel = 'h2',
    shiny = false,
    onPickAgain = null,
    onShinyChange = null,
    pickAgainLabel = 'Pick again',
    showPickAgain = true,
    copyLabel = 'Copy link',
  } = options;
  const headingTag = headingLevel === 'h3' ? 'h3' : 'h2';
  const card = document.createElement('article');
  card.className = 'result-card';
  card.dataset.pokemonId = String(pokemon.id);
  card.dataset.shiny = shiny ? '1' : '0';
  const imageSrc = shiny ? pokemon.shinySprite : pokemon.sprite;
  const imageAlt = shiny
    ? `${pokemon.name} shiny official artwork`
    : `${pokemon.name} official artwork`;

  card.innerHTML = `
    <div class="result-media">
      <img class="result-image" src="${escapeHtml(imageSrc)}" alt="${escapeHtml(imageAlt)}"
           width="475" height="475" loading="eager" decoding="async">
    </div>
    <div class="result-body">
      <div class="result-topline">
        <span class="dex-number">${escapeHtml(pokemon.dexNumber)}</span>
        <span class="gen-pill">Gen ${pokemon.gen}</span>
      </div>
      <${headingTag} class="result-name">${escapeHtml(pokemon.name)}</${headingTag}>
      <div class="type-row">${pokemon.types.map(typeBadgeHtml).join('')}</div>
      <p class="genus">${escapeHtml(pokemon.genus)}</p>
      <p class="flavor">${escapeHtml(pokemon.flavorText)}</p>
      <div class="stats-grid" aria-label="Base stats">${statRowsHtml(pokemon.stats)}</div>
      ${formsHtml(pokemon.forms)}
      <div class="result-actions">
        <label class="switch-label">
          <input type="checkbox" class="shiny-toggle" ${shiny ? 'checked' : ''}>
          <span class="switch-ui" aria-hidden="true"></span>
          <span>Shiny artwork</span>
        </label>
        <button type="button" class="button button-secondary copy-link">${escapeHtml(copyLabel)}</button>
        ${pokemon.slug ? `<a class="button button-secondary result-pokemon-link" href="/pokemon/${escapeHtml(pokemon.slug)}/">Pokédex page</a>` : ''}
        ${showPickAgain ? `<button type="button" class="button button-primary pick-again">${escapeHtml(pickAgainLabel)}</button>` : ''}
      </div>
    </div>
  `;

  const img = card.querySelector('.result-image');
  const toggle = card.querySelector('.shiny-toggle');
  const copyButton = card.querySelector('.copy-link');
  const pickButton = card.querySelector('.pick-again');
  const moreButton = card.querySelector('.forms-more');

  toggle?.addEventListener('change', () => {
    const nextShiny = toggle.checked;
    card.dataset.shiny = nextShiny ? '1' : '0';
    img.src = nextShiny ? pokemon.shinySprite : pokemon.sprite;
    img.alt = nextShiny
      ? `${pokemon.name} shiny official artwork`
      : `${pokemon.name} official artwork`;
    onShinyChange?.(nextShiny);
  });

  copyButton?.addEventListener('click', () => {
    copyLinkWithToast();
  });

  pickButton?.addEventListener('click', () => {
    onPickAgain?.();
  });

  moreButton?.addEventListener('click', () => {
    card.querySelectorAll('.form-chip[hidden]').forEach((chip) => {
      chip.hidden = false;
    });
    moreButton.remove();
  });

  return card;
}

export function createTeamCard(pokemon, options = {}) {
  const { shiny = false, slotIndex = 0, onReroll = null, rerollDisabled = false } = options;
  const card = document.createElement('article');
  card.className = 'team-card';
  card.dataset.pokemonId = String(pokemon.id);
  card.dataset.slot = String(slotIndex);
  const imageSrc = shiny ? pokemon.shinySprite : pokemon.sprite;
  const imageAlt = shiny
    ? `${pokemon.name} shiny official artwork`
    : `${pokemon.name} official artwork`;
  const extraForms = (pokemon.forms || []).filter((form) => !form.isDefault);
  const statKeys = ['hp', 'attack', 'defense', 'specialAttack', 'specialDefense', 'speed'];

  card.innerHTML = `
    <div class="team-card-head">
      <div class="team-card-media">
        <img class="team-image" src="${escapeHtml(imageSrc)}" alt="${escapeHtml(imageAlt)}"
             width="475" height="475" loading="${slotIndex === 0 ? 'eager' : 'lazy'}" decoding="async">
      </div>
      <div class="team-card-title">
        <div class="result-topline">
          <span class="dex-number">${escapeHtml(pokemon.dexNumber)}</span>
          <span class="gen-pill">Gen ${pokemon.gen}</span>
        </div>
        <h3 class="team-name">${escapeHtml(pokemon.name)}</h3>
        <div class="type-row">${pokemon.types.map(typeBadgeHtml).join('')}</div>
        <p class="team-total">Base stat total <strong>${pokemon.stats.total}</strong></p>
      </div>
    </div>
    <details class="team-details">
      <summary>Base stats &amp; alternate forms</summary>
      <div class="stats-grid">${statRowsHtml(pokemon.stats)}</div>
      ${
        extraForms.length
          ? `<div class="forms-block"><div class="forms-title">Alternate forms <span class="muted">(text only)</span></div><div class="form-chips">${extraForms
              .slice(0, 10)
              .map((form) => `<span class="form-chip">${escapeHtml(form.name)}</span>`)
              .join('')}</div></div>`
          : ''
      }
    </details>
    <div class="team-card-actions">
      <button type="button" class="button button-secondary reroll-slot" ${rerollDisabled ? 'disabled' : ''}>
        Reroll this slot
      </button>
    </div>
  `;

  card.querySelector('.reroll-slot')?.addEventListener('click', () => {
    onReroll?.(slotIndex);
  });
  return card;
}

export function statListHtml(stats) {
  return ['hp', 'attack', 'defense', 'specialAttack', 'specialDefense', 'speed']
    .map((key) => `${STAT_LABELS[key]} ${stats[key]}`)
    .join(', ');
}

export { TYPE_META, TYPE_ORDER };
