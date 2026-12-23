// Pokédex 页：对静态写入的 1,025 行进行搜索、世代与属性筛选。

import { formatNumber } from './shared.js';

const els = {
  search: document.getElementById('pokedex-search'),
  gen: document.getElementById('pokedex-gen'),
  type: document.getElementById('pokedex-type'),
  reset: document.getElementById('pokedex-reset'),
  count: document.getElementById('pokedex-count'),
};

const rows = [...document.querySelectorAll('tr[data-pokemon-row]')];
const tbodies = [...document.querySelectorAll('tbody[data-gen-body]')];
const total = rows.length;

function applyFilters() {
  const query = els.search.value.trim().toLowerCase();
  const gen = els.gen.value;
  const type = els.type.value;
  let visible = 0;

  for (const row of rows) {
    const matchesQuery = !query || row.dataset.search.includes(query);
    const matchesGen = gen === 'all' || row.dataset.gen === gen;
    const matchesType = type === 'all' || row.dataset.types.split(' ').includes(type);
    const match = matchesQuery && matchesGen && matchesType;
    row.hidden = !match;
    if (match) visible += 1;
  }

  for (const tbody of tbodies) {
    const anyVisible = [...tbody.querySelectorAll('tr[data-pokemon-row]')].some((row) => !row.hidden);
    const marker = tbody.querySelector('.gen-row-marker');
    if (marker) marker.hidden = !anyVisible;
    tbody.hidden = !anyVisible;
  }

  els.count.textContent = `Showing ${formatNumber(visible)} of ${formatNumber(total)} Pokémon`;
}

function resetFilters() {
  els.search.value = '';
  els.gen.value = 'all';
  els.type.value = 'all';
  applyFilters();
  els.search.focus();
}

els.search.addEventListener('input', applyFilters);
els.gen.addEventListener('change', applyFilters);
els.type.addEventListener('change', applyFilters);
els.reset.addEventListener('click', resetFilters);
applyFilters();
