// 生成 9 个 Generation 列表页：/pokemon/generation/gen-{1..9}/。

import { createPage } from './page-registry.mjs';
import { SEO_POLICY } from './index-policy.mjs';
import {
  GEN_REGIONS,
  POKEDEX_PATH,
  escapeHtml,
  formatNumber,
  genPath,
  heroHtml,
  pokemonPath,
  typeBadge,
  typeName,
  typePath,
} from './html-utils.mjs';

function typeCounts(entries) {
  const counts = new Map();
  for (const entry of entries) {
    for (const type of entry.types) counts.set(type, (counts.get(type) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function generationBody({ gen, region, entries, allEntries }) {
  const counts = typeCounts(entries);
  const legendary = entries.filter((entry) => entry.legendary).length;
  const mythical = entries.filter((entry) => entry.mythical).length;
  const dual = entries.filter((entry) => entry.types.length === 2).length;
  const highest = [...entries].sort((a, b) => b.stats.total - a.stats.total || a.id - b.id)[0];
  const first = entries[0];
  const last = entries[entries.length - 1];
  const otherGens = Array.from({ length: 9 }, (_, index) => index + 1).filter((value) => value !== gen);

  const rows = entries
    .map(
      (entry) => `
        <tr>
          <td class="col-no">${escapeHtml(entry.dexNumber)}</td>
          <td class="col-name"><a href="${pokemonPath(entry)}">${escapeHtml(entry.name)}</a></td>
          <td><div class="type-row">${entry.types.map((type) => typeBadge(type, { link: true })).join('')}</div></td>
          <td class="col-total">${entry.stats.total}</td>
        </tr>`,
    )
    .join('');

  return `
  ${heroHtml({
    eyebrow: `Generation ${gen} · ${region} · ${formatNumber(entries.length)} species`,
    title: `Generation ${gen} Pokémon`,
    lead: `Browse every Pokémon introduced in Generation ${gen} (${region}), from ${first.name} to ${last.name}, with types, base stat totals and direct links to each detail page.`,
    points: [
      `${formatNumber(entries.length)} species`,
      `${first.dexNumber}–${last.dexNumber}`,
      `${dual} dual-type`,
      `${legendary + mythical} Legendary / Mythical`,
    ],
  })}
  <section class="section" aria-labelledby="gen-list-heading">
    <div class="container">
      <div class="summary-grid">
        <div class="summary-card"><strong>${formatNumber(entries.length)}</strong><span>Species</span></div>
        <div class="summary-card"><strong>${formatNumber(dual)}</strong><span>Dual-type species</span></div>
        <div class="summary-card"><strong>${formatNumber(legendary)}</strong><span>Legendary</span></div>
        <div class="summary-card"><strong>${formatNumber(mythical)}</strong><span>Mythical</span></div>
      </div>
      <div class="panel detail-panel">
        <h2>Generation ${gen} at a glance</h2>
        <p>Generation ${gen} covers ${region} and contains ${formatNumber(entries.length)} species, ${formatNumber(first.id)} through ${formatNumber(last.id)} in National Pokédex order. ${formatNumber(dual)} of them have two types, and ${formatNumber(legendary + mythical)} are Legendary or Mythical. The highest base stat total in this generation is ${escapeHtml(highest.name)} at ${highest.stats.total}.</p>
        <p>Use the type links below to open a type page, or jump to the full <a href="${POKEDEX_PATH}">Pokédex</a> to search and filter all ${formatNumber(allEntries.length)} species.</p>
      </div>
      <div class="section-head">
        <h2 id="gen-type-heading">Generation ${gen} type distribution</h2>
        <p>Counts include dual-type Pokémon on each of their types.</p>
      </div>
      <ul class="chip-list" aria-labelledby="gen-type-heading">
        ${counts
          .map(
            ([type, count]) =>
              `<li><a class="chip-link" href="${typePath(type)}">${typeBadge(type)}<span>${formatNumber(count)}</span></a></li>`,
          )
          .join('')}
      </ul>
      <div class="section-head">
        <h2 id="gen-list-heading">Generation ${gen} Pokémon list</h2>
        <p>One row per species; select a name to open its stats, abilities and evolution chain.</p>
      </div>
      <div class="table-wrap">
        <table class="roster-table">
          <caption>All ${formatNumber(entries.length)} Generation ${gen} Pokémon with number, name, types and base stat total</caption>
          <thead>
            <tr>
              <th scope="col" class="col-no">No.</th>
              <th scope="col">Pokémon</th>
              <th scope="col">Type(s)</th>
              <th scope="col" class="col-total">Total</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <nav class="pager" aria-label="Other generations">
        <span class="pager-label">Other generations</span>
        <div class="pager-links">
          ${otherGens
            .map((value) => `<a href="${genPath(value)}">Gen ${value} — ${GEN_REGIONS[value]}</a>`)
            .join('')}
        </div>
      </nav>
    </div>
  </section>`;
}

export function generateGenerationPages(pokemon) {
  const policy = SEO_POLICY.generation;
  if (!policy?.enabled) return [];

  const pages = [];
  for (let gen = 1; gen <= 9; gen += 1) {
    const entries = pokemon.filter((entry) => entry.gen === gen).sort((a, b) => a.id - b.id);
    if (!entries.length) continue;
    const region = GEN_REGIONS[gen];
    const first = entries[0];
    const last = entries[entries.length - 1];

    pages.push(
      createPage({
        type: 'generation',
        path: genPath(gen),
        slug: `pokemon/generation/gen-${gen}`,
        title: `Generation ${gen} Pokémon List – ${region} | DexShuffle`,
        description: `Browse all ${entries.length} Generation ${gen} Pokémon from ${region} (${first.dexNumber}–${last.dexNumber}). See types, base stats and links to every Pokémon page.`,
        h1: `Generation ${gen} Pokémon`,
        breadcrumbs: [
          { name: 'Pokédex', path: POKEDEX_PATH },
          { name: `Generation ${gen}`, path: genPath(gen) },
        ],
        body: generationBody({ gen, region, entries, allEntries: pokemon }),
        indexable: Boolean(policy.indexable),
        script: null,
        ogImage: '/og/home.png',
        activeKey: 'pokedex',
        data: { gen, region, count: entries.length },
      }),
    );
  }
  return pages;
}
