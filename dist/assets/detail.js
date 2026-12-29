// 详情页交互：把当前 Pokémon 加入/移出本地收藏，并同步按钮状态。

import { escapeHtml, showToast } from './shared.js';
import { isCollected, toggleCollection } from './storage.js';
import { trackCollected } from './analytics.js';

const body = document.body;
const id = Number(body.dataset.pokemonId);
const name = body.dataset.pokemonName || 'This Pokémon';
const gen = Number(body.dataset.pokemonGen) || null;
const types = (body.dataset.pokemonTypes || '').split(',').filter(Boolean);

const normalButton = document.getElementById('detail-collect');
const shinyButton = document.getElementById('detail-collect-shiny');

function sync(button, shiny) {
  if (!button) return;
  const owned = isCollected(id, shiny);
  button.classList.toggle('is-collected', owned);
  button.textContent = owned
    ? shiny
      ? 'Shiny collected ✓'
      : 'In Collection ✓'
    : shiny
      ? 'Add shiny'
      : 'Add to Collection';
  button.setAttribute('aria-pressed', owned ? 'true' : 'false');
}

function bind(button, shiny) {
  if (!button || !Number.isInteger(id)) return;
  sync(button, shiny);
  button.addEventListener('click', () => {
    const added = toggleCollection(id, shiny);
    trackCollected({ pokemon: { id, name, gen, types }, shiny, removed: !added });
    showToast(
      added
        ? `${name}${shiny ? ' (shiny)' : ''} added to your collection`
        : `${name}${shiny ? ' (shiny)' : ''} removed from your collection`,
    );
    sync(button, shiny);
  });
}

bind(normalButton, false);
bind(shinyButton, true);

if (!Number.isInteger(id) && normalButton) {
  normalButton.disabled = true;
  shinyButton.disabled = true;
}

// 保持 escaped 名称可用于无障碍提示
if (normalButton && name) normalButton.setAttribute('aria-label', `Add ${escapeHtml(name)} to your collection`);
