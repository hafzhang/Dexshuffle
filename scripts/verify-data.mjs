#!/usr/bin/env node
/**
 * Validate the generated data package and write data/quality-report.json.
 *
 * Usage:
 *   node scripts/verify-data.mjs
 */

import { access, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'data');
const PUBLIC_DIR = path.join(ROOT, 'public');
const EXPECTED_GENERATION_COUNTS = {
  1: 151,
  2: 100,
  3: 135,
  4: 107,
  5: 156,
  6: 72,
  7: 88,
  8: 96,
  9: 120,
};
const EXPECTED_TYPES = [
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
const STAT_KEYS = ['hp', 'attack', 'defense', 'specialAttack', 'specialDefense', 'speed'];

const checks = [];
function check(name, condition, detail = '') {
  checks.push({ name, pass: Boolean(condition), detail });
  if (!condition) console.error(`[FAIL] ${name}${detail ? `: ${detail}` : ''}`);
}

async function readJson(relativePath) {
  return JSON.parse(await readFile(path.join(DATA_DIR, relativePath), 'utf8'));
}

async function fileExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const manifest = await readJson('manifest.json');
  const pokemon = await readJson('pokemon.json');
  const typesPayload = await readJson('types.json');

  check('manifest schemaVersion present', Boolean(manifest.schemaVersion));
  check('manifest source is PokeAPI', manifest.source?.name === 'PokeAPI');
  check('species count is 1025', pokemon.length === 1025, `got ${pokemon.length}`);

  const ids = pokemon.map((entry) => entry.id);
  const uniqueIds = new Set(ids);
  check('ids are unique', uniqueIds.size === ids.length);
  check(
    'ids are contiguous 1..1025',
    ids.every((id, index) => id === index + 1),
    `first=${ids[0]} last=${ids.at(-1)}`,
  );

  const slugs = pokemon.map((entry) => entry.slug);
  check('slugs are unique', new Set(slugs).size === slugs.length);

  const generationFiles = {};
  for (let gen = 1; gen <= 9; gen += 1) {
    const entries = await readJson(`generations/gen-${gen}.json`);
    generationFiles[gen] = entries;
    check(
      `gen-${gen} count matches expected`,
      entries.length === EXPECTED_GENERATION_COUNTS[gen],
      `got ${entries.length}, expected ${EXPECTED_GENERATION_COUNTS[gen]}`,
    );
    check(
      `gen-${gen} entries all have gen=${gen}`,
      entries.every((entry) => entry.gen === gen),
    );
    check(
      `manifest generationCounts[${gen}] matches file`,
      manifest.generationCounts?.[String(gen)] === entries.length,
      `manifest=${manifest.generationCounts?.[String(gen)]}, file=${entries.length}`,
    );
    const fileIds = new Set(entries.map((entry) => entry.id));
    const expectedIds = new Set(pokemon.filter((entry) => entry.gen === gen).map((entry) => entry.id));
    check(
      `gen-${gen} file matches pokemon.json ids`,
      fileIds.size === expectedIds.size && [...fileIds].every((id) => expectedIds.has(id)),
    );
  }

  const unionIds = new Set(Object.values(generationFiles).flat().map((entry) => entry.id));
  check('generation files union equals 1025 ids', unionIds.size === 1025);

  const types = typesPayload.types || [];
  check('18 core types', types.length === 18, `got ${types.length}`);
  check(
    'type slugs are the 18 core types in order',
    types.map((type) => type.slug).join(',') === EXPECTED_TYPES.join(','),
  );
  const typeSet = new Set(EXPECTED_TYPES);
  const relationKeys = [
    'doubleDamageTo',
    'halfDamageTo',
    'noDamageTo',
    'doubleDamageFrom',
    'halfDamageFrom',
    'noDamageFrom',
  ];
  let relationErrors = [];
  for (const type of types) {
    for (const key of relationKeys) {
      const list = type.damageRelations?.[key];
      if (!Array.isArray(list)) {
        relationErrors.push(`${type.slug}.${key} missing`);
        continue;
      }
      for (const target of list) {
        if (!typeSet.has(target)) relationErrors.push(`${type.slug}.${key} has unknown type ${target}`);
      }
    }
  }
  check('type damage relations only reference core types', relationErrors.length === 0, relationErrors.join('; '));

  const entryErrors = [];
  for (const entry of pokemon) {
    const prefix = `#${entry.id} ${entry.name || ''}`.trim();
    if (!entry.name) entryErrors.push(`${prefix}: missing name`);
    if (!entry.slug) entryErrors.push(`${prefix}: missing slug`);
    if (!Number.isInteger(entry.gen) || entry.gen < 1 || entry.gen > 9) {
      entryErrors.push(`${prefix}: invalid gen ${entry.gen}`);
    }
    if (!Array.isArray(entry.types) || entry.types.length < 1 || entry.types.length > 2) {
      entryErrors.push(`${prefix}: invalid types`);
    } else if (entry.types.some((type) => !typeSet.has(type))) {
      entryErrors.push(`${prefix}: unknown type in ${entry.types.join(',')}`);
    }
    if (!entry.stats) {
      entryErrors.push(`${prefix}: missing stats`);
    } else {
      for (const key of STAT_KEYS) {
        if (!Number.isFinite(entry.stats[key])) entryErrors.push(`${prefix}: stat ${key} invalid`);
      }
      const sum = STAT_KEYS.reduce((total, key) => total + (entry.stats[key] || 0), 0);
      if (entry.stats.total !== sum) {
        entryErrors.push(`${prefix}: stats.total ${entry.stats.total} !== ${sum}`);
      }
    }
    if (!Array.isArray(entry.abilities)) entryErrors.push(`${prefix}: abilities not array`);
    if (!Array.isArray(entry.forms) || !entry.forms.some((form) => form.isDefault)) {
      entryErrors.push(`${prefix}: forms missing default form`);
    }
    if (typeof entry.legendary !== 'boolean' || typeof entry.mythical !== 'boolean') {
      entryErrors.push(`${prefix}: legendary/mythical not boolean`);
    }
    if (!Number.isInteger(entry.evolutionStage) || entry.evolutionStage < 1) {
      entryErrors.push(`${prefix}: invalid evolutionStage`);
    }
    if (!entry.genus) entryErrors.push(`${prefix}: missing genus`);
    if (!entry.flavorText) entryErrors.push(`${prefix}: missing flavorText`);
    if (!(entry.heightM > 0)) entryErrors.push(`${prefix}: invalid heightM`);
    if (!(entry.weightKg > 0)) entryErrors.push(`${prefix}: invalid weightKg`);
    if (entry.dexNumber !== `#${String(entry.id).padStart(4, '0')}`) {
      entryErrors.push(`${prefix}: bad dexNumber ${entry.dexNumber}`);
    }
    if (entry.sprite !== `/images/pokemon/${String(entry.id).padStart(4, '0')}.webp`) {
      entryErrors.push(`${prefix}: bad sprite path ${entry.sprite}`);
    }
    if (entry.shinySprite !== `/images/pokemon/shiny/${String(entry.id).padStart(4, '0')}.webp`) {
      entryErrors.push(`${prefix}: bad shinySprite path ${entry.shinySprite}`);
    }
    if (!/^https:\/\//.test(entry.spriteSource || '')) entryErrors.push(`${prefix}: bad spriteSource`);
  }
  check('all pokemon entries pass field validation', entryErrors.length === 0, entryErrors.slice(0, 10).join('; '));

  const formSlugs = pokemon.flatMap((entry) => entry.forms.map((form) => form.slug));
  check('form slugs are unique', new Set(formSlugs).size === formSlugs.length);

  const counts = {
    species: pokemon.length,
    generations: 9,
    types: types.length,
    forms: formSlugs.length,
    legendary: pokemon.filter((entry) => entry.legendary).length,
    mythical: pokemon.filter((entry) => entry.mythical).length,
    baby: pokemon.filter((entry) => entry.baby).length,
  };
  check('manifest species count matches', manifest.counts?.species === counts.species);
  check('manifest forms count matches', manifest.counts?.forms === counts.forms);
  check('manifest legendary count matches', manifest.counts?.legendary === counts.legendary);
  check('manifest mythical count matches', manifest.counts?.mythical === counts.mythical);

  let imagesSummary = null;
  const imagesManifestPath = path.join(PUBLIC_DIR, 'images', 'images-manifest.json');
  if (await fileExists(imagesManifestPath)) {
    const imagesManifest = JSON.parse(await readFile(imagesManifestPath, 'utf8'));
    imagesSummary = imagesManifest.counts;
    check('regular image count is 1025', imagesManifest.counts?.regular === 1025, `got ${imagesManifest.counts?.regular}`);
    check('shiny image count is 1025', imagesManifest.counts?.shiny === 1025, `got ${imagesManifest.counts?.shiny}`);
    check('no failed images', imagesManifest.counts?.failed === 0, `got ${imagesManifest.counts?.failed}`);
    let missingImages = [];
    for (const entry of pokemon) {
      for (const key of ['sprite', 'shinySprite']) {
        const filePath = path.join(PUBLIC_DIR, entry[key].replace(/^\//, ''));
        if (!(await fileExists(filePath))) missingImages.push(entry[key]);
      }
    }
    check('all local image files exist', missingImages.length === 0, missingImages.slice(0, 10).join('; '));
  }

  const failedChecks = checks.filter((item) => !item.pass);
  const report = {
    generatedAt: new Date().toISOString(),
    schemaVersion: manifest.schemaVersion,
    passed: failedChecks.length === 0,
    summary: {
      ...counts,
      images: imagesSummary || 'not-generated',
    },
    checks,
  };
  await writeFile(path.join(DATA_DIR, 'quality-report.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  console.log(
    `Verification ${report.passed ? 'PASSED' : 'FAILED'}: ${checks.length - failedChecks.length}/${checks.length} checks passed.`,
  );
  console.log(
    `Summary: ${counts.species} species, ${counts.forms} forms, ${counts.types} types, ` +
      `${counts.legendary} legendary, ${counts.mythical} mythical, images=${imagesSummary ? 'checked' : 'not generated'}.`,
  );
  if (!report.passed) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
