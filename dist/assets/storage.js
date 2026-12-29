// 本地存储层：收藏、抽取历史、抽取计数与每日挑战成绩。
// 仅保存在当前浏览器，清除站点数据会丢失，因此界面不得承诺云端同步。

const KEYS = {
  collection: 'dexshuffle_collection_v1',
  history: 'dexshuffle_history_v1',
  draws: 'dexshuffle_stats_v1',
  challenge: 'dexshuffle_challenge_v1',
};

const COLLECTION_LIMIT = 4000;
const HISTORY_LIMIT = 30;

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function storageAvailable() {
  try {
    const probe = '__dexshuffle_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export function getCollection() {
  const list = readJson(KEYS.collection, []);
  if (!Array.isArray(list)) return [];
  return list.filter(
    (item) => item && Number.isInteger(item.pokemonId) && typeof item.shiny === 'boolean',
  );
}

export function isCollected(pokemonId, shiny = false) {
  return getCollection().some((item) => item.pokemonId === pokemonId && item.shiny === shiny);
}

export function addToCollection(pokemonId, shiny = false) {
  const list = getCollection();
  if (list.some((item) => item.pokemonId === pokemonId && item.shiny === shiny)) return false;
  list.push({ pokemonId, shiny, collectedAt: new Date().toISOString() });
  writeJson(KEYS.collection, list.slice(-COLLECTION_LIMIT));
  return true;
}

export function removeFromCollection(pokemonId, shiny = false) {
  const list = getCollection();
  const next = list.filter((item) => !(item.pokemonId === pokemonId && item.shiny === shiny));
  if (next.length === list.length) return false;
  writeJson(KEYS.collection, next);
  return true;
}

export function toggleCollection(pokemonId, shiny = false) {
  if (isCollected(pokemonId, shiny)) {
    removeFromCollection(pokemonId, shiny);
    return false;
  }
  addToCollection(pokemonId, shiny);
  return true;
}

export function clearCollection() {
  writeJson(KEYS.collection, []);
}

export function getHistory() {
  const list = readJson(KEYS.history, []);
  return Array.isArray(list)
    ? list.filter((item) => item && Number.isInteger(item.pokemonId))
    : [];
}

export function pushHistory(pokemonId, shiny = false) {
  const list = getHistory();
  list.push({ pokemonId, shiny: Boolean(shiny), at: new Date().toISOString() });
  writeJson(KEYS.history, list.slice(-HISTORY_LIMIT));
  return getHistory();
}

export function clearHistory() {
  writeJson(KEYS.history, []);
}

export function getDrawCount() {
  const value = readJson(KEYS.draws, { draws: 0 });
  return Number.isFinite(value?.draws) ? value.draws : 0;
}

export function bumpDrawCount(amount = 1) {
  const next = getDrawCount() + amount;
  writeJson(KEYS.draws, { draws: next });
  return next;
}

export function getChallengeRecord(dateKey) {
  const all = readJson(KEYS.challenge, {});
  const record = all?.[dateKey];
  if (!record || !Number.isFinite(record.score)) return null;
  return record;
}

export function saveChallengeRecord(dateKey, record) {
  const all = readJson(KEYS.challenge, {});
  const previous = all?.[dateKey];
  if (previous && previous.score >= record.score) return previous;
  all[dateKey] = { score: record.score, total: record.total, at: new Date().toISOString() };
  writeJson(KEYS.challenge, all);
  return all[dateKey];
}

export const STORAGE_KEYS = KEYS;
