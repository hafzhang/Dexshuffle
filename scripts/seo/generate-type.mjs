// 生成 18 个属性列表页：/pokemon/type/{type}/。

import { TYPE_META, TYPE_ORDER } from '../../site/assets/content.js';
import { createPage } from './page-registry.mjs';
import { SEO_POLICY } from './index-policy.mjs';
import { TYPE_SEO_CONTENT } from './type-content.mjs';
import {
  GEN_REGIONS,
  POKEDEX_PATH,
  defenseRowsHtml,
  escapeHtml,
  formatNumber,
  genPath,
  heroHtml,
  pokemonPath,
  relationRowsHtml,
  typeBadge,
  typeName,
  typePath,
} from './html-utils.mjs';

function comboList(entries) {
  const combos = new Map();
  for (const entry of entries) {
    if (entry.types.length !== 2) continue;
    const pair = [...entry.types].sort();
    const key = pair.join('|');
    if (!combos.has(key)) combos.set(key, { types: pair, count: 0 });
    combos.get(key).count += 1;
  }
  return [...combos.values()].sort((a, b) => b.count - a.count || a.types.join('|').localeCompare(b.types.join('|')));
}

function typeBody({ type, entries, allEntries, chart }) {
  const meta = TYPE_META[type];
  const content = TYPE_SEO_CONTENT[type] || {
    intro: `${meta.name}-type Pokémon are part of the 18-type Pokémon system and appear across multiple generations.`,
  };
  const genCounts = new Map();
  for (const entry of entries) genCounts.set(entry.gen, (genCounts.get(entry.gen) || 0) + 1);
  const gens = [...genCounts.entries()].sort((a, b) => a[0] - b[0]);
  const combos = comboList(entries);
  const rare = entries.filter((entry) => entry.legendary || entry.mythical);
  const dual = entries.filter((entry) => entry.types.length === 2).length;
  const otherTypes = TYPE_ORDER.filter((value) => value !== type);

  const rows = entries
    .map(
      (entry) => `
        <tr>
          <td class="col-no">${escapeHtml(entry.dexNumber)}</td>
          <td class="col-name"><a href="${pokemonPath(entry)}">${escapeHtml(entry.name)}</a></td>
          <td><div class="type-row">${entry.types.map((value) => typeBadge(value, { link: true })).join('')}</div></td>
          <td class="col-gen"><a href="${genPath(entry.gen)}">Gen ${entry.gen}</a></td>
          <td class="col-total">${entry.stats.total}</td>
        </tr>`,
    )
    .join('');

  return `
  ${heroHtml({
    eyebrow: `${meta.name} type · ${formatNumber(entries.length)} species · ${gens.length} generations`,
    title: `${meta.name} Type Pokémon`,
    lead: `Explore all ${formatNumber(entries.length)} ${meta.name}-type Pokémon across the National Pokédex. See generation counts, dual-type combinations and links to every species.`,
    points: [
      `${formatNumber(entries.length)} species`,
      `${formatNumber(dual)} dual-type`,
      `${formatNumber(rare.length)} Legendary / Mythical`,
      `${gens.length} generations`,
    ],
  })}
  <section class="section" aria-labelledby="type-list-heading">
    <div class="container">
      <div class="summary-grid">
        <div class="summary-card"><strong>${formatNumber(entries.length)}</strong><span>${meta.name}-type species</span></div>
        <div class="summary-card"><strong>${formatNumber(dual)}</strong><span>Dual-type species</span></div>
        <div class="summary-card"><strong>${formatNumber(rare.length)}</strong><span>Legendary / Mythical</span></div>
        <div class="summary-card"><strong>${gens.length}</strong><span>Generations represented</span></div>
      </div>
      <div class="panel detail-panel">
        <h2>${meta.name}-type overview</h2>
        <p>${escapeHtml(content.intro)}</p>
        <p>Across the current dataset, ${formatNumber(entries.length)} of the ${formatNumber(allEntries.length)} species have the ${meta.name} type, including ${formatNumber(dual)} dual-type Pokémon. Use the breakdowns below to browse by generation or type pairing, or open the full <a href="${POKEDEX_PATH}">Pokédex</a>.</p>
      </div>
      <div class="detail-layout">
        <section class="panel detail-panel" aria-labelledby="type-attack-heading">
          <h2 id="type-attack-heading">Attacking with ${meta.name} moves</h2>
          <p>Effectiveness of ${meta.name}-type attacks against each defending type, generated from the same damage-relation data used by the tools.</p>
          ${relationRowsHtml(chart, type)}
        </section>
        <section class="panel detail-panel" aria-labelledby="type-defend-heading">
          <h2 id="type-defend-heading">Defending as a ${meta.name} type</h2>
          <p>How a single ${meta.name} type takes damage. Dual-type Pokémon multiply these values, so their weaknesses can differ from the list below.</p>
          ${defenseRowsHtml(chart, type)}
        </section>
      </div>
      <div class="section-head">
        <h2 id="type-gen-heading">${meta.name}-type Pokémon by generation</h2>
        <p>Each link opens the generation list for that region.</p>
      </div>
      <ul class="chip-list" aria-labelledby="type-gen-heading">
        ${gens
          .map(
            ([gen, count]) =>
              `<li><a class="chip-link" href="${genPath(gen)}"><span>Gen ${gen} — ${GEN_REGIONS[gen]}</span><strong>${formatNumber(count)}</strong></a></li>`,
          )
          .join('')}
      </ul>
      <div class="section-head">
        <h2 id="type-combo-heading">${meta.name}-type combinations</h2>
        <p>Dual-type pairings that include ${meta.name}, ordered by species count.</p>
      </div>
      ${
        combos.length
          ? `<ul class="chip-list combo-list" aria-labelledby="type-combo-heading">
              ${combos
                .map(
                  (combo) => `<li class="combo-item">${combo.types
                    .map((value) => typeBadge(value, { link: true }))
                    .join('<span class="combo-sep">/</span>')}<strong>${formatNumber(combo.count)}</strong></li>`,
                )
                .join('')}
            </ul>`
          : `<p class="muted">No dual-type ${meta.name} Pokémon appear in the current dataset.</p>`
      }
      <div class="section-head">
        <h2 id="type-rare-heading">Legendary and Mythical ${meta.name}-type Pokémon</h2>
        <p>${rare.length ? `${formatNumber(rare.length)} species in the current dataset carry a Legendary or Mythical classification.` : 'None in the current dataset carry a Legendary or Mythical classification.'}</p>
      </div>
      ${
        rare.length
          ? `<ul class="chip-list" aria-labelledby="type-rare-heading">
              ${rare
                .map(
                  (entry) =>
                    `<li><a class="chip-link" href="${pokemonPath(entry)}"><span>${escapeHtml(entry.name)}</span><strong>${entry.legendary ? 'Legendary' : 'Mythical'}</strong></a></li>`,
                )
                .join('')}
            </ul>`
          : ''
      }
      <div class="section-head">
        <h2 id="type-list-heading">All ${meta.name}-type Pokémon</h2>
        <p>One row per species, including dual-type Pokémon. Select a name for stats, abilities and evolution details.</p>
      </div>
      <div class="table-wrap">
        <table class="roster-table">
          <caption>All ${formatNumber(entries.length)} ${meta.name}-type Pokémon with number, name, types, generation and base stat total</caption>
          <thead>
            <tr>
              <th scope="col" class="col-no">No.</th>
              <th scope="col">Pokémon</th>
              <th scope="col">Type(s)</th>
              <th scope="col" class="col-gen">Gen</th>
              <th scope="col" class="col-total">Total</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <nav class="pager" aria-label="Other types">
        <span class="pager-label">Other types</span>
        <div class="pager-links">
          ${otherTypes
            .map((value) => `<a href="${typePath(value)}">${escapeHtml(typeName(value))}</a>`)
            .join('')}
        </div>
      </nav>
    </div>
  </section>`;
}

export function generateTypePages(pokemon, chart) {
  const policy = SEO_POLICY.pokemonType;
  if (!policy?.enabled) return [];

  return TYPE_ORDER.map((type) => {
    const meta = TYPE_META[type];
    const entries = pokemon.filter((entry) => entry.types.includes(type)).sort((a, b) => a.id - b.id);
    if (!entries.length) return null;

    return createPage({
      type: 'pokemon-type',
      path: typePath(type),
      slug: `pokemon/type/${type}`,
      title: `${meta.name} Type Pokémon List – ${entries.length} Species | DexShuffle`,
      description: `Explore ${entries.length} ${meta.name}-type Pokémon across all generations. See generation counts, dual-type combinations and base stats, with links to each Pokémon.`,
      h1: `${meta.name} Type Pokémon`,
      breadcrumbs: [
        { name: 'Pokédex', path: POKEDEX_PATH },
        { name: `${meta.name} Type`, path: typePath(type) },
      ],
      body: typeBody({ type, entries, allEntries: pokemon, chart }),
      indexable: Boolean(policy.indexable),
      script: null,
      ogImage: '/og/home.png',
      activeKey: 'pokedex',
      data: { type, count: entries.length },
    });
  }).filter(Boolean);
}
