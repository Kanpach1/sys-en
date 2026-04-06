/**
 * システム英単語 ミニマルフレーズ テスト
 * Quiz logic and list rendering
 */

let allWords = [];

// ── Fetch data ────────────────────────────────────────────────
async function loadWords() {
  const res = await fetch('data/words.json');
  const data = await res.json();
  allWords = data.words;
  renderList(allWords);
}

// ── Navigation ────────────────────────────────────────────────
function showView(viewId) {
  document.querySelectorAll('.view').forEach(v => v.style.display = 'none');
  document.getElementById(viewId).style.display = 'block';
  document.querySelectorAll('header nav button').forEach(b => {
    b.classList.toggle('active', b.dataset.view === viewId);
  });
}

// ── List View ─────────────────────────────────────────────────
function renderList(words) {
  const container = document.getElementById('word-list-container');
  const countEl = document.getElementById('word-count');
  countEl.textContent = `${words.length} 語`;
  container.innerHTML = '';

  if (words.length === 0) {
    container.innerHTML = '<p style="color:#888;padding:16px;">該当する単語がありません。</p>';
    return;
  }

  words.forEach(w => {
    const card = document.createElement('div');
    card.className = 'word-card';
    card.dataset.section = w.section;
    card.innerHTML = `
      <div>
        <span class="word">${escHtml(w.word)}</span>
        <span class="part-badge">${escHtml(w.part)}</span>
      </div>
      <div class="meaning">${escHtml(w.meaning)}</div>
      <div class="phrase">${escHtml(w.phrase)}</div>
      <div class="phrase-ja">${escHtml(w.phraseJa)}</div>
    `;
    container.appendChild(card);
  });
}

function filterList() {
  const query = document.getElementById('search-input').value.trim().toLowerCase();
  const section = document.getElementById('section-filter').value;

  const filtered = allWords.filter(w => {
    const matchSection = section === 'all' || String(w.section) === section;
    const matchQuery = !query ||
      w.word.toLowerCase().includes(query) ||
      w.meaning.includes(query) ||
      w.phrase.toLowerCase().includes(query);
    return matchSection && matchQuery;
  });

  renderList(filtered);
}

// ── Test / Quiz ───────────────────────────────────────────────
let quizWords = [];
let quizIndex = 0;
let quizScore = 0;
let quizResults = [];
let quizMode = 'en-ja'; // 'en-ja' | 'ja-en' | 'phrase'

function buildChoices(correctWord, pool, count = 4) {
  const wrong = pool
    .filter(w => w.id !== correctWord.id)
    .sort(() => Math.random() - 0.5)
    .slice(0, count - 1);
  const choices = [...wrong, correctWord].sort(() => Math.random() - 0.5);
  return choices;
}

function startQuiz() {
  const sectionVal = document.getElementById('quiz-section').value;
  const countVal = parseInt(document.getElementById('quiz-count').value, 10);
  quizMode = document.getElementById('quiz-mode').value;

  let pool = sectionVal === 'all'
    ? allWords
    : allWords.filter(w => String(w.section) === sectionVal);

  if (pool.length < 4) {
    alert('単語数が少なすぎます。別のセクションを選択してください。');
    return;
  }

  quizWords = pool.sort(() => Math.random() - 0.5).slice(0, Math.min(countVal, pool.length));
  quizIndex = 0;
  quizScore = 0;
  quizResults = [];

  document.getElementById('test-settings').style.display = 'none';
  document.querySelector('.quiz-container').classList.add('active');
  document.querySelector('.results-container').classList.remove('active');

  renderQuestion();
}

function renderQuestion() {
  const word = quizWords[quizIndex];
  const total = quizWords.length;

  // Progress
  document.querySelector('.progress-bar').style.width = `${(quizIndex / total) * 100}%`;
  document.getElementById('quiz-current').textContent = quizIndex + 1;
  document.getElementById('quiz-total').textContent = total;
  document.getElementById('quiz-score-display').textContent = quizScore;

  // Question text
  const modeLabel = document.getElementById('quiz-mode-label');
  const questionEl = document.getElementById('quiz-question');
  const questionSub = document.getElementById('quiz-question-sub');

  if (quizMode === 'en-ja') {
    modeLabel.textContent = '英語 → 日本語';
    questionEl.textContent = word.word;
    questionSub.textContent = `${word.phrase}`;
  } else if (quizMode === 'ja-en') {
    modeLabel.textContent = '日本語 → 英語';
    questionEl.textContent = word.meaning;
    questionSub.textContent = `${word.phraseJa}`;
  } else {
    modeLabel.textContent = 'フレーズ → 単語';
    questionEl.textContent = word.phrase.replace(new RegExp(`\\b${word.word}\\b`, 'i'), '___');
    questionSub.textContent = word.phraseJa;
  }

  // Choices
  const choicesEl = document.getElementById('choices');
  choicesEl.innerHTML = '';
  const choices = buildChoices(word, allWords);

  choices.forEach(c => {
    const btn = document.createElement('button');
    btn.className = 'choice-btn';
    btn.textContent = quizMode === 'en-ja' ? c.meaning : c.word;
    btn.addEventListener('click', () => checkAnswer(c, word, choices));
    choicesEl.appendChild(btn);
  });

  // Reset feedback
  const fb = document.getElementById('feedback');
  fb.textContent = '';
  fb.className = 'feedback';
  document.getElementById('btn-next').style.display = 'none';
}

function checkAnswer(selected, correct, choices) {
  const allBtns = document.querySelectorAll('.choice-btn');
  allBtns.forEach(b => b.disabled = true);

  const isCorrect = selected.id === correct.id;
  if (isCorrect) quizScore++;

  // Highlight buttons
  allBtns.forEach((btn, i) => {
    if (choices[i].id === correct.id) btn.classList.add('correct');
    else if (choices[i].id === selected.id && !isCorrect) btn.classList.add('wrong');
  });

  const fb = document.getElementById('feedback');
  if (isCorrect) {
    fb.textContent = '✓ 正解！';
    fb.className = 'feedback correct';
  } else {
    const correctAnswer = quizMode === 'en-ja' ? correct.meaning : correct.word;
    fb.textContent = `✗ 不正解 — 正解: ${correctAnswer}`;
    fb.className = 'feedback wrong';
  }

  quizResults.push({ word: correct, selected, isCorrect });
  document.getElementById('btn-next').style.display = 'inline-block';
}

function nextQuestion() {
  quizIndex++;
  if (quizIndex >= quizWords.length) {
    showResults();
  } else {
    renderQuestion();
  }
}

function showResults() {
  document.querySelector('.quiz-container').classList.remove('active');
  document.querySelector('.results-container').classList.add('active');

  const total = quizWords.length;
  const pct = Math.round((quizScore / total) * 100);
  document.getElementById('final-score').textContent = `${quizScore} / ${total}`;
  document.getElementById('final-pct').textContent = `${pct}%`;

  const detail = document.getElementById('results-detail');
  detail.innerHTML = '';

  quizResults.forEach(r => {
    const row = document.createElement('div');
    row.className = `result-row ${r.isCorrect ? 'correct-row' : 'wrong-row'}`;
    const answerText = quizMode === 'en-ja' ? r.selected.meaning : r.selected.word;
    const correctText = quizMode === 'en-ja' ? r.word.meaning : r.word.word;
    row.innerHTML = `
      <span class="icon">${r.isCorrect ? '✓' : '✗'}</span>
      <span class="q-word">${escHtml(r.word.word)}</span>
      <span class="q-phrase">${escHtml(r.word.phrase)}</span>
      <span class="q-answer">${escHtml(r.isCorrect ? correctText : `${answerText} → ${correctText}`)}</span>
    `;
    detail.appendChild(row);
  });
}

function retryQuiz() {
  document.querySelector('.results-container').classList.remove('active');
  document.getElementById('test-settings').style.display = 'block';
}

// ── Utility ───────────────────────────────────────────────────
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Boot ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadWords();

  // Nav buttons
  document.querySelectorAll('header nav button').forEach(btn => {
    btn.addEventListener('click', () => showView(btn.dataset.view));
  });

  // List filters
  document.getElementById('search-input').addEventListener('input', filterList);
  document.getElementById('section-filter').addEventListener('change', filterList);

  // Quiz controls
  document.getElementById('btn-start-quiz').addEventListener('click', startQuiz);
  document.getElementById('btn-next').addEventListener('click', nextQuestion);
  document.getElementById('btn-retry').addEventListener('click', retryQuiz);
  document.getElementById('btn-back').addEventListener('click', retryQuiz);
});
