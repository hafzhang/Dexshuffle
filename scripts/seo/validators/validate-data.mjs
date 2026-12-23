// 构建前校验数据完整性，避免生成缺字段的详情页或失效图片。

import { existsSync } from 'node:fs';
import path from 'node:path';
import { TYPE_META, TYPE_ORDER } from '../../../site/assets/content.js';
import { GEN_REGIONS } from '../html-utils.mjs';

export function validateSourceData(pokemon, manifest, { publicDir }) {
  const errors = [];

  if (!Array.isArray(pokemon) || !pokemon.length) {
    errors.push('data/pokemon.json must be a non-empty array');
  }
  if (manifest?.counts?.species !== pokemon.length) {
    errors.push(`manifest.counts.species (${manifest?.counts?.species}) does not match pokemon.json (${pokemon.length})`);
  }

  const ids = new Set();
  const slugs = new Set();
  const genCounts = new Map();

  for (const entry of pokemon) {
    if (ids.has(entry.id)) errors.push(`Duplicate Pokémon id: ${entry.id}`);
    ids.add(entry.id);

    if (!entry.slug) {
      errors.push(`Missing slug for Pokémon id ${entry.id}`);
    } else if (slugs.has(entry.slug)) {
      errors.push(`Duplicate Pokémon slug: ${entry.slug}`);
    } else {
      slugs.add(entry.slug);
    }

    if (!GEN_REGIONS[entry.gen]) {
      errors.push(`Invalid generation for ${entry.name}: ${entry.gen}`);
    } else {
      genCounts.set(entry.gen, (genCounts.get(entry.gen) || 0) + 1);
    }

    if (!Array.isArray(entry.types) || !entry.types.length) {
      errors.push(`Missing types for ${entry.name}`);
    } else {
      for (const type of entry.types) {
        if (!TYPE_META[type]) errors.push(`Unknown type "${type}" for ${entry.name}`);
      }
    }

    for (const field of ['name', 'dexNumber', 'flavorText', 'genus', 'sprite', 'shinySprite']) {
      if (!entry[field]) errors.push(`Missing ${field} for Pokémon id ${entry.id}`);
    }

    if (!entry.stats || !Number.isFinite(entry.stats.total)) {
      errors.push(`Missing stats for ${entry.name}`);
    }
    if (!Array.isArray(entry.abilities) || !entry.abilities.length) {
      errors.push(`Missing abilities for ${entry.name}`);
    }
    if (!Array.isArray(entry.forms) || !entry.forms.length) {
      errors.push(`Missing forms for ${entry.name}`);
    }

    for (const image of [entry.sprite, entry.shinySprite]) {
      if (image) {
        const file = path.join(publicDir, image.replace(/^\//, ''));
        if (!existsSync(file)) errors.push(`Missing image for ${entry.name}: ${image}`);
      }
    }
  }

  for (let gen = 1; gen <= 9; gen += 1) {
    if (!genCounts.get(gen)) errors.push(`Generation ${gen} has no Pokémon`);
    if (manifest?.generationCounts?.[String(gen)] !== genCounts.get(gen)) {
      errors.push(
        `Generation ${gen} count mismatch: manifest=${manifest?.generationCounts?.[String(gen)]}, data=${genCounts.get(gen)}`,
      );
    }
  }

  for (const type of TYPE_ORDER) {
    if (!TYPE_META[type]) errors.push(`Missing TYPE_META for ${type}`);
  }

  if (errors.length) {
    throw new Error(`Source data validation failed (${errors.length}):\n- ${errors.slice(0, 30).join('\n- ')}`);
  }
  console.log(`[validate:data] ${pokemon.length} species, ${slugs.size} unique slugs, ${ids.size} unique ids`);
}
