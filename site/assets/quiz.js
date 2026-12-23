// Quiz 页：10 题加权计分、固定顺序破平、属性池均匀抽取与分享。

import {
  announce,
  createResultCard,
  escapeHtml,
  getQuery,
  loadPokemon,
  randomInt,
  renderError,
  typeName,
  updateUrl,
  TYPE_META,
  TYPE_ORDER,
} from './shared.js';
import { QUIZ_QUESTIONS, QUIZ_TYPE_ORDER } from './content.js';

const PATH = '/which-pokemon-are-you/';

const els = {
  app: document.getElementById('quiz-app'),
  intro: document.getElementById('quiz-intro'),
  stage: document.getElementById('quiz-stage'),
  start: document.getElementById('quiz-start'),
  loadNote: document.getElementById('quiz-load-note'),
};

const state = {
  allPokemon: null,
  loading: true,
  stage: 'intro',
  answers: Array(10).fill(null),
  currentIndex: 0,
  scores: null,
  winnerType: null,
  pokemon: null,
  sharedOnly: false,
  shiny: false,
  pendingAnswers: null,
  pendingType: null,
  pendingResultId: null,
};

function parseUrl() {
  const query = getQuery();
  const rawAnswers = query.get('a');
  if (rawAnswers && /^[0-3]{10}$/.test(rawAnswers)) {
    state.pendingAnswers = [...rawAnswers].map(Number);
  }
  const rawType = (query.get('type') || '').trim().toLowerCase();
  if (TYPE_ORDER.includes(rawType)) state.pendingType = rawType;
  const rawResult = Number(query.get('r'));
  if (Number.isInteger(rawResult) && rawResult >= 1 && rawResult <= 1025) {
    state.pendingResultId = rawResult;
  }
  state.shiny = query.get('shiny') === '1';
}

function scoreAnswers(answers) {
  const scores = Object.fromEntries(QUIZ_TYPE_ORDER.map((type) => [type, 0]));
  answers.forEach((choice, index) => {
    const option = QUIZ_QUESTIONS[index]?.options?.[choice];
    if (!option) return;
    scores[option.primary] += 2;
    scores[option.secondary] += 1;
  });
  return scores;
}

function pickWinner(scores) {
  let best = QUIZ_TYPE_ORDER[0];
  for (const type of QUIZ_TYPE_ORDER) {
    if (scores[type] > scores[best]) best = type;
  }
  return best;
}

function poolForType(type) {
  return state.allPokemon.filter((pokemon) => pokemon.types.includes(type));
}

function writeUrl() {
  const entries = [];
  if (state.shiny) entries.push(['shiny', '1']);
  if (state.stage !== 'intro' && state.answers.every((answer) => answer !== null)) {
    entries.push(['a', state.answers.join('')]);
  }
  if (state.winnerType) entries.push(['type', state.winnerType]);
  if (state.pokemon) entries.push(['r', state.pokemon.id]);
  updateUrl(PATH, entries);
}

function showIntro() {
  state.stage = 'intro';
  els.intro.hidden = false;
  els.stage.hidden = true;
  els.stage.innerHTML = '';
  els.start.disabled = state.loading || !state.allPokemon;
  els.start.textContent = state.loading ? 'Loading quiz data…' : 'Start quiz';
  els.loadNote.hidden = !state.loading;
  if (state.loading) els.loadNote.textContent = 'Loading Pokémon data…';
}

function renderQuestion() {
  state.stage = 'question';
  els.intro.hidden = true;
  els.stage.hidden = false;
  const index = state.currentIndex;
  const question = QUIZ_QUESTIONS[index];
  const selected = state.answers[index];
  const progress = ((index + 1) / QUIZ_QUESTIONS.length) * 100;

  els.stage.innerHTML = `
    <div class="quiz-progress">
      <span>Question ${index + 1} of ${QUIZ_QUESTIONS.length}</span>
      <span>${Math.round(progress)}%</span>
    </div>
    <div class="progress-track" role="progressbar" aria-label="Quiz progress" aria-valuemin="1" aria-valuemax="${QUIZ_QUESTIONS.length}" aria-valuenow="${index + 1}">
      <span style="width:${progress}%"></span>
    </div>
    <h2 class="quiz-question" id="quiz-question" tabindex="-1">${escapeHtml(question.question)}</h2>
    <div class="quiz-options" role="radiogroup" aria-labelledby="quiz-question">
      ${question.options
        .map(
          (option, optionIndex) => `
        <label class="quiz-option">
          <input type="radio" name="quiz-option" value="${optionIndex}" ${selected === optionIndex ? 'checked' : ''}>
          <span>${escapeHtml(option.text)}</span>
        </label>`,
        )
        .join('')}
    </div>
    <div class="quiz-nav">
      <button type="button" class="button button-secondary" id="quiz-back" ${index === 0 ? 'disabled' : ''}>Back</button>
      <button type="button" class="button button-primary" id="quiz-next" ${selected === null ? 'disabled' : ''}>
        ${index === QUIZ_QUESTIONS.length - 1 ? 'See my result' : 'Next'}
      </button>
    </div>
  `;

  const heading = document.getElementById('quiz-question');
  heading?.focus();

  const radios = [...els.stage.querySelectorAll('input[name="quiz-option"]')];
  const next = document.getElementById('quiz-next');
  const back = document.getElementById('quiz-back');
  for (const radio of radios) {
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      state.answers[index] = Number(radio.value);
      next.disabled = false;
    });
  }
  back.addEventListener('click', () => {
    if (state.currentIndex <= 0) return;
    state.currentIndex -= 1;
    renderQuestion();
  });
  next.addEventListener('click', () => {
    if (state.answers[index] === null) return;
    if (index === QUIZ_QUESTIONS.length - 1) {
      finishQuiz();
    } else {
      state.currentIndex += 1;
      renderQuestion();
    }
  });
}

function scoreBarsHtml(scores) {
  if (!scores) return '';
  const ranked = Object.entries(scores)
    .sort((a, b) => b[1] - a[1] || QUIZ_TYPE_ORDER.indexOf(a[0]) - QUIZ_TYPE_ORDER.indexOf(b[0]))
    .slice(0, 3);
  return `
    <div class="score-bars" aria-label="Top type scores">
      ${ranked
        .map(([type, score]) => {
          const width = Math.max(4, (score / 30) * 100);
          return `
          <div class="score-row">
            <span class="score-name">${escapeHtml(typeName(type))}</span>
            <span class="score-value">${score}</span>
            <span class="score-track" aria-hidden="true"><span style="width:${width.toFixed(1)}%;background:${TYPE_META[type]?.color || '#4f46e5'}"></span></span>
          </div>`;
        })
        .join('')}
    </div>`;
}

function renderResult() {
  state.stage = 'result';
  els.intro.hidden = true;
  els.stage.hidden = false;
  const winner = state.winnerType;
  const pokemon = state.pokemon;
  const poolSize = poolForType(winner).length;
  const topScore = state.scores ? state.scores[winner] : null;
  const note = state.scores
    ? `Your answers put ${typeName(winner)} on top with ${topScore} of 30 points. The Pokémon below was drawn uniformly from all ${poolSize} ${typeName(winner)}-type species.`
    : `This shared result is a ${typeName(winner)}-type match. The Pokémon below belongs to that type.`;

  els.stage.innerHTML = `
    <div class="quiz-result">
      <h2 id="quiz-result-heading" tabindex="-1">
        Your Pokémon type is <span class="type-badge type-${escapeHtml(winner)}">${escapeHtml(typeName(winner))}</span>
      </h2>
      <p class="quiz-result-note">${escapeHtml(note)}</p>
      ${scoreBarsHtml(state.scores)}
      <div id="quiz-result-card"></div>
    </div>
  `;

  const card = createResultCard(pokemon, {
    headingLevel: 'h3',
    shiny: state.shiny,
    showPickAgain: false,
    onShinyChange: (shiny) => {
      state.shiny = shiny;
      writeUrl();
    },
  });
  const actions = card.querySelector('.result-actions');
  if (navigator.share) {
    const shareButton = document.createElement('button');
    shareButton.type = 'button';
    shareButton.className = 'button button-secondary';
    shareButton.textContent = 'Share result';
    shareButton.addEventListener('click', async () => {
      try {
        await navigator.share({
          title: 'Which Pokémon Are You?',
          text: `I got ${pokemon.name} (${typeName(winner)} type) in the Which Pokémon Are You quiz!`,
          url: location.href,
        });
      } catch {
        // 用户取消分享时不做处理
      }
    });
    actions.appendChild(shareButton);
  }
  const retake = document.createElement('button');
  retake.type = 'button';
  retake.className = 'button button-primary';
  retake.id = 'quiz-retake';
  retake.textContent = 'Retake quiz';
  retake.addEventListener('click', retakeQuiz);
  actions.appendChild(retake);

  document.getElementById('quiz-result-card').replaceChildren(card);
  const heading = document.getElementById('quiz-result-heading');
  heading?.focus();
  writeUrl();
  announce(`Your Pokémon type is ${typeName(winner)}. Your Pokémon is ${pokemon.name}.`);
}

function finishQuiz() {
  if (!state.allPokemon || state.answers.some((answer) => answer === null)) return;
  const scores = scoreAnswers(state.answers);
  const winner = pickWinner(scores);
  const pool = poolForType(winner);
  if (!pool.length) return;
  state.scores = scores;
  state.winnerType = winner;
  state.pokemon = pool[randomInt(pool.length)];
  state.sharedOnly = false;
  renderResult();
}

function retakeQuiz() {
  state.answers = Array(10).fill(null);
  state.currentIndex = 0;
  state.scores = null;
  state.winnerType = null;
  state.pokemon = null;
  state.sharedOnly = false;
  state.shiny = false;
  writeUrl();
  showIntro();
  els.start.focus();
}

function initEvents() {
  els.start.addEventListener('click', () => {
    if (state.loading || !state.allPokemon) return;
    state.answers = Array(10).fill(null);
    state.currentIndex = 0;
    state.scores = null;
    state.winnerType = null;
    state.pokemon = null;
    state.sharedOnly = false;
    renderQuestion();
  });
}

function applyPendingUrl() {
  if (state.pendingAnswers) {
    state.answers = state.pendingAnswers;
    state.currentIndex = QUIZ_QUESTIONS.length - 1;
    state.pendingAnswers = null;
    const scores = scoreAnswers(state.answers);
    const winner = pickWinner(scores);
    const pool = poolForType(winner);
    let pokemon = state.pendingResultId
      ? pool.find((entry) => entry.id === state.pendingResultId)
      : null;
    if (!pokemon) pokemon = pool[randomInt(pool.length)];
    state.scores = scores;
    state.winnerType = winner;
    state.pokemon = pokemon;
    state.sharedOnly = false;
    renderResult();
    return true;
  }
  if (state.pendingType && state.pendingResultId) {
    const pool = poolForType(state.pendingType);
    const pokemon = pool.find((entry) => entry.id === state.pendingResultId);
    if (pokemon) {
      state.scores = null;
      state.winnerType = state.pendingType;
      state.pokemon = pokemon;
      state.sharedOnly = true;
      state.answers = Array(10).fill(null);
      renderResult();
      return true;
    }
  }
  return false;
}

async function init() {
  parseUrl();
  showIntro();
  initEvents();
  try {
    const data = await loadPokemon({ gen: 'all' });
    state.allPokemon = data;
    state.loading = false;
    showIntro();
    if (!applyPendingUrl()) {
      writeUrl();
    }
  } catch {
    state.loading = false;
    els.start.disabled = true;
    els.start.textContent = 'Quiz unavailable';
    els.loadNote.hidden = false;
    els.loadNote.textContent = "Couldn't load Pokémon data. Check your connection and reload the page.";
    renderError(els.stage, 'Check your connection and reload the page.');
  }
}

init();
