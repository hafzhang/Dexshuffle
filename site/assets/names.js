// Name Generator 页：前缀 × 词根、种子复现、单名/全部复制。

import {
  announce,
  copyLinkWithToast,
  copyText,
  escapeHtml,
  getQuery,
  randomInt,
  showToast,
  updateUrl,
} from './shared.js';
import { NAME_PREFIXES, NAME_ROOTS } from './content.js';

const PATH = '/pokemon-name-generator/';
const MAX_NAME_LENGTH = 14;
const BATCH_SIZE = 10;

const els = {
  list: document.getElementById('names-list'),
  seed: document.getElementById('names-seed'),
  generate: document.getElementById('names-generate'),
  copyAll: document.getElementById('names-copy-all'),
  copyLink: document.getElementById('names-copy-link'),
};

const VALID_COMBOS = [];
for (const prefix of NAME_PREFIXES) {
  for (const root of NAME_ROOTS) {
    if (prefix.toLowerCase() === root.toLowerCase()) continue;
    const name = `${prefix}${root[0].toUpperCase()}${root.slice(1)}`;
    if (name.length > MAX_NAME_LENGTH) continue;
    VALID_COMBOS.push(name);
  }
}

const state = {
  seed: 0,
  names: [],
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function namesForSeed(seed) {
  const rng = mulberry32(seed);
  const array = VALID_COMBOS.slice();
  for (let i = 0; i < BATCH_SIZE; i += 1) {
    const j = i + Math.floor(rng() * (array.length - i));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array.slice(0, BATCH_SIZE);
}

function parseSeed() {
  const raw = getQuery().get('seed');
  if (raw && /^\d+$/.test(raw)) {
    const numeric = Number(raw);
    if (Number.isSafeInteger(numeric) && numeric >= 0 && numeric <= 4294967295) {
      return numeric;
    }
  }
  return null;
}

function writeUrl() {
  updateUrl(PATH, [['seed', state.seed]]);
}

function renderNames() {
  state.names = namesForSeed(state.seed);
  els.seed.textContent = `Seed: ${state.seed}`;
  els.list.innerHTML = state.names
    .map(
      (name) => `
      <li class="name-row">
        <span class="name-text">${escapeHtml(name)}</span>
        <button type="button" class="button button-secondary copy-name" data-name="${escapeHtml(name)}" aria-label="Copy name ${escapeHtml(name)}">Copy name</button>
      </li>`,
    )
    .join('');

  for (const button of els.list.querySelectorAll('.copy-name')) {
    button.addEventListener('click', async () => {
      const name = button.dataset.name || '';
      const ok = await copyText(name);
      showToast(ok ? `Copied ${name}` : `Copy ${name} from the dialog`);
    });
  }
}

function generateNewBatch() {
  state.seed = randomInt(0x100000000);
  writeUrl();
  renderNames();
  announce(`Generated 10 new names with seed ${state.seed}.`);
}

async function copyAllNames() {
  const text = state.names.join('\n');
  const ok = await copyText(text);
  showToast(ok ? 'Copied 10 names' : 'Copy the names from the dialog');
}

async function init() {
  const parsed = parseSeed();
  if (parsed === null) {
    state.seed = randomInt(0x100000000);
    writeUrl();
  } else {
    state.seed = parsed;
    writeUrl();
  }
  renderNames();

  els.generate.addEventListener('click', generateNewBatch);
  els.copyAll.addEventListener('click', copyAllNames);
  els.copyLink.addEventListener('click', copyLinkWithToast);
}

init();
