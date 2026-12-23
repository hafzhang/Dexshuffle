// 生成 1,025 个 Pokémon 详情页：/pokemon/{slug}/。

import { createPage } from './page-registry.mjs';
import { SEO_POLICY } from './index-policy.mjs';
import {
  GEN_REGIONS,
  POKEDEX_PATH,
  escapeHtml,
  formatNumber,
  genPath,
  pokemonCardHtml,
  pokemonPath,
  statRowsHtml,
  typeBadge,
  typeName,
  typePath,
} from './html-utils.mjs';

export function hasCompletePokemonData(entry) {
  return Boolean(
    entry &&
      entry.slug &&
      entry.name &&
      entry.dexNumber &&
      entry.gen &&
      Array.isArray(entry.types) &&
      entry.types.length &&
      entry.stats &&
      Number.isFinite(entry.stats.total) &&
      Array.isArray(entry.abilities) &&
      entry.abilities.length &&
      entry.flavorText &&
      entry.genus &&
      entry.sprite &&
      entry.shinySprite,
  );
}

function pokemonTitle(entry) {
  const candidates = [
    `${entry.name} Pokédex: Stats, Types & Abilities | DexShuffle`,
    `${entry.name} Pokédex, Stats & Types | DexShuffle`,
    `${entry.name} – Pokémon Stats & Types | DexShuffle`,
    `${entry.name} | DexShuffle`,
  ];
  return candidates.find((candidate) => candidate.length <= 65) || `${entry.name} | DexShuffle`;
}

function articleFor(word) {
  return /^[aeiou]/i.test(word) ? 'an' : 'a';
}

function pokemonDescription(entry) {
  const types = entry.types.map(typeName).join('/');
  const typePhrase = `${articleFor(typeName(entry.types[0]))} ${types}-type`;
  const region = GEN_REGIONS[entry.gen];
  const full = `${entry.name} is ${typePhrase} Pokémon from Generation ${entry.gen} (${region}), National Pokédex ${entry.dexNumber}. View base stats, abilities, evolution chain and related Pokémon.`;
  if (full.length <= 160) return full;
  return `${entry.name} is ${typePhrase} Pokémon (#${entry.dexNumber}, Gen ${entry.gen} ${region}). View base stats, abilities, evolution chain and related Pokémon.`;
}

function statusLabel(entry) {
  if (entry.legendary) return 'Legendary';
  if (entry.mythical) return 'Mythical';
  if (entry.baby) return 'Baby';
  return 'Standard';
}

function detailBody({ entry, chain, related, prev, next, totalSpecies }) {
  const region = GEN_REGIONS[entry.gen];
  const types = entry.types.map(typeName).join(' / ');
  const typePhrase = `${articleFor(typeName(entry.types[0]))} ${types}-type`;
  const primaryType = entry.types[0];
  const abilities = entry.abilities
    .map(
      (ability) =>
        `<li><span class="ability-name">${escapeHtml(ability.name)}</span>${ability.hidden ? '<span class="ability-tag">Hidden ability</span>' : ''}</li>`,
    )
    .join('');
  const abilityNames = entry.abilities.map((ability) => ability.name).join(', ');
  const forms = entry.forms || [];
  const extraForms = forms.filter((form) => !form.isDefault);
  const chainNames = chain.map((member) => member.name);
  const familyText =
    chain.length > 1
      ? `Its evolution family includes ${chainNames.join(', ')}.`
      : 'It does not belong to a multi-stage evolution family in the current dataset.';
  const specialText = entry.legendary
    ? 'It is classified as a Legendary Pokémon.'
    : entry.mythical
      ? 'It is classified as a Mythical Pokémon.'
      : entry.baby
        ? 'It is classified as a Baby Pokémon.'
        : '';

  const overview = `
    <p>${escapeHtml(entry.name)} is ${escapeHtml(typePhrase)} Pokémon introduced in Generation ${entry.gen} (${escapeHtml(region)}). It is classified as the ${escapeHtml(entry.genus)} and has a base stat total of ${entry.stats.total}.</p>
    <p>It stands ${escapeHtml(entry.heightM)} m tall and weighs ${escapeHtml(entry.weightKg)} kg. Its ${entry.abilities.length === 1 ? 'ability is' : 'abilities are'} ${escapeHtml(abilityNames)}. ${escapeHtml(familyText)} ${escapeHtml(specialText)}</p>
    <p>In the DexShuffle dataset, ${escapeHtml(entry.name)} is one of ${formatNumber(totalSpecies)} species. Use the links below to open its generation, its types, or the complete Pokédex.</p>`;

  const chainHtml =
    chain.length > 1
      ? `<ol class="evolution-chain">
          ${chain
            .map(
              (member) => `
            <li>
              <a href="${pokemonPath(member)}"${member.id === entry.id ? ' aria-current="page" class="is-current"' : ''}>
                <img src="${escapeHtml(member.sprite)}" alt="${escapeHtml(member.name)} official artwork" width="72" height="72" loading="lazy" decoding="async">
                <span>${escapeHtml(member.name)}</span>
              </a>
            </li>`,
            )
            .join('')}
        </ol>`
      : `<p class="muted">No other evolution family members appear in the current dataset.</p>`;

  const formsHtml = extraForms.length
    ? `<div class="form-chips">${forms
        .map((form) => `<span class="form-chip">${escapeHtml(form.name)}${form.isDefault ? ' (default)' : ''}</span>`)
        .join('')}</div>`
    : '<p class="muted">No alternate forms are listed for this species in the current dataset.</p>';

  const relatedHtml = related.length
    ? `<div class="pokemon-grid">${related.map((member) => pokemonCardHtml(member)).join('')}</div>`
    : '<p class="muted">No related Pokémon found in the current dataset.</p>';

  const pagerHtml = `
    ${prev ? `<a class="pager-link" href="${pokemonPath(prev)}" rel="prev">← ${escapeHtml(prev.dexNumber)} ${escapeHtml(prev.name)}</a>` : '<span></span>'}
    ${next ? `<a class="pager-link" href="${pokemonPath(next)}" rel="next">${escapeHtml(next.dexNumber)} ${escapeHtml(next.name)} →</a>` : '<span></span>'}`;

  return `
  <article class="pokemon-detail">
    <section class="pokemon-hero">
      <div class="container pokemon-hero-grid">
        <figure class="pokemon-artwork">
          <img src="${escapeHtml(entry.sprite)}" alt="${escapeHtml(entry.name)} official artwork" width="475" height="475" fetchpriority="high" decoding="async">
        </figure>
        <div class="pokemon-hero-info">
          <span class="eyebrow">National Pokédex ${escapeHtml(entry.dexNumber)} · Generation ${entry.gen} · ${escapeHtml(region)}</span>
          <h1>${escapeHtml(entry.name)}</h1>
          <div class="type-row">${entry.types.map((type) => typeBadge(type, { link: true })).join('')}</div>
          <p class="pokemon-genus">${escapeHtml(entry.genus)}</p>
          <p class="pokemon-flavor">${escapeHtml(entry.flavorText)}</p>
          <dl class="pokemon-facts">
            <div><dt>Height</dt><dd>${escapeHtml(entry.heightM)} m</dd></div>
            <div><dt>Weight</dt><dd>${escapeHtml(entry.weightKg)} kg</dd></div>
            <div><dt>Base stat total</dt><dd>${entry.stats.total}</dd></div>
            <div><dt>Category</dt><dd>${statusLabel(entry)}</dd></div>
          </dl>
          <div class="result-actions">
            <a class="button button-primary" href="/?gen=${entry.gen}&type=${escapeHtml(primaryType)}&r=${entry.id}">Generate this Pokémon</a>
            <a class="button button-secondary" href="/pokemon-generator/?gen=${entry.gen}&type=${escapeHtml(primaryType)}">Filter in Generator</a>
          </div>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="container detail-layout">
        <div class="detail-main">
          <section class="panel detail-panel" aria-labelledby="overview-heading">
            <h2 id="overview-heading">Overview</h2>
            ${overview}
          </section>
          <section class="panel detail-panel" aria-labelledby="stats-heading">
            <h2 id="stats-heading">Base stats</h2>
            <div class="stats-grid detail-stats" aria-label="Base stats">${statRowsHtml(entry.stats)}</div>
          </section>
          <section class="panel detail-panel" aria-labelledby="abilities-heading">
            <h2 id="abilities-heading">Abilities</h2>
            <ul class="ability-list">${abilities}</ul>
          </section>
          <section class="panel detail-panel" aria-labelledby="forms-heading">
            <h2 id="forms-heading">Forms</h2>
            ${formsHtml}
          </section>
        </div>
        <aside class="detail-side">
          <section class="panel detail-panel" aria-labelledby="shiny-heading">
            <h2 id="shiny-heading">Shiny artwork</h2>
            <img class="shiny-artwork" src="${escapeHtml(entry.shinySprite)}" alt="${escapeHtml(entry.name)} shiny official artwork" width="475" height="475" loading="lazy" decoding="async">
          </section>
          <section class="panel detail-panel" aria-labelledby="evolution-heading">
            <h2 id="evolution-heading">Evolution chain</h2>
            ${chainHtml}
          </section>
          <section class="panel detail-panel" aria-labelledby="explore-heading">
            <h2 id="explore-heading">Explore</h2>
            <ul class="detail-links">
              <li><a href="${genPath(entry.gen)}">Generation ${entry.gen} — ${escapeHtml(region)}</a></li>
              ${entry.types.map((type) => `<li><a href="${typePath(type)}">${escapeHtml(typeName(type))} type Pokémon</a></li>`).join('')}
              <li><a href="${POKEDEX_PATH}">All ${formatNumber(totalSpecies)} Pokémon</a></li>
            </ul>
          </section>
        </aside>
      </div>
    </section>
    <section class="section" aria-labelledby="related-heading">
      <div class="container">
        <div class="section-head">
          <h2 id="related-heading">Related Pokémon</h2>
          <p>Species that share a type or evolution family with ${escapeHtml(entry.name)}.</p>
        </div>
        ${relatedHtml}
      </div>
    </section>
    <nav class="container pager detail-pager" aria-label="Pokémon navigation">
      ${pagerHtml}
    </nav>
  </article>`;
}

export function generatePokemonDetailPages(pokemon) {
  const policy = SEO_POLICY.pokemon;
  if (!policy?.enabled) return [];

  const sorted = [...pokemon].sort((a, b) => a.id - b.id);
  const chains = new Map();
  const byType = new Map();
  for (const entry of sorted) {
    if (!chains.has(entry.evolutionChainId)) chains.set(entry.evolutionChainId, []);
    chains.get(entry.evolutionChainId).push(entry);
    for (const type of entry.types) {
      if (!byType.has(type)) byType.set(type, []);
      byType.get(type).push(entry);
    }
  }

  const limit = Number.isInteger(policy.rolloutLimit) ? policy.rolloutLimit : sorted.length;
  return sorted.map((entry, index) => {
    const chain = (chains.get(entry.evolutionChainId) || [entry])
      .slice()
      .sort((a, b) => a.evolutionStage - b.evolutionStage || a.id - b.id);
    const candidateMap = new Map();
    for (const type of entry.types) {
      for (const candidate of byType.get(type) || []) {
        if (candidate.id !== entry.id) candidateMap.set(candidate.id, candidate);
      }
    }
    const exactTypes = (candidate) =>
      candidate.types.length === entry.types.length && entry.types.every((type) => candidate.types.includes(type));
    const related = [...candidateMap.values()]
      .sort(
        (a, b) =>
          Number(exactTypes(b)) - Number(exactTypes(a)) ||
          Math.abs(a.id - entry.id) - Math.abs(b.id - entry.id),
      )
      .slice(0, 8);
    const prev = sorted[index - 1] || null;
    const next = sorted[index + 1] || null;
    const region = GEN_REGIONS[entry.gen];

    return createPage({
      type: 'pokemon',
      path: pokemonPath(entry),
      slug: `pokemon/${entry.slug}`,
      title: pokemonTitle(entry),
      description: pokemonDescription(entry),
      h1: entry.name,
      breadcrumbs: [
        { name: 'Pokédex', path: POKEDEX_PATH },
        { name: entry.name, path: pokemonPath(entry) },
      ],
      body: detailBody({
        entry,
        chain,
        related,
        prev,
        next,
        totalSpecies: sorted.length,
      }),
      indexable: Boolean(policy.indexable && index < limit && hasCompletePokemonData(entry)),
      script: null,
      ogImage: entry.sprite,
      ogImageWidth: 475,
      ogImageHeight: 475,
      activeKey: 'pokedex',
      data: entry,
    });
  });
}
