// 生成完整 Pokédex 页面：/pokedex/，静态写入 1,025 行，前端 pokedex.js 负责筛选。

import { TYPE_META, TYPE_ORDER } from '../../site/assets/content.js';
import { createPage } from './page-registry.mjs';
import { SEO_POLICY } from './index-policy.mjs';
import {
  GEN_REGIONS,
  escapeHtml,
  formatNumber,
  genPath,
  heroHtml,
  pokemonPath,
  typeBadge,
  typeName,
  typePath,
} from './html-utils.mjs';

function pokedexBody(pokemon) {
  const byGen = new Map();
  for (const entry of pokemon) {
    if (!byGen.has(entry.gen)) byGen.set(entry.gen, []);
    byGen.get(entry.gen).push(entry);
  }

  const tbodies = [];
  for (let gen = 1; gen <= 9; gen += 1) {
    const entries = (byGen.get(gen) || []).sort((a, b) => a.id - b.id);
    const rows = entries
      .map(
        (entry) => `
        <tr id="pokemon-${entry.id}" data-pokemon-row data-id="${entry.id}" data-gen="${entry.gen}" data-types="${escapeHtml(entry.types.join(' '))}" data-search="${escapeHtml(`${entry.name} ${entry.dexNumber} ${entry.id}`.toLowerCase())}">
          <td class="col-no">${escapeHtml(entry.dexNumber)}</td>
          <td class="col-name"><a href="${pokemonPath(entry)}">${escapeHtml(entry.name)}</a></td>
          <td><div class="type-row">${entry.types.map((type) => typeBadge(type, { link: true })).join('')}</div></td>
          <td class="col-gen"><a href="${genPath(entry.gen)}">Gen ${entry.gen}</a></td>
        </tr>`,
      )
      .join('');
    tbodies.push(`
      <tbody data-gen-body="${gen}">
        <tr id="gen-${gen}" class="gen-row-marker"><td colspan="4">Generation ${gen} — ${GEN_REGIONS[gen]} (${entries.length})</td></tr>
        ${rows}
      </tbody>`);
  }

  const genLinks = Array.from({ length: 9 }, (_, index) => {
    const gen = index + 1;
    return `<a href="${genPath(gen)}">Gen ${gen} — ${GEN_REGIONS[gen]} (${formatNumber(manifestCount(pokemon, gen))})</a>`;
  }).join('');

  return `
  ${heroHtml({
    eyebrow: 'National Pokédex · 1,025 species · Gen 1–9',
    title: 'Pokémon Pokédex',
    lead: 'Search and filter all 1,025 Pokémon by name, generation and type. Every name links to a full detail page with base stats, abilities and evolution chain.',
    points: ['1,025 species', 'Search by name or number', 'Generation filter', 'Type filter'],
  })}
  <section class="section" aria-labelledby="pokedex-heading">
    <div class="container">
      <div class="section-head">
        <h2 id="pokedex-heading">All 1,025 Pokémon (Gen 1–9)</h2>
        <p>This is the complete National Dex list used by the DexShuffle tools: one row per species, with alternate forms kept as text on result cards. Use the filters below to narrow the list, or open a generation or type page for a curated view.</p>
      </div>
      <div class="panel pokedex-controls">
        <div class="roster-search-wrap">
          <label class="sr-only" for="pokedex-search">Search Pokémon by name or number</label>
          <input class="search-input" id="pokedex-search" type="search" placeholder="Search by name or number (e.g. Pikachu, #0025)" autocomplete="off">
        </div>
        <div class="field">
          <label class="field-label" for="pokedex-gen">Generation</label>
          <select id="pokedex-gen">
            <option value="all">All generations (${formatNumber(pokemon.length)})</option>
            ${Array.from({ length: 9 }, (_, index) => {
              const gen = index + 1;
              return `<option value="${gen}">Gen ${gen} — ${GEN_REGIONS[gen]} (${formatNumber(manifestCount(pokemon, gen))})</option>`;
            }).join('')}
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="pokedex-type">Type</label>
          <select id="pokedex-type">
            <option value="all">All types (${TYPE_ORDER.length})</option>
            ${TYPE_ORDER.map((type) => `<option value="${type}">${escapeHtml(typeName(type))}</option>`).join('')}
          </select>
        </div>
        <button type="button" class="button button-secondary" id="pokedex-reset">Reset filters</button>
      </div>
      <p class="roster-count" id="pokedex-count" aria-live="polite">Showing ${formatNumber(pokemon.length)} of ${formatNumber(pokemon.length)} Pokémon</p>
      <div class="table-wrap">
        <table class="roster-table">
          <caption>Complete National Dex list with number, name, type and generation</caption>
          <thead>
            <tr>
              <th scope="col" class="col-no">No.</th>
              <th scope="col">Name</th>
              <th scope="col">Type(s)</th>
              <th scope="col" class="col-gen">Gen</th>
            </tr>
          </thead>
          ${tbodies.join('')}
        </table>
      </div>
      <nav class="pager" aria-label="Generation pages">
        <span class="pager-label">Browse by generation</span>
        <div class="pager-links">${genLinks}</div>
      </nav>
      <nav class="pager" aria-label="Type pages">
        <span class="pager-label">Browse by type</span>
        <div class="pager-links">
          ${TYPE_ORDER.map((type) => `<a href="${typePath(type)}">${escapeHtml(TYPE_META[type].name)}</a>`).join('')}
        </div>
      </nav>
    </div>
  </section>`;
}

function manifestCount(pokemon, gen) {
  return pokemon.filter((entry) => entry.gen === gen).length;
}

export function generatePokedexPages(pokemon) {
  const policy = SEO_POLICY.pokedex;
  if (!policy?.enabled) return [];
  return [
    createPage({
      type: 'pokedex',
      path: '/pokedex/',
      slug: 'pokedex',
      title: 'Pokémon Pokédex – All 1,025 Pokémon (Gen 1–9) | DexShuffle',
      description: 'Search and filter all 1,025 Pokémon by name, generation and type. Open any species for base stats, abilities, evolution chain and related Pokémon.',
      h1: 'Pokémon Pokédex',
      breadcrumbs: [{ name: 'Pokédex', path: '/pokedex/' }],
      body: pokedexBody(pokemon),
      indexable: Boolean(policy.indexable),
      script: 'pokedex.js',
      ogImage: '/og/home.png',
      activeKey: 'pokedex',
      data: { count: pokemon.length },
    }),
  ];
}
