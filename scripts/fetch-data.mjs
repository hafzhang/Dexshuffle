#!/usr/bin/env node
/**
 * Fetch Pokémon data from PokeAPI and build the local, front-end-friendly data package.
 *
 * Usage:
 *   node scripts/fetch-data.mjs
 *   node scripts/fetch-data.mjs --refresh
 *
 * Environment:
 *   POKEAPI_CONCURRENCY=8   concurrent requests (default 8)
 *   POKEAPI_CACHE_DIR=...   raw response cache directory (default .cache/pokeapi)
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://pokeapi.co/api/v2';
const DATA_DIR = path.join(ROOT, 'data');
const CACHE_DIR = process.env.POKEAPI_CACHE_DIR
  ? path.resolve(process.env.POKEAPI_CACHE_DIR)
  : path.join(ROOT, '.cache', 'pokeapi');
const CONCURRENCY = Math.max(1, Number(process.env.POKEAPI_CONCURRENCY || 8));
const REFRESH = process.argv.includes('--refresh');

const SCHEMA_VERSION = '1.0.0';
const CORE_TYPES = [
  'normal',
  'fighting',
  'flying',
  'poison',
  'ground',
  'rock',
  'bug',
  'ghost',
  'steel',
  'fire',
  'water',
  'grass',
  'electric',
  'psychic',
  'ice',
  'dragon',
  'dark',
  'fairy',
];
const STAT_KEYS = {
  hp: 'hp',
  attack: 'attack',
  defense: 'defense',
  'special-attack': 'specialAttack',
  'special-defense': 'specialDefense',
  speed: 'speed',
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const pad4 = (n) => String(n).padStart(4, '0');
const idFromUrl = (url) => {
  const match = String(url || '').match(/\/(\d+)\/?$/);
  return match ? Number(match[1]) : null;
};
const titleCase = (slug) =>
  String(slug)
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');

function cleanText(text) {
  return String(text || '')
    .replace(/\u00ad/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function cacheFileFor(url) {
  const key = url.replace(`${API}/`, '').replace(/[^a-zA-Z0-9._-]+/g, '_') + '.json';
  return path.join(CACHE_DIR, key);
}

async function fetchJson(url, { optional = false } = {}) {
  const cacheFile = cacheFileFor(url);
  if (!REFRESH) {
    try {
      return JSON.parse(await readFile(cacheFile, 'utf8'));
    } catch {
      // cache miss or unreadable cache: fetch below
    }
  }

  let lastError;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'DexShuffle-data-builder/1.0 (+https://pokeapi.co)',
        },
        signal: AbortSignal.timeout(45000),
      });
      if (response.status === 404 && optional) return null;
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }
      const json = await response.json();
      await mkdir(CACHE_DIR, { recursive: true });
      await writeFile(cacheFile, JSON.stringify(json));
      return json;
    } catch (error) {
      lastError = error;
      if (optional && /HTTP 404/.test(String(error.message))) return null;
      if (attempt < 5) {
        const wait = 800 * 2 ** attempt + Math.floor(Math.random() * 400);
        await sleep(wait);
      }
    }
  }
  throw new Error(`Request failed after retries: ${url} (${lastError?.message})`);
}

async function mapPool(items, concurrency, worker, label) {
  const results = new Array(items.length);
  let nextIndex = 0;
  let completed = 0;
  const startedAt = Date.now();

  async function runWorker() {
    while (true) {
      const index = nextIndex;
      nextIndex += 1;
      if (index >= items.length) return;
      results[index] = await worker(items[index], index);
      completed += 1;
      if (completed % 100 === 0 || completed === items.length) {
        const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
        console.log(`[${label}] ${completed}/${items.length} (${seconds}s)`);
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => runWorker()),
  );
  return results;
}

function pickEnglishName(names, fallbackSlug) {
  const english = names?.find((entry) => entry.language?.name === 'en');
  return english?.name || titleCase(fallbackSlug);
}

function pickEnglishGenus(genera) {
  return genera?.find((entry) => entry.language?.name === 'en')?.genus || 'Pokémon';
}

function pickEnglishFlavorText(entries) {
  const english = (entries || []).filter((entry) => entry.language?.name === 'en');
  if (!english.length) return '';
  english.sort((a, b) => (idFromUrl(b.version?.url) || 0) - (idFromUrl(a.version?.url) || 0));
  return cleanText(english[0].flavor_text);
}

function walkEvolutionChain(node, chainId, target, parent = null, stage = 1) {
  const speciesId = idFromUrl(node.species?.url);
  if (speciesId) {
    target.set(speciesId, {
      evolutionStage: stage,
      evolutionChainId: chainId,
      evolvesFrom: parent ? { id: parent.id, slug: parent.slug } : null,
    });
  }
  for (const child of node.evolves_to || []) {
    walkEvolutionChain(
      child,
      chainId,
      target,
      { id: speciesId, slug: node.species?.name || null },
      stage + 1,
    );
  }
}

function humanizeFormSlug(slug) {
  const regionAdjectives = {
    alola: 'Alolan',
    galar: 'Galarian',
    hisui: 'Hisuian',
    paldea: 'Paldean',
  };
  const tokens = String(slug).split('-');
  const regionIndex = tokens.findIndex((token) => regionAdjectives[token]);
  if (regionIndex > 0) {
    const base = titleCase(tokens.slice(0, regionIndex).join('-'));
    const rest = titleCase(tokens.slice(regionIndex + 1).join('-'));
    return [regionAdjectives[tokens[regionIndex]], rest, base].filter(Boolean).join(' ');
  }
  return titleCase(slug);
}

async function writeJson(relativePath, value) {
  const target = path.join(DATA_DIR, relativePath);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  console.log(`[write] data/${relativePath}`);
}

async function main() {
  const startedAt = Date.now();
  console.log(`Fetching PokeAPI data (concurrency=${CONCURRENCY}, refresh=${REFRESH})`);

  const speciesList = await fetchJson(`${API}/pokemon-species?limit=2000`);
  const speciesUrls = (speciesList.results || []).map((entry) => entry.url);
  if (!speciesUrls.length) throw new Error('PokeAPI returned an empty species list');
  console.log(`[list] ${speciesUrls.length} species`);

  const speciesDetails = (
    await mapPool(speciesUrls, CONCURRENCY, (url) => fetchJson(url), 'species')
  ).sort((a, b) => a.id - b.id);

  const defaultVarietyBySpecies = new Map();
  const nonDefaultForms = [];
  for (const species of speciesDetails) {
    const varieties = species.varieties || [];
    const defaultVariety = varieties.find((variety) => variety.is_default) || varieties[0];
    if (!defaultVariety) {
      throw new Error(`Species ${species.name} has no varieties`);
    }
    defaultVarietyBySpecies.set(species.id, defaultVariety);
    for (const variety of varieties) {
      if (!variety.is_default) {
        nonDefaultForms.push({
          slug: variety.pokemon.name,
          url: variety.pokemon.url,
        });
      }
    }
  }

  const defaultPokemon = await mapPool(
    speciesDetails.map((species) => defaultVarietyBySpecies.get(species.id)),
    CONCURRENCY,
    (variety) => fetchJson(variety.pokemon.url),
    'pokemon',
  );

  const chainUrls = [
    ...new Set(
      speciesDetails
        .map((species) => species.evolution_chain?.url)
        .filter(Boolean),
    ),
  ];
  const chains = await mapPool(
    chainUrls,
    CONCURRENCY,
    async (url) => ({ chainId: idFromUrl(url), chain: await fetchJson(url) }),
    'evolution-chains',
  );
  const evolutionBySpeciesId = new Map();
  for (const { chainId, chain } of chains) {
    walkEvolutionChain(chain.chain, chainId, evolutionBySpeciesId);
  }

  const typePayloads = await mapPool(
    CORE_TYPES,
    CONCURRENCY,
    (slug) => fetchJson(`${API}/type/${slug}`),
    'types',
  );

  const uniqueNonDefaultForms = [
    ...new Map(nonDefaultForms.map((form) => [form.slug, form])).values(),
  ];
  const formDetails = await mapPool(
    uniqueNonDefaultForms,
    CONCURRENCY,
    async (form) => {
      const payload = await fetchJson(`${API}/pokemon-form/${form.slug}`, { optional: true });
      const english = payload?.names?.find((entry) => entry.language?.name === 'en');
      return {
        slug: form.slug,
        name: english?.name || humanizeFormSlug(form.slug),
        formName: payload?.form_name || null,
      };
    },
    'pokemon-forms',
  );
  const formNameBySlug = new Map(formDetails.map((form) => [form.slug, form.name]));

  const types = CORE_TYPES.map((slug) => {
    const payload = typePayloads.find((entry) => entry.name === slug);
    if (!payload) throw new Error(`Missing type payload for ${slug}`);
    const relations = payload.damage_relations || {};
    const names = (list) => (list || []).map((entry) => entry.name);
    return {
      id: payload.id,
      slug,
      name: titleCase(slug),
      damageRelations: {
        doubleDamageTo: names(relations.double_damage_to),
        halfDamageTo: names(relations.half_damage_to),
        noDamageTo: names(relations.no_damage_to),
        doubleDamageFrom: names(relations.double_damage_from),
        halfDamageFrom: names(relations.half_damage_from),
        noDamageFrom: names(relations.no_damage_from),
      },
    };
  });

  const missingEvolution = [];
  const pokemon = speciesDetails.map((species, index) => {
    const poke = defaultPokemon[index];
    const defaultVariety = defaultVarietyBySpecies.get(species.id);
    const displayName = pickEnglishName(species.names, species.name);
    const generationId = idFromUrl(species.generation?.url);
    const evolution = evolutionBySpeciesId.get(species.id);
    if (!evolution) missingEvolution.push(species.id);

    const stats = {};
    for (const entry of poke.stats || []) {
      const key = STAT_KEYS[entry.stat?.name];
      if (key) stats[key] = entry.base_stat;
    }
    stats.total = Object.values(stats).reduce((sum, value) => sum + value, 0);

    const typesForPokemon = [...(poke.types || [])]
      .sort((a, b) => a.slot - b.slot)
      .map((entry) => entry.type.name);

    const abilities = [...(poke.abilities || [])]
      .sort((a, b) => a.slot - b.slot)
      .map((entry) => ({
        slug: entry.ability.name,
        name: titleCase(entry.ability.name),
        hidden: Boolean(entry.is_hidden),
      }));

    const forms = (species.varieties || [])
      .map((variety) => {
        const slug = variety.pokemon.name;
        if (variety.is_default) {
          return { slug, name: displayName, isDefault: true };
        }
        return {
          slug,
          name: formNameBySlug.get(slug) || humanizeFormSlug(slug),
          isDefault: false,
        };
      })
      .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));

    const artwork = poke.sprites?.other?.['official-artwork'] || {};
    const home = poke.sprites?.other?.home || {};
    const spriteSource =
      artwork.front_default || home.front_default || poke.sprites?.front_default || null;
    const shinySpriteSource =
      artwork.front_shiny || home.front_shiny || spriteSource;

    return {
      id: species.id,
      dexNumber: `#${pad4(species.id)}`,
      name: displayName,
      slug: species.name,
      gen: generationId,
      types: typesForPokemon,
      stats,
      abilities,
      forms,
      legendary: Boolean(species.is_legendary),
      mythical: Boolean(species.is_mythical),
      baby: Boolean(species.is_baby),
      evolutionStage: evolution?.evolutionStage ?? 1,
      evolutionChainId: evolution?.evolutionChainId ?? null,
      evolvesFrom: evolution?.evolvesFrom?.slug ?? null,
      genus: pickEnglishGenus(species.genera),
      flavorText: pickEnglishFlavorText(species.flavor_text_entries),
      heightM: Number((poke.height / 10).toFixed(1)),
      weightKg: Number((poke.weight / 10).toFixed(1)),
      sprite: `/images/pokemon/${pad4(species.id)}.webp`,
      shinySprite: `/images/pokemon/shiny/${pad4(species.id)}.webp`,
      spriteSource,
      shinySpriteSource,
    };
  });

  if (missingEvolution.length) {
    console.warn(`[warn] ${missingEvolution.length} species missing evolution data: ${missingEvolution.join(', ')}`);
  }

  const generatedAt = new Date().toISOString();
  const generationCounts = {};
  for (let gen = 1; gen <= 9; gen += 1) {
    const entries = pokemon.filter((entry) => entry.gen === gen);
    generationCounts[String(gen)] = entries.length;
    await writeJson(`generations/gen-${gen}.json`, entries);
  }

  await writeJson('pokemon.json', pokemon);
  await writeJson('types.json', {
    schemaVersion: SCHEMA_VERSION,
    generatedAt,
    source: {
      name: 'PokeAPI',
      url: 'https://pokeapi.co/',
      endpoint: `${API}/type/{type}`,
    },
    types,
  });

  const manifest = {
    schemaVersion: SCHEMA_VERSION,
    generatedAt,
    dataUpdatedAt: generatedAt.slice(0, 10),
    source: {
      name: 'PokeAPI',
      url: 'https://pokeapi.co/',
      apiBase: API,
      attribution:
        'Pokémon data via PokeAPI. Pokémon and Pokémon character names are trademarks of Nintendo, Creatures Inc. and GAME FREAK inc.',
    },
    counts: {
      species: pokemon.length,
      generations: 9,
      types: types.length,
      forms: pokemon.reduce((sum, entry) => sum + entry.forms.length, 0),
      legendary: pokemon.filter((entry) => entry.legendary).length,
      mythical: pokemon.filter((entry) => entry.mythical).length,
      baby: pokemon.filter((entry) => entry.baby).length,
      abilities: pokemon.reduce((sum, entry) => sum + entry.abilities.length, 0),
    },
    generationCounts,
    files: {
      all: 'pokemon.json',
      generations: Object.fromEntries(
        Array.from({ length: 9 }, (_, index) => [String(index + 1), `generations/gen-${index + 1}.json`]),
      ),
      types: 'types.json',
    },
    images: {
      basePath: '/images/pokemon',
      regularCount: pokemon.length,
      shinyCount: pokemon.length,
      manifest: '/images/images-manifest.json',
      naming: '/images/pokemon/{id4}.webp and /images/pokemon/shiny/{id4}.webp',
    },
    notes: [
      'One entry per National Dex species (1025 total). Forms are nested under forms[] and do not change draw odds.',
      'Only the 18 core battle types are included in types.json; stellar, unknown and shadow are intentionally excluded.',
      'evolutionStage is 1-based depth in the evolution chain (e.g. Pichu=1, Pikachu=2, Raichu=3).',
    ],
  };
  await writeJson('manifest.json', manifest);

  const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
  console.log(
    `Done in ${elapsed}s: ${pokemon.length} species, ${manifest.counts.forms} forms, ${types.length} types, ${manifest.counts.legendary} legendary, ${manifest.counts.mythical} mythical.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
