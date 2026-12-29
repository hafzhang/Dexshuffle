// 每日挑战：以日期为种子生成当天固定的 10 道剪影题，本地记录最好成绩。

import {
  copyText,
  escapeHtml,
  loadPokemon,
  showToast,
  typeBadgeHtml,
} from './shared.js';
import { getChallengeRecord, saveChallengeRecord } from './storage.js';
import { trackChallengeCompleted } from './analytics.js';

const TOTAL = 10;
const OPTIONS = 4;

const els = {
  date: document.getElementById('challenge-date'),
  progressText: document.getElementById('challenge-progress-text'),
  progress: document.getElementById('challenge-progress'),
  stage: document.getElementById('challenge-stage'),
  score: document.getElementById('challenge-score'),
};

const state = {
  pokemon: [],
  questions: [],
  index: 0,
  score: 0,
  answered: false,
  finished: false,
  dateKey: '',
};

function todayKey() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function hashSeed(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(array, rng) {
  const copy = array.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuestions(dateKey) {
  const rng = mulberry32(hashSeed(`dexshuffle-${dateKey}`));
  const pool = seededShuffle(state.pokemon, rng).slice(0, TOTAL);
  return pool.map((answer) => {
    const sameGen = state.pokemon.filter(
      (candidate) => candidate.id !== answer.id && candidate.gen === answer.gen,
    );
    const fallback = state.pokemon.filter((candidate) => candidate.id !== answer.id);
    const distractors = seededShuffle(sameGen.length >= OPTIONS - 1 ? sameGen : fallback, rng).slice(0, OPTIONS - 1);
    const options = seededShuffle([answer, ...distractors], rng);
    return { answer, options };
  });
}

function setProgress() {
  const percent = state.finished ? 100 : Math.round((state.index / TOTAL) * 100);
  els.progress.style.width = `${percent}%`;
  els.progressText.textContent = state.finished
    ? `Finished · ${state.score} / ${TOTAL}`
    : `Question ${Math.min(state.index + 1, TOTAL)} of ${TOTAL}`;
}

function renderIntro() {
  els.stage.hidden = false;
  const record = getChallengeRecord(state.dateKey);
  const best = record ? `Your best today: <strong>${record.score} / ${TOTAL}</strong>` : 'No score saved for today yet.';
  els.stage.innerHTML = `
    <div class="challenge-intro">
      <p>Ten silhouettes, four names each. Everyone playing on <strong>${escapeHtml(state.dateKey)}</strong> gets the same questions.</p>
      <p class="muted">${best}</p>
      <button type="button" class="button button-primary" id="challenge-start">Start challenge</button>
    </div>`;
  els.score.textContent = '';
  els.progressText.textContent = 'Ready to start';
  els.progress.style.width = '0%';
  els.stage.querySelector('#challenge-start')?.addEventListener('click', start);
}

function start() {
  state.index = 0;
  state.score = 0;
  state.finished = false;
  state.answered = false;
  setProgress();
  renderQuestion();
}

function renderQuestion() {
  const current = state.questions[state.index];
  if (!current) {
    renderResult();
    return;
  }
  const { answer, options } = current;
  els.stage.hidden = false;
  els.stage.innerHTML = `
    <div class="quiz-card challenge-card">
      <div class="challenge-media">
        <img id="challenge-image" class="challenge-image is-silhouette" src="${escapeHtml(answer.sprite)}" alt="Silhouette of an unknown Pokémon" width="475" height="475" decoding="async">
      </div>
      <div class="challenge-options" role="group" aria-label="Answer options">
        ${options
          .map(
            (option) =>
              `<button type="button" class="challenge-option" data-id="${option.id}">${escapeHtml(option.name)}</button>`,
          )
          .join('')}
      </div>
      <div class="challenge-feedback" id="challenge-feedback" aria-live="polite"></div>
    </div>`;
  els.score.textContent = `Score: ${state.score} / ${TOTAL}`;
  state.answered = false;

  els.stage.querySelectorAll('.challenge-option').forEach((button) => {
    button.addEventListener('click', () => answerQuestion(Number(button.dataset.id)));
  });
}

function answerQuestion(selectedId) {
  if (state.answered) return;
  state.answered = true;
  const current = state.questions[state.index];
  const correct = selectedId === current.answer.id;
  if (correct) state.score += 1;

  const image = document.getElementById('challenge-image');
  if (image) {
    image.classList.remove('is-silhouette');
    image.alt = `${current.answer.name} official artwork`;
  }

  els.stage.querySelectorAll('.challenge-option').forEach((button) => {
    const id = Number(button.dataset.id);
    button.disabled = true;
    if (id === current.answer.id) button.classList.add('is-correct');
    else if (id === selectedId) button.classList.add('is-wrong');
  });

  const feedback = document.getElementById('challenge-feedback');
  if (feedback) {
    feedback.innerHTML = `
      <p class="challenge-verdict ${correct ? 'is-correct' : 'is-wrong'}">${correct ? 'Correct!' : 'Not quite.'} It's <strong>${escapeHtml(current.answer.name)}</strong>.</p>
      <div class="type-row">${current.answer.types.map(typeBadgeHtml).join('')}</div>
      <div class="result-actions">
        <a class="button button-secondary" href="/pokemon/${escapeHtml(current.answer.slug)}/">View ${escapeHtml(current.answer.name)}</a>
        <button type="button" class="button button-primary" id="challenge-next">${state.index + 1 >= TOTAL ? 'See result' : 'Next question'}</button>
      </div>`;
    feedback.querySelector('#challenge-next')?.addEventListener('click', () => {
      state.index += 1;
      setProgress();
      if (state.index >= TOTAL) renderResult();
      else renderQuestion();
    });
  }
  els.score.textContent = `Score: ${state.score} / ${TOTAL}`;
  setProgress();
}

function renderResult() {
  state.finished = true;
  setProgress();
  const record = saveChallengeRecord(state.dateKey, { score: state.score, total: TOTAL });
  trackChallengeCompleted({ score: state.score, total: TOTAL });
  const shareText = `I scored ${state.score}/${TOTAL} in the DexShuffle Daily Pokémon Challenge (${state.dateKey}). Can you beat it? ${location.origin}/daily-challenge/`;
  els.stage.innerHTML = `
    <div class="challenge-result">
      <span class="eyebrow">${escapeHtml(state.dateKey)}</span>
      <h3>${state.score} / ${TOTAL}</h3>
      <p>${state.score === TOTAL ? 'Perfect run — every silhouette solved.' : state.score >= 7 ? 'Strong run. Try again for a perfect score.' : 'Good start. Restart to memorise the silhouettes.'}</p>
      <p class="muted">Best saved today: ${record?.score ?? state.score} / ${TOTAL}</p>
      <div class="result-actions">
        <button type="button" class="button button-primary" id="challenge-restart">Play again</button>
        <button type="button" class="button button-secondary" id="challenge-share">Share result</button>
        <a class="button button-secondary" href="/collection/">Open Collection</a>
      </div>
    </div>`;
  els.score.textContent = `Final score: ${state.score} / ${TOTAL}`;
  els.stage.querySelector('#challenge-restart')?.addEventListener('click', start);
  els.stage.querySelector('#challenge-share')?.addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'DexShuffle Daily Challenge', text: shareText, url: location.href });
        return;
      } catch {
        // 回退到复制
      }
    }
    const ok = await copyText(shareText);
    showToast(ok ? 'Result copied' : 'Copy the result from the dialog');
  });
}

async function init() {
  state.dateKey = todayKey();
  els.date.textContent = `Daily challenge · ${state.dateKey}`;
  try {
    state.pokemon = await loadPokemon({ gen: 'all' });
  } catch {
    els.stage.innerHTML = '<p class="muted">Couldn\'t load Pokémon data. Check your connection and reload the page.</p>';
    return;
  }
  state.questions = buildQuestions(state.dateKey);
  renderIntro();
  setProgress();
}

init();
