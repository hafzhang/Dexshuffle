// 轻量分析层：只有页面加载了 gtag 时才发送事件，否则静默跳过。
// 不采集个人信息，仅发送页面内行为与 Pokémon 公开字段。

function send(name, params) {
  if (typeof window.gtag !== 'function') return;
  try {
    window.gtag('event', name, params);
  } catch {
    // 分析失败不影响功能
  }
}

export function trackPokemonGenerated({ pokemon, source, filters } = {}) {
  if (!pokemon) return;
  send('pokemon_generated', {
    pokemon_id: pokemon.id,
    pokemon_name: pokemon.name,
    generation: pokemon.gen,
    pokemon_type: pokemon.types.join('/'),
    source: source || 'unknown',
    gen_filter: filters?.gen || 'all',
  });
}

export function trackReroll({ pokemon, source } = {}) {
  if (!pokemon) return;
  send('pokemon_rerolled', {
    pokemon_id: pokemon.id,
    generation: pokemon.gen,
    pokemon_type: pokemon.types.join('/'),
    source: source || 'unknown',
  });
}

export function trackCollected({ pokemon, shiny = false, removed = false } = {}) {
  if (!pokemon) return;
  send(removed ? 'pokemon_removed' : 'pokemon_collected', {
    pokemon_id: pokemon.id,
    generation: pokemon.gen,
    pokemon_type: pokemon.types.join('/'),
    shiny: Boolean(shiny),
  });
}

export function trackDetailsViewed({ pokemon } = {}) {
  if (!pokemon) return;
  send('pokemon_details_viewed', {
    pokemon_id: pokemon.id,
    generation: pokemon.gen,
    pokemon_type: pokemon.types.join('/'),
  });
}

export function trackShare({ source, pokemon } = {}) {
  send('share_clicked', {
    source: source || 'unknown',
    pokemon_id: pokemon?.id ?? null,
  });
}

export function trackQuizStarted() {
  send('quiz_started', {});
}

export function trackQuizCompleted({ type, score } = {}) {
  send('quiz_completed', { result_type: type || null, score: score ?? null });
}

export function trackSpinnerUsed({ segments } = {}) {
  send('spinner_used', { segments: segments ?? null });
}

export function trackCollectionViewed({ size } = {}) {
  send('collection_viewed', { size: size ?? null });
}

export function trackChallengeCompleted({ score, total } = {}) {
  send('challenge_completed', { score: score ?? 0, total: total ?? 0 });
}
