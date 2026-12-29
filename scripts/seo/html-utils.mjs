// 构建期共享 HTML 工具：转义、属性徽章、路径与基础组件。

import { TYPE_META, TYPE_ORDER } from '../../site/assets/content.js';

export const GEN_REGIONS = {
  1: 'Kanto',
  2: 'Johto',
  3: 'Hoenn',
  4: 'Sinnoh',
  5: 'Unova',
  6: 'Kalos',
  7: 'Alola',
  8: 'Galar',
  9: 'Paldea',
};

export const POKEDEX_PATH = '/pokedex/';

export const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

export const formatNumber = (value) => Number(value).toLocaleString('en-US');

export const typeName = (type) => TYPE_META[type]?.name || type;

export const pokemonPath = (entry) => `/pokemon/${entry.slug}/`;
export const genPath = (gen) => `/pokemon/generation/gen-${gen}/`;
export const typePath = (type) => `/pokemon/type/${type}/`;

export function typeBadge(type, { link = false } = {}) {
  const name = typeName(type);
  const className = `type-badge type-${escapeHtml(type)}`;
  if (link) {
    return `<a class="${className}" href="${typePath(type)}">${escapeHtml(name)}</a>`;
  }
  return `<span class="${className}">${escapeHtml(name)}</span>`;
}

export function heroHtml({ eyebrow, title, lead, points = [], actions = '' }) {
  return `
  <section class="hero">
    <div class="container">
      <span class="eyebrow">${escapeHtml(eyebrow)}</span>
      <h1>${escapeHtml(title)}</h1>
      <p class="lead">${escapeHtml(lead)}</p>
      <ul class="hero-points">
        ${points.map((point) => `<li>${escapeHtml(point)}</li>`).join('')}
      </ul>
      ${actions}
    </div>
  </section>`;
}

export function statRowsHtml(stats) {
  const keys = ['hp', 'attack', 'defense', 'specialAttack', 'specialDefense', 'speed'];
  const labels = {
    hp: 'HP',
    attack: 'Attack',
    defense: 'Defense',
    specialAttack: 'Sp. Atk',
    specialDefense: 'Sp. Def',
    speed: 'Speed',
  };
  const rows = keys
    .map((key) => {
      const value = stats[key];
      const width = Math.max(3, Math.min(100, (value / 255) * 100));
      return `
        <div class="stat-row">
          <span class="stat-label">${labels[key]}</span>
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

export function pokemonCardHtml(entry, { eager = false } = {}) {
  return `
    <a class="pokemon-card" href="${pokemonPath(entry)}">
      <img src="${escapeHtml(entry.sprite)}" alt="${escapeHtml(entry.name)} official artwork" width="475" height="475" loading="${eager ? 'eager' : 'lazy'}" decoding="async">
      <span class="pokemon-card-no">${escapeHtml(entry.dexNumber)}</span>
      <h3>${escapeHtml(entry.name)}</h3>
      <div class="type-row">${entry.types.map((type) => typeBadge(type)).join('')}</div>
    </a>`;
}

// 由 types.json 的 damageRelations 计算防守倍率，避免手写属性克制表。
export function defensiveMultipliers(types, chart) {
  const result = new Map();
  for (const attack of TYPE_ORDER) {
    let multiplier = 1;
    for (const defend of types) {
      const relations = chart[defend]?.damageRelations;
      if (!relations) continue;
      if (relations.noDamageFrom.includes(attack)) multiplier *= 0;
      else if (relations.halfDamageFrom.includes(attack)) multiplier *= 0.5;
      else if (relations.doubleDamageFrom.includes(attack)) multiplier *= 2;
    }
    result.set(attack, multiplier);
  }
  return result;
}

export function groupByMultiplier(multipliers) {
  const groups = new Map([
    [4, []],
    [2, []],
    [1, []],
    [0.5, []],
    [0.25, []],
    [0, []],
  ]);
  for (const [type, value] of multipliers) {
    const key = groups.has(value) ? value : 1;
    groups.get(key).push(type);
  }
  return groups;
}

const MULTIPLIER_LABELS = {
  4: '4× damage',
  2: '2× weak',
  1: '1× neutral',
  0.5: '0.5× resist',
  0.25: '0.25× resist',
  0: '0× immune',
};

export function matchupHtml(multipliers, { neutral = false } = {}) {
  const groups = groupByMultiplier(multipliers);
  const order = neutral ? [4, 2, 1, 0.5, 0.25, 0] : [4, 2, 0.5, 0.25, 0];
  return `<ul class="matchup-list">
    ${order
      .filter((value) => groups.get(value)?.length)
      .map(
        (value) => `<li class="matchup-row">
          <span class="matchup-label">${MULTIPLIER_LABELS[value]}</span>
          <span class="type-row">${groups
            .get(value)
            .map((type) => typeBadge(type, { link: true }))
            .join('')}</span>
        </li>`,
      )
      .join('')}
  </ul>`;
}

function relationRow(label, list) {
  if (!list?.length) return '';
  return `<li class="matchup-row"><span class="matchup-label">${label}</span><span class="type-row">${list
    .map((value) => typeBadge(value, { link: true }))
    .join('')}</span></li>`;
}

export function relationRowsHtml(chart, type) {
  const relations = chart[type]?.damageRelations;
  if (!relations) return '';
  return `<ul class="matchup-list">
    ${relationRow('Strong against', relations.doubleDamageTo)}
    ${relationRow('Not very effective', relations.halfDamageTo)}
    ${relationRow('No effect on', relations.noDamageTo)}
  </ul>`;
}

export function defenseRowsHtml(chart, type) {
  const relations = chart[type]?.damageRelations;
  if (!relations) return '';
  return `<ul class="matchup-list">
    ${relationRow('Weak to', relations.doubleDamageFrom)}
    ${relationRow('Resists', relations.halfDamageFrom)}
    ${relationRow('Immune to', relations.noDamageFrom)}
  </ul>`;
}

