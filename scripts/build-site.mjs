#!/usr/bin/env node
// 构建静态站点：工具页 + Pokédex + Generation/Type/Pokémon 详情页，生成 HTML、sitemap、robots，
// 并复制 data/images/assets 到 dist/。

import { access, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CHALLENGE,
  COLLECTION,
  FAQ_BY_PAGE,
  NAME_PREFIXES,
  NAME_ROOTS,
  PAGE_META,
  POKEDEX,
  SITE_NAME,
  SITE_ORIGIN,
  TOOLS,
  TYPE_META,
  TYPE_ORDER,
} from '../site/assets/content.js';
import { createPage } from './seo/page-registry.mjs';
import { generateGenerationPages } from './seo/generate-generation.mjs';
import { generateTypePages } from './seo/generate-type.mjs';
import { generatePokemonDetailPages } from './seo/generate-pokemon.mjs';
import { generatePokedexPages } from './seo/generate-pokedex.mjs';
import { generateSitemap } from './seo/generate-sitemap.mjs';
import { buildPageJsonLd, breadcrumbItems } from './seo/generate-jsonld.mjs';
import { validateSourceData } from './seo/validators/validate-data.mjs';
import { validatePageRegistry } from './seo/validators/validate-pages.mjs';
import { validateBuiltLinks } from './seo/validators/validate-links.mjs';
import { validateSeoOutput } from './seo/validators/validate-seo.mjs';
import {
  GEN_REGIONS,
  escapeHtml,
  formatNumber,
  genPath,
  heroHtml,
  pokemonCardHtml,
  pokemonPath,
  typeBadge,
  typeName,
  typePath,
} from './seo/html-utils.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const DATA_DIR = path.join(ROOT, 'data');
const PUBLIC_DIR = path.join(ROOT, 'public');
const SITE_ASSETS_DIR = path.join(ROOT, 'site', 'assets');
const ORIGIN = (process.env.SITE_ORIGIN || SITE_ORIGIN).replace(/\/$/, '');

let manifest = null;
let pokemon = null;

const minifyHtml = (html) => html.replace(/>\s+</g, '><').trim();

function formatUpdatedDate(isoDate) {
  const [year, month, day] = String(isoDate).split('-').map(Number);
  const date = new Date(Date.UTC(year, (month || 1) - 1, day || 1));
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function genOptionsHtml(selected = 'all', includeAll = true) {
  const counts = manifest.generationCounts;
  const options = [];
  if (includeAll) {
    options.push(`<option value="all">All generations (${formatNumber(manifest.counts.species)})</option>`);
  }
  for (let gen = 1; gen <= 9; gen += 1) {
    const value = String(gen);
    options.push(
      `<option value="${value}"${selected === value ? ' selected' : ''}>Gen ${gen} — ${GEN_REGIONS[gen]} (${counts[String(gen)]})</option>`,
    );
  }
  return options.join('');
}

function typePickerHtml(prefix) {
  return TYPE_ORDER.map((type) => {
    const name = TYPE_META[type].name;
    return `<label class="type-pill"><input type="checkbox" name="${prefix}-type" value="${type}"><span>${escapeHtml(name)}</span></label>`;
  }).join('');
}

function matchModeHtml(prefix) {
  return `
    <fieldset class="field" id="${prefix}-match-field" hidden>
      <legend class="field-label">Match mode</legend>
      <div class="segmented">
        <label><input type="radio" name="${prefix}-typemode" value="any" checked><span>Match any</span></label>
        <label><input type="radio" name="${prefix}-typemode" value="all"><span>Match both</span></label>
      </div>
    </fieldset>`;
}

function legendarySelectHtml(id) {
  return `
    <select id="${id}">
      <option value="any">Any</option>
      <option value="rare">Legendary &amp; Mythical only (94)</option>
      <option value="exclude">Exclude Legendary &amp; Mythical (931)</option>
    </select>`;
}

function faqHtml(faqs) {
  return `
    <div class="faq-list">
      ${faqs
        .map(
          (item, index) => `
        <article class="faq-item">
          <h3>${escapeHtml(item.q)}</h3>
          <p>${escapeHtml(item.a)}</p>
        </article>`,
        )
        .join('')}
    </div>`;
}

function navItems() {
  return {
    home: TOOLS[0],
    tools: TOOLS.slice(1),
    pokedex: POKEDEX,
    collection: COLLECTION,
    challenge: CHALLENGE,
  };
}

function headerHtml(activeKey) {
  const { home, tools, pokedex, collection, challenge } = navItems();
  const toolActive = tools.some((tool) => tool.key === activeKey);
  const link = (item, label = item.nav) =>
    `<li><a class="nav-link" href="${item.href}"${item.key === activeKey ? ' aria-current="page"' : ''}>${escapeHtml(label)}</a></li>`;
  return `
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="/" aria-label="${SITE_NAME} home">
        <span class="brand-mark" aria-hidden="true">⇄</span>
        <span>${SITE_NAME}</span>
      </a>
      <nav aria-label="Primary">
        <ul class="nav-list">
          ${link(home, 'Random')}
          <li class="nav-dropdown">
            <details${toolActive ? ' open' : ''}>
              <summary class="nav-link"${toolActive ? ' aria-current="true"' : ''}>Random Tools</summary>
              <ul class="nav-menu">
                ${tools
                  .map(
                    (tool) =>
                      `<li><a href="${tool.href}"${tool.key === activeKey ? ' aria-current="page"' : ''}>${escapeHtml(tool.name)}</a></li>`,
                  )
                  .join('')}
              </ul>
            </details>
          </li>
          ${link(pokedex)}
          ${link(collection)}
          ${link(challenge)}
        </ul>
      </nav>
    </div>
  </header>`;
}

function footerHtml() {
  const updatedLabel = formatUpdatedDate(manifest.dataUpdatedAt);
  return `
  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <h2>Tools</h2>
          <ul class="footer-links">
            ${TOOLS.map((tool) => `<li><a href="${tool.href}">${escapeHtml(tool.name)}</a></li>`).join('')}
            <li><a href="${COLLECTION.href}">${escapeHtml(COLLECTION.name)}</a></li>
            <li><a href="${CHALLENGE.href}">${escapeHtml(CHALLENGE.name)}</a></li>
          </ul>
        </div>
        <div>
          <h2>Explore</h2>
          <ul class="footer-links">
            <li><a href="${POKEDEX.href}">${escapeHtml(POKEDEX.name)}</a></li>
            ${Array.from({ length: 9 }, (_, index) => {
              const gen = index + 1;
              return `<li><a href="${genPath(gen)}">Generation ${gen} — ${GEN_REGIONS[gen]}</a></li>`;
            }).join('')}
          </ul>
        </div>
        <div>
          <h2>Data</h2>
          <p class="footer-note">Data updated <time datetime="${manifest.dataUpdatedAt}">${updatedLabel}</time>.</p>
          <p class="footer-note">Pokémon data via <a href="https://pokeapi.co/" rel="noopener noreferrer">PokeAPI</a>. Artwork is stored locally; the site makes no external API calls at runtime.</p>
        </div>
        <div>
          <h2>About</h2>
          <p class="footer-note">Unofficial fan tool, not affiliated with The Pokémon Company / Nintendo.</p>
          <p class="footer-note">All draws run in your browser. No signup, no account, no tracking scripts.</p>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getUTCFullYear()} ${SITE_NAME}. Fan-made and free to use.</span>
        <span>Built for fast, fair, shareable random picks.</span>
      </div>
    </div>
  </footer>`;
}

function moreToolsHtml(activeKey) {
  const tools = TOOLS.filter((tool) => tool.key !== activeKey);
  return `
  <section class="section" aria-labelledby="more-tools-heading">
    <div class="container">
      <div class="section-head">
        <h2 id="more-tools-heading">More Pokémon tools</h2>
        <p>Try another way to pick, spin, quiz or name.</p>
      </div>
      <div class="tools-grid">
        ${tools
          .map(
            (tool) => `
          <a class="tool-card" href="${tool.href}">
            <span class="tool-kicker">DexShuffle</span>
            <h3>${escapeHtml(tool.name)}</h3>
            <p>${escapeHtml(tool.short)}</p>
          </a>`,
          )
          .join('')}
      </div>
    </div>
  </section>`;
}

function faqSectionHtml(page) {
  if (!page.faqs?.length) return '';
  return `
  <section class="section" aria-labelledby="faq-heading">
    <div class="container">
      <div class="section-head">
        <h2 id="faq-heading">Frequently asked questions</h2>
        <p>Short answers about how this page works.</p>
      </div>
      ${faqHtml(page.faqs)}
    </div>
  </section>`;
}

function breadcrumbHtml(page) {
  if (page.path === '/') return '';
  const items = breadcrumbItems(page);
  if (items.length < 2) return '';
  return `
  <nav class="breadcrumb container" aria-label="Breadcrumb">
    <ol>
      ${items
        .map((item, index) => {
          const last = index === items.length - 1;
          return last
            ? `<li><span aria-current="page">${escapeHtml(item.name)}</span></li>`
            : `<li><a href="${escapeHtml(item.path)}">${escapeHtml(item.name)}</a></li>`;
        })
        .join('')}
    </ol>
  </nav>`;
}

function pageShell(page) {
  const canonical = `${ORIGIN}${page.path}`;
  const ogImage = page.ogImage
    ? /^https?:\/\//.test(page.ogImage)
      ? page.ogImage
      : `${ORIGIN}${page.ogImage}`
    : `${ORIGIN}/og/home.png`;
  const ldJson = buildPageJsonLd(page, ORIGIN);
  const scriptHtml = page.script
    ? `<script type="module" src="/assets/${escapeHtml(page.script)}"></script>`
    : '';
  const robotsMeta = page.indexable ? '' : '  <meta name="robots" content="noindex, follow">\n';
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(page.title)}</title>
  <meta name="description" content="${escapeHtml(page.description)}">
  <link rel="canonical" href="${escapeHtml(canonical)}">
${robotsMeta}  <meta name="theme-color" content="#4f46e5">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${SITE_NAME}">
  <meta property="og:title" content="${escapeHtml(page.title)}">
  <meta property="og:description" content="${escapeHtml(page.description)}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <meta property="og:image" content="${escapeHtml(ogImage)}">
  <meta property="og:image:width" content="${page.ogImageWidth || 1200}">
  <meta property="og:image:height" content="${page.ogImageHeight || 630}">
  <meta property="og:image:alt" content="${escapeHtml(`${page.ogTitle} — ${SITE_NAME}`)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(page.title)}">
  <meta name="twitter:description" content="${escapeHtml(page.description)}">
  <meta name="twitter:image" content="${escapeHtml(ogImage)}">
  <link rel="stylesheet" href="/assets/styles.css">
  ${ldJson
    .map(
      (item) =>
        `<script type="application/ld+json">${JSON.stringify(item).replaceAll('<', '\\u003c')}</script>`,
    )
    .join('\n  ')}
</head>
<body ${page.dataAttrs ? `${page.dataAttrs} ` : ''}data-page="${escapeHtml(page.activeKey)}">
  <a class="skip-link" href="#main">Skip to main content</a>
  ${headerHtml(page.activeKey)}
  <main id="main">
    ${breadcrumbHtml(page)}
    ${page.body}
    ${faqSectionHtml(page)}
  </main>
  ${footerHtml()}
  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  <div class="sr-only" id="announcer" aria-live="polite" aria-atomic="true"></div>
  ${scriptHtml}
</body>
</html>
`;
  return minifyHtml(html);
}

function homeBody(allPokemon) {
  const meta = PAGE_META.home;
  const byId = new Map(allPokemon.map((entry) => [entry.id, entry]));
  const popular = [25, 6, 1, 7, 133, 150, 94, 149, 448, 658, 778, 384]
    .map((id) => byId.get(id))
    .filter(Boolean);
  const genCounts = new Map();
  const typeCounts = new Map();
  for (const entry of allPokemon) {
    genCounts.set(entry.gen, (genCounts.get(entry.gen) || 0) + 1);
    for (const type of entry.types) typeCounts.set(type, (typeCounts.get(type) || 0) + 1);
  }
  return `
  ${heroHtml({
    eyebrow: 'Free · No signup · 1,025 species',
    title: meta.h1,
    lead: 'Discover a random Pokémon the moment the page loads. Reroll instantly, force a shiny, then collect and revisit every Pokémon you draw.',
    points: ['Instant result', 'Shiny random', 'Draw history', 'Local collection'],
    actions: `<p class="hero-cta"><a class="button button-secondary" href="${POKEDEX.href}">Browse all 1,025 Pokémon</a> <a class="button button-secondary" href="${COLLECTION.href}">My Collection</a></p>`,
  })}
  <section class="section" aria-labelledby="home-tool-heading">
    <div class="container">
      <div class="panel tool-panel">
        <h2 id="home-tool-heading" class="sr-only">Generate a random Pokémon</h2>
        <div class="home-generator">
          <div class="home-filters">
            <div class="field">
              <label class="field-label" for="home-gen">Generation</label>
              <select id="home-gen">${genOptionsHtml('all')}</select>
            </div>
            <fieldset class="field">
              <legend class="field-label">Type <span class="muted">up to 2</span></legend>
              <p class="field-help">Leave empty for any type. Pick two to switch between Match any and Match both.</p>
              <div class="type-picker" id="home-type-picker">${typePickerHtml('home')}</div>
            </fieldset>
            ${matchModeHtml('home')}
            <div class="field">
              <label class="field-label" for="home-legendary">Legendary</label>
              ${legendarySelectHtml('home-legendary')}
            </div>
            <p class="pool-note" id="home-pool-note">Loading Pokémon data…</p>
            <div class="toolbar" style="margin-top:14px">
              <button type="button" class="button button-primary" id="home-generate" disabled>Generate Pokémon</button>
              <button type="button" class="button button-secondary" id="home-reset">Reset filters</button>
            </div>
          </div>
          <div class="result-column">
            <div class="result-area" id="home-result" aria-live="polite">
              <div class="empty-state">
                <div class="empty-icon" aria-hidden="true">✦</div>
                <h3>Drawing your first Pokémon…</h3>
                <p>Your random Pokémon appears here as soon as the local data finishes loading.</p>
              </div>
            </div>
            <div class="draw-actions" id="home-actions" hidden>
              <div class="draw-actions-primary">
                <button type="button" class="button button-primary" id="home-again">Random again</button>
                <button type="button" class="button button-secondary" id="home-shiny-random">Shiny random</button>
                <button type="button" class="button button-secondary" id="home-collect">Add to Collection</button>
              </div>
              <div class="draw-actions-secondary">
                <button type="button" class="button button-ghost" id="home-prev">← Previous</button>
                <button type="button" class="button button-ghost" id="home-next">Next →</button>
                <button type="button" class="button button-ghost" id="home-copy-name">Copy name</button>
                <button type="button" class="button button-ghost" id="home-share">Share</button>
              </div>
              <p class="draw-stats" id="home-stats" aria-live="polite"></p>
            </div>
            <section class="draw-history" id="home-history" aria-label="Recent draws"></section>
          </div>
        </div>
      </div>
    </div>
  </section>
  <section class="section" aria-labelledby="how-home-heading">
    <div class="container">
      <div class="section-head">
        <h2 id="how-home-heading">How the random generator works</h2>
        <p>No signup, no hidden weighting, no external API calls after the page loads.</p>
      </div>
      <div class="how-grid">
        <article class="how-card">
          <span class="step">1</span>
          <h3>Pick your pool</h3>
          <p>Choose a generation, up to two types, and whether to include Legendary and Mythical Pokémon. The page filters the 1,025 species first, so every draw comes from an exact matching pool.</p>
        </article>
        <article class="how-card">
          <span class="step">2</span>
          <h3>Draw fairly</h3>
          <p>One species is chosen with <code>crypto.getRandomValues()</code> and rejection sampling. Every Pokémon in the pool has the same chance; alternate forms are listed as text and never change the odds.</p>
        </article>
        <article class="how-card">
          <span class="step">3</span>
          <h3>Share the result</h3>
          <p>Your filters and result ID are written into the URL. Copy the link to reopen the same filters and the same Pokémon, or press Pick again for a fresh uniform draw.</p>
        </article>
      </div>
    </div>
  </section>
  <section class="section" aria-labelledby="pokedex-banner-heading">
    <div class="container">
      <div class="pokedex-banner">
        <div>
          <span class="eyebrow">National Pokédex</span>
          <h2 id="pokedex-banner-heading">Browse all 1,025 Pokémon</h2>
          <p>Search the full list by name or number, filter by generation and type, and open any species for base stats, abilities, evolution chain and related Pokémon.</p>
        </div>
        <div class="pokedex-banner-actions">
          <a class="button button-primary" href="${POKEDEX.href}">Open the Pokédex</a>
          <a class="button button-secondary" href="/pokemon-generator/">Build a custom team</a>
        </div>
      </div>
    </div>
  </section>
  <section class="section" aria-labelledby="popular-heading">
    <div class="container">
      <div class="section-head">
        <h2 id="popular-heading">Popular Pokémon</h2>
        <p>Jump straight to a detail page for a few fan favorites from across the generations.</p>
      </div>
      <div class="pokemon-grid">
        ${popular.map((entry, index) => pokemonCardHtml(entry, { eager: index < 4 })).join('')}
      </div>
    </div>
  </section>
  <section class="section" aria-labelledby="gen-explore-heading">
    <div class="container">
      <div class="section-head">
        <h2 id="gen-explore-heading">Explore generations</h2>
        <p>Each generation page lists every species from that region with type breakdowns, base stat totals and links to detail pages.</p>
      </div>
      <div class="gen-grid">
        ${Array.from({ length: 9 }, (_, index) => {
          const gen = index + 1;
          return `<a class="explore-card gen-card" href="${genPath(gen)}">
            <span class="explore-kicker">Generation ${gen}</span>
            <h3>${GEN_REGIONS[gen]}</h3>
            <p>${formatNumber(genCounts.get(gen) || 0)} species</p>
          </a>`;
        }).join('')}
      </div>
    </div>
  </section>
  <section class="section" aria-labelledby="type-explore-heading">
    <div class="container">
      <div class="section-head">
        <h2 id="type-explore-heading">Explore types</h2>
        <p>Open a type page for generation counts, dual-type combinations and every matching Pokémon.</p>
      </div>
      <div class="type-explore-grid">
        ${TYPE_ORDER.map(
          (type) =>
            `<a class="type-explore-card" href="${typePath(type)}">${typeBadge(type)}<span>${formatNumber(typeCounts.get(type) || 0)} species</span></a>`,
        ).join('')}
      </div>
    </div>
  </section>
  ${moreToolsHtml('home')}`;
}

function wheelBody() {
  const meta = PAGE_META.wheel;
  return `
  ${heroHtml({
    eyebrow: '8–24 slots · Animated SVG · Fair odds',
    title: meta.h1,
    lead: 'Build a wheel from your favorite filters, then spin to let chance choose. Every segment covers the same angle.',
    points: ['8 / 12 / 16 / 24 slots', 'Unique entries', 'SVG wheel', 'Reduced-motion ready'],
  })}
  <section class="section" aria-labelledby="wheel-tool-heading">
    <div class="container">
      <div class="panel tool-panel">
        <h2 id="wheel-tool-heading" class="sr-only">Pokémon wheel spinner</h2>
        <div class="wheel-layout">
          <div class="wheel-controls">
            <fieldset class="field">
              <legend class="field-label">Segments</legend>
              <div class="segmented">
                <label><input type="radio" name="wheel-segments" value="8"><span>8</span></label>
                <label><input type="radio" name="wheel-segments" value="12" checked><span>12</span></label>
                <label><input type="radio" name="wheel-segments" value="16"><span>16</span></label>
                <label><input type="radio" name="wheel-segments" value="24"><span>24</span></label>
              </div>
            </fieldset>
            <div class="field">
              <label class="field-label" for="wheel-gen">Generation</label>
              <select id="wheel-gen">${genOptionsHtml('all')}</select>
            </div>
            <fieldset class="field">
              <legend class="field-label">Type <span class="muted">up to 2</span></legend>
              <div class="type-picker" id="wheel-type-picker">${typePickerHtml('wheel')}</div>
            </fieldset>
            ${matchModeHtml('wheel')}
            <div class="field">
              <label class="field-label" for="wheel-legendary">Legendary</label>
              ${legendarySelectHtml('wheel-legendary')}
            </div>
            <p class="pool-note" id="wheel-pool-note">Loading Pokémon data…</p>
            <div class="toolbar" style="margin-top:14px">
              <button type="button" class="button button-primary" id="wheel-spin" disabled>Spin the wheel</button>
              <button type="button" class="button button-secondary" id="wheel-reset">Reset filters</button>
            </div>
          </div>
          <div class="wheel-stage">
            <div class="wheel-wrap">
              <div class="wheel-pointer" aria-hidden="true"></div>
              <svg class="wheel-svg" id="wheel-svg" viewBox="0 0 400 400" role="img" aria-label="Pokémon wheel with 12 segments">
                <g class="wheel-rotor" id="wheel-rotor"></g>
                <circle class="wheel-hub" cx="200" cy="200" r="42"></circle>
                <text class="wheel-hub-text" x="200" y="207" text-anchor="middle">Dex</text>
              </svg>
            </div>
            <p class="wheel-meta" id="wheel-status">Loading Pokémon data…</p>
            <div class="wheel-legend" id="wheel-legend" aria-label="Wheel segments"></div>
            <div class="wheel-result-area" id="wheel-result">
              <div class="empty-state">
                <div class="empty-icon" aria-hidden="true">✦</div>
                <h3>Ready to spin</h3>
                <p>Press “Spin the wheel” to see where the pointer lands.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
  <section class="section" aria-labelledby="how-wheel-heading">
    <div class="container prose narrow">
      <h2 id="how-wheel-heading">How the wheel works</h2>
      <p>The wheel uses the same pool rules as the generator: filter by generation, up to two types, and Legendary status, and the page collects every matching species first. It then samples unique Pokémon for the 8, 12, 16, or 24 segments — a species can appear at most once on a wheel, and if fewer Pokémon match than segments, Spin is disabled instead of repeating entries.</p>
      <p>Before the animation starts, the winning segment is chosen with <code>crypto.getRandomValues()</code> and rejection sampling. Every segment covers the same angle, so rarity, stats, and type never change the odds. The wheel then rotates at least five full turns and stops with the pointer inside the winning segment, near its center.</p>
      <p>If your device requests reduced motion, the wheel skips the animation and shows the result immediately. Shared links containing a valid result ID rebuild a wheel that includes that Pokémon and highlight it without spinning automatically.</p>
    </div>
  </section>
  ${moreToolsHtml('wheel')}`;
}

function generatorBody() {
  const meta = PAGE_META.generator;
  const sliderSpecs = [
    { key: 'hp', label: 'HP', max: 255 },
    { key: 'atk', label: 'Attack', max: 185 },
    { key: 'def', label: 'Defense', max: 230 },
    { key: 'spa', label: 'Sp. Atk', max: 175 },
    { key: 'spd', label: 'Sp. Def', max: 230 },
    { key: 'spe', label: 'Speed', max: 200 },
  ];
  return `
  ${heroHtml({
    eyebrow: '1 / 6 / 12 draws · Stats & ability filters · No duplicates',
    title: meta.h1,
    lead: 'Build a custom pool by generation, type, base stats and ability, then generate a single pick or a full team of six.',
    points: ['Gen 1–9 multi-select', 'Six stat minimums', 'Ability filter', 'Per-slot reroll'],
  })}
  <section class="section" aria-labelledby="generator-tool-heading">
    <div class="container">
      <div class="panel tool-panel">
        <h2 id="generator-tool-heading" class="sr-only">Custom Pokémon generator</h2>
        <div class="generator-layout">
          <div class="filter-panel">
            <fieldset class="field">
              <legend class="field-label">Generation <span class="muted">multi-select</span></legend>
              <div class="type-picker" id="gen-picker">
                ${Array.from({ length: 9 }, (_, i) => {
                  const gen = i + 1;
                  return `<label class="type-pill"><input type="checkbox" name="gen-filter" value="${gen}" checked><span>Gen ${gen}</span></label>`;
                }).join('')}
              </div>
              <p class="field-help">Use the All button to reset the generation selection.</p>
              <button type="button" class="link-button" id="gen-all">Select all generations</button>
            </fieldset>
            <fieldset class="field">
              <legend class="field-label">Type <span class="muted">up to 2</span></legend>
              <div class="type-picker" id="gen-type-picker">${typePickerHtml('gen')}</div>
            </fieldset>
            ${matchModeHtml('gen')}
            <div class="field">
              <label class="field-label" for="gen-legendary">Legendary</label>
              ${legendarySelectHtml('gen-legendary')}
            </div>
            <fieldset class="field">
              <legend class="field-label">Base stat minimums <span class="muted">0 = Any</span></legend>
              <div class="slider-grid">
                ${sliderSpecs
                  .map(
                    (spec) => `
                  <div class="slider-row">
                    <div class="slider-head">
                      <label for="stat-${spec.key}">${spec.label}</label>
                      <output id="stat-${spec.key}-out" for="stat-${spec.key}">Any</output>
                    </div>
                    <input type="range" id="stat-${spec.key}" data-stat="${spec.key}" min="0" max="${spec.max}" step="5" value="0">
                  </div>`,
                  )
                  .join('')}
              </div>
            </fieldset>
            <div class="field">
              <label class="field-label" for="gen-ability">Ability</label>
              <select id="gen-ability" class="ability-select">
                <option value="">Any ability</option>
              </select>
            </div>
            <fieldset class="field">
              <legend class="field-label">Number of Pokémon</legend>
              <div class="segmented">
                <label><input type="radio" name="gen-count" value="1"><span>1</span></label>
                <label><input type="radio" name="gen-count" value="6" checked><span>6</span></label>
                <label><input type="radio" name="gen-count" value="12"><span>12</span></label>
              </div>
            </fieldset>
            <p class="pool-note" id="gen-pool-note">Loading Pokémon data…</p>
            <div class="toolbar" style="margin-top:14px">
              <button type="button" class="button button-primary" id="gen-generate" disabled>Generate</button>
              <button type="button" class="button button-secondary" id="gen-reset">Reset filters</button>
            </div>
          </div>
          <div class="generator-results">
            <div class="results-toolbar">
              <h2>Your results</h2>
              <div class="toolbar">
                <label class="switch-label">
                  <input type="checkbox" id="gen-shiny">
                  <span class="switch-ui" aria-hidden="true"></span>
                  <span>Shiny artwork</span>
                </label>
                <button type="button" class="button button-secondary" id="gen-copy-link" disabled>Copy share link</button>
              </div>
            </div>
            <div id="gen-results">
              <div class="empty-state">
                <div class="empty-icon" aria-hidden="true">✦</div>
                <h3>No draws yet</h3>
                <p>Set your filters and press “Generate” to draw Pokémon.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
  <section class="section" aria-labelledby="how-generator-heading">
    <div class="container prose narrow">
      <h2 id="how-generator-heading">How the filters work</h2>
      <p><strong>Generation</strong> works as a multi-select: keep all nine generations checked, or narrow the pool to specific regions. At least one generation must stay selected. <strong>Type</strong> accepts up to two types; Match any keeps Pokémon with at least one selected type, while Match both requires every selected type, which is useful for finding dual-type species.</p>
      <p><strong>Base stat minimums</strong> are six sliders that act as lower bounds. A value of 0 means Any; any non-zero value keeps only Pokémon whose base stat meets or exceeds that threshold. All active filters combine with AND, and the pool counter updates as you change them. <strong>Ability</strong> keeps Pokémon that can have the selected ability, including hidden abilities.</p>
      <p>Choose 1, 6, or 12 Pokémon. When the pool has enough species, the generator uses a Fisher–Yates shuffle to draw unique results with no duplicates. If fewer species match than the requested count, Generate is disabled and the page tells you how many match. <strong>Reroll this slot</strong> excludes every currently displayed Pokémon and draws one replacement uniformly from what remains; each change updates the shareable URL.</p>
    </div>
  </section>
  ${moreToolsHtml('generator')}`;
}

function quizBody() {
  const meta = PAGE_META.quiz;
  return `
  ${heroHtml({
    eyebrow: '10 questions · About 2 minutes · Shareable result',
    title: meta.h1,
    lead: 'Answer 10 quick questions. We will match you to a Pokémon type, then draw one Pokémon from that type.',
    points: ['10 questions', '18 types', 'Uniform Pokémon draw', 'Shareable result'],
  })}
  <section class="section" aria-labelledby="quiz-tool-heading">
    <div class="container quiz-shell">
      <h2 id="quiz-tool-heading" class="sr-only">Which Pokémon are you quiz</h2>
      <div class="panel quiz-card" id="quiz-app">
        <div class="quiz-intro" id="quiz-intro">
          <h2>Find your Pokémon type</h2>
          <p>Think about how you spend a free Saturday, handle a tough battle, and what you value most. Each answer adds points to two types; the type with the highest total becomes your result, and one Pokémon is drawn uniformly from every species with that type.</p>
          <div class="quiz-meta">
            <span>10 questions</span>
            <span>About 2 minutes</span>
            <span>No signup</span>
          </div>
          <button type="button" class="button button-primary" id="quiz-start" disabled>Loading quiz data…</button>
          <p class="field-help" id="quiz-load-note" style="margin-top:10px">Loading Pokémon data…</p>
        </div>
        <div id="quiz-stage" hidden></div>
      </div>
    </div>
  </section>
  <section class="section" aria-labelledby="how-quiz-heading">
    <div class="container prose narrow">
      <h2 id="how-quiz-heading">How the quiz works</h2>
      <p>There are 10 questions and four options per question. Every option awards +2 points to one type and +1 point to another type, so every completed quiz has exactly 30 points to distribute across the 18 types. The type with the highest total is your personality type; if two or more types tie, the earlier type in the published order wins rather than another random draw.</p>
      <p>Once your type is known, the quiz filters the 1,025 species to those that have that type — including dual-type Pokémon — and draws one uniformly with <code>crypto.getRandomValues()</code> and rejection sampling. Every matching species has the same chance. You can go Back to change earlier answers, or use Retake quiz to start over.</p>
      <p>When you finish, the URL stores your 10 answers, your result type, and the Pokémon ID. Opening that link reproduces the same type and Pokémon, so you can share your result without an account. Only the result card is drawn at random; your type is fully determined by your answers.</p>
    </div>
  </section>
  ${moreToolsHtml('quiz')}`;
}

function namesBody() {
  const meta = PAGE_META.names;
  const prefixCount = NAME_PREFIXES.length;
  const rootCount = NAME_ROOTS.length;
  return `
  ${heroHtml({
    eyebrow: `${prefixCount} prefixes × ${rootCount} roots · Seed-based · Copy & share`,
    title: meta.h1,
    lead: `Mix ${prefixCount} prefixes with ${rootCount} roots to create 10 original, Pokémon-style names.`,
    points: ['10 names per batch', 'Seed-based sharing', 'Copy one or all', 'No AI or API'],
  })}
  <section class="section" aria-labelledby="names-tool-heading">
    <div class="container">
      <h2 id="names-tool-heading" class="sr-only">Pokémon name generator</h2>
      <div class="names-layout">
        <div class="panel names-panel">
          <div class="names-head">
            <h2>Your 10 names</h2>
            <span class="seed-line" id="names-seed">Seed: —</span>
          </div>
          <ol class="names-list" id="names-list" aria-live="polite"></ol>
          <div class="names-actions">
            <button type="button" class="button button-primary" id="names-generate">Generate 10 names</button>
            <button type="button" class="button button-secondary" id="names-copy-all">Copy all</button>
            <button type="button" class="button button-secondary" id="names-copy-link">Copy share link</button>
          </div>
        </div>
        <div class="names-side prose">
          <h2>How names are built</h2>
          <p>Every name combines one prefix from the prefix bank with one root from the root bank, such as <strong>Frost + Stone = FrostStone</strong>. Combinations that repeat the same word stem, such as Frost + frost, are skipped, and names are capped at 14 letters. The remaining valid combinations are shuffled and 10 unique names are drawn.</p>
          <p>Each batch uses a numeric seed stored in the URL. The same seed always produces the same 10 names, while pressing <strong>Generate 10 names</strong> creates a new seed and a new batch. These are original word combinations for fan characters, stories, or games — not official Pokémon names.</p>
          <div class="word-banks">
            <div class="word-bank">
              <h3>Prefixes (${prefixCount})</h3>
              <ul class="word-list">${NAME_PREFIXES.map((word) => `<li>${escapeHtml(word)}</li>`).join('')}</ul>
            </div>
            <div class="word-bank">
              <h3>Roots (${rootCount})</h3>
              <ul class="word-list">${NAME_ROOTS.map((word) => `<li>${escapeHtml(word)}</li>`).join('')}</ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
  ${moreToolsHtml('names')}`;
}

function collectionBody() {
  const meta = PAGE_META.collection;
  return `
  ${heroHtml({
    eyebrow: 'Local collection · No account needed',
    title: meta.h1,
    lead: 'Every Pokémon you add from the generator, spinner, quiz or detail pages is saved in this browser. Track completion, shiny finds and the Pokémon you still need.',
    points: ['Normal + shiny slots', 'Completion out of 1,025', 'Filter uncollected', 'Random missing pick'],
    actions: `<p class="hero-cta"><a class="button button-primary" href="/">Draw a Pokémon</a> <a class="button button-secondary" href="${POKEDEX.href}">Open the Pokédex</a></p>`,
  })}
  <section class="section" aria-labelledby="collection-heading">
    <div class="container">
      <div class="section-head">
        <h2 id="collection-heading">Your collection</h2>
        <p>Saved with localStorage in this browser. Clearing site data or switching devices starts a new collection.</p>
      </div>
      <div class="collection-stats" aria-live="polite">
        <div class="collection-stat"><strong id="collection-total">0</strong><span>Collected</span></div>
        <div class="collection-stat"><strong id="collection-shiny">0</strong><span>Shiny</span></div>
        <div class="collection-stat"><strong id="collection-completion">0%</strong><span>Completion</span></div>
        <div class="collection-stat"><strong id="collection-draws">0</strong><span>All-time draws</span></div>
      </div>
      <div class="panel collection-controls">
        <div class="roster-search-wrap">
          <label class="sr-only" for="collection-search">Search your collection</label>
          <input class="search-input" id="collection-search" type="search" placeholder="Search by name or number" autocomplete="off">
        </div>
        <div class="field">
          <label class="field-label" for="collection-gen">Generation</label>
          <select id="collection-gen">${genOptionsHtml('all')}</select>
        </div>
        <div class="field">
          <label class="field-label" for="collection-type">Type</label>
          <select id="collection-type">
            <option value="all">All types</option>
            ${TYPE_ORDER.map((type) => `<option value="${type}">${escapeHtml(TYPE_META[type].name)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="collection-status">Status</label>
          <select id="collection-status">
            <option value="all">All Pokémon</option>
            <option value="collected">Collected</option>
            <option value="missing">Not collected</option>
            <option value="shiny">Shiny collected</option>
          </select>
        </div>
        <div class="toolbar">
          <button type="button" class="button button-primary" id="collection-random">Random uncollected</button>
          <button type="button" class="button button-secondary" id="collection-clear">Clear collection</button>
        </div>
      </div>
      <p class="roster-count" id="collection-count" aria-live="polite">Loading your collection…</p>
      <div class="pokemon-grid" id="collection-grid"></div>
      <div class="collection-empty" id="collection-empty" hidden>
        <h3>Nothing here yet</h3>
        <p>Draw a Pokémon and press <strong>Add to Collection</strong> to start. Normal and shiny versions are tracked separately.</p>
        <a class="button button-primary" href="/">Draw your first Pokémon</a>
      </div>
      <div class="collection-pager">
        <button type="button" class="button button-secondary" id="collection-more" hidden>Show more</button>
      </div>
    </div>
  </section>
  ${moreToolsHtml('collection')}`;
}

function challengeBody() {
  const meta = PAGE_META.challenge;
  return `
  ${heroHtml({
    eyebrow: 'New set every day · 10 questions',
    title: meta.h1,
    lead: "Who's that Pokémon? A new set of 10 silhouette questions is generated from today's date, so everyone playing today sees the same challenge.",
    points: ['Same questions for everyone', '10 rounds', 'Best score saved locally', 'Share your result'],
    actions: '',
  })}
  <section class="section" aria-labelledby="challenge-heading">
    <div class="container narrow">
      <div class="panel challenge-panel">
        <div class="challenge-head">
          <span class="eyebrow" id="challenge-date">Today's challenge</span>
          <h2 id="challenge-heading">Who's That Pokémon?</h2>
          <p class="muted" id="challenge-progress-text" aria-live="polite">Question 1 of 10</p>
        </div>
        <div class="progress-bar" aria-hidden="true"><span id="challenge-progress" style="width:0%"></span></div>
        <div class="challenge-stage" id="challenge-stage">
          <div class="empty-state">
            <div class="empty-icon" aria-hidden="true">?</div>
            <h3>Preparing today's challenge…</h3>
            <p>Loading the Pokémon roster.</p>
          </div>
        </div>
        <p class="challenge-score" id="challenge-score" aria-live="polite"></p>
      </div>
      <div class="panel detail-panel">
        <h2>How the daily challenge works</h2>
        <p>Each day is used as a seed, which fixes the order of the 10 Pokémon and their four answer options. That means the challenge is identical for every visitor on the same date, and a new one is generated tomorrow.</p>
        <p>Your best score for today is stored in this browser only. Restart as often as you like, then compare with a friend using the share button after finishing.</p>
      </div>
    </div>
  </section>
  ${moreToolsHtml('challenge')}`;
}

function notFoundHtml() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Page not found — ${SITE_NAME}</title>
  <meta name="robots" content="noindex">
  <link rel="stylesheet" href="/assets/styles.css">
</head>
<body>
  ${headerHtml('')}
  <main id="main" class="container section">
    <div class="panel tool-panel" style="max-width:680px;margin:40px auto;text-align:center">
      <h1>Page not found</h1>
      <p class="prose">That page does not exist. Try one of the DexShuffle tools instead.</p>
      <p><a class="button button-primary" href="/">Open the Random Pokémon Generator</a></p>
    </div>
  </main>
  ${footerHtml()}
</body>
</html>
`;
}

function faviconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#4f46e5"/><path d="M17 25h26l-6-6M47 39H21l6 6" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>\n`;
}

async function exists(target) {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

function generateToolPages(allPokemon) {
  const bodies = {
    home: homeBody(allPokemon),
    wheel: wheelBody(),
    generator: generatorBody(),
    quiz: quizBody(),
    names: namesBody(),
    collection: collectionBody(),
    challenge: challengeBody(),
  };
  const indexable = { home: true, wheel: true, generator: true, quiz: true, names: true, collection: false, challenge: true };
  const ogImage = { collection: '/og/home.png', challenge: '/og/home.png' };
  return ['home', 'wheel', 'generator', 'quiz', 'names', 'collection', 'challenge'].map((key) => {
    const meta = PAGE_META[key];
    return createPage({
      type: 'tool',
      path: meta.path,
      slug: meta.slug || 'home',
      title: meta.title,
      description: meta.description,
      h1: meta.h1,
      body: bodies[key],
      breadcrumbs: key === 'home' ? [] : [{ name: meta.h1, path: meta.path }],
      indexable: indexable[key],
      script: meta.script,
      ogImage: ogImage[key] || `/og/${meta.slug || 'home'}.png`,
      ogImageWidth: 1200,
      ogImageHeight: 630,
      ogTitle: meta.ogTitle,
      activeKey: meta.key,
      faqs: FAQ_BY_PAGE[meta.faqKey],
    });
  });
}

async function writeStaticPage(page) {
  const relativePath = page.path.replace(/^\/+|\/+$/g, '');
  if (relativePath.split('/').some((part) => part === '.' || part === '..')) {
    throw new Error(`Invalid page path: ${page.path}`);
  }
  const targetDir = relativePath ? path.join(DIST, relativePath) : DIST;
  await mkdir(targetDir, { recursive: true });
  await writeFile(path.join(targetDir, 'index.html'), pageShell(page), 'utf8');
  if (page.type !== 'pokemon') console.log(`[page:${page.type}] ${page.path}`);
}

async function main() {
  pokemon = JSON.parse(await readFile(path.join(DATA_DIR, 'pokemon.json'), 'utf8'));
  manifest = JSON.parse(await readFile(path.join(DATA_DIR, 'manifest.json'), 'utf8'));
  const typeChart = Object.fromEntries(
    JSON.parse(await readFile(path.join(DATA_DIR, 'types.json'), 'utf8')).types.map((entry) => [entry.slug, entry]),
  );

  await validateSourceData(pokemon, manifest, { publicDir: PUBLIC_DIR });

  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });

  // 复制静态资源
  await cp(SITE_ASSETS_DIR, path.join(DIST, 'assets'), { recursive: true });
  await cp(DATA_DIR, path.join(DIST, 'data'), { recursive: true });
  if (await exists(path.join(PUBLIC_DIR, 'images'))) {
    await cp(path.join(PUBLIC_DIR, 'images'), path.join(DIST, 'images'), { recursive: true });
  }
  if (await exists(path.join(PUBLIC_DIR, 'og'))) {
    await cp(path.join(PUBLIC_DIR, 'og'), path.join(DIST, 'og'), { recursive: true });
  }

  const pages = [
    ...generateToolPages(pokemon),
    ...generatePokedexPages(pokemon),
    ...generateGenerationPages(pokemon),
    ...generateTypePages(pokemon, typeChart),
    ...generatePokemonDetailPages(pokemon, typeChart),
  ];

  await validatePageRegistry(pages, { assetsDir: SITE_ASSETS_DIR });

  for (const page of pages) {
    await writeStaticPage(page);
  }
  const pokemonPages = pages.filter((page) => page.type === 'pokemon');
  console.log(
    `[pages] tool=${pages.filter((p) => p.type === 'tool').length} pokedex=${pages.filter((p) => p.type === 'pokedex').length} generation=${pages.filter((p) => p.type === 'generation').length} type=${pages.filter((p) => p.type === 'pokemon-type').length} pokemon=${pokemonPages.length}`,
  );

  await writeFile(path.join(DIST, '404.html'), notFoundHtml(), 'utf8');
  await writeFile(path.join(DIST, 'favicon.svg'), faviconSvg(), 'utf8');

  await writeFile(
    path.join(DIST, 'robots.txt'),
    `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`,
    'utf8',
  );

  await generateSitemap({
    pages,
    origin: ORIGIN,
    dataUpdatedAt: manifest.dataUpdatedAt,
    distDir: DIST,
  });
  await validateBuiltLinks({ pages, distDir: DIST });
  await validateSeoOutput({
    pages,
    distDir: DIST,
    origin: ORIGIN,
    dataUpdatedAt: manifest.dataUpdatedAt,
  });

  console.log(`Built ${pages.length} pages into dist/ (origin=${ORIGIN}, dataUpdatedAt=${manifest.dataUpdatedAt}).`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
