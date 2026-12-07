import { questionBanks } from './practice-questions.js';

export const storage = {
  read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  },
  write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch { return false; }
  },
};

function mountQuiz(root) {
  const bank = questionBanks[root.dataset.quiz];
  if (!bank?.length) return;
  const key = 'english-class-2026:quiz:' + root.dataset.quiz;
  const all = bank.map((_, index) => index);
  const fresh = () => ({ results: {}, sequence: all, position: 0, answer: null, checked: false });
  const saved = storage.read(key, null);
  const state = saved && Array.isArray(saved.sequence) && saved.sequence.length &&
    saved.sequence.every(index => all.includes(index)) && Number.isInteger(saved.position) &&
    saved.position >= 0 && saved.position <= saved.sequence.length && saved.results ?
    saved : fresh();
  const form = root.querySelector('form');
  const heading = root.querySelector('legend');
  const choices = root.querySelector('.choice-list');
  const hint = root.querySelector('details');
  const feedback = root.querySelector('.quiz-feedback');
  const progress = root.querySelector('progress');
  const count = root.querySelector('.quiz-count');
  const marker = root.querySelector('.quiz-marker');
  const check = root.querySelector('[data-check]');
  const next = root.querySelector('[data-next]');
  const again = root.querySelector('[data-retry]');
  const restart = root.querySelector('[data-restart]');
  const end = root.querySelector('.quiz-end');
  const storageStatus = root.querySelector('.storage-status');
  function persist() {
    const savedLocally = storage.write(key, state);
    storageStatus.textContent = savedLocally ? 'Progress saved in this browser.' : 'Progress is available while this page is open.';
  }
  function updateProgress() {
    const solved = all.filter(index => state.results[index] === 'correct').length;
    progress.max = bank.length;
    progress.value = solved;
    count.textContent = `${solved} of ${bank.length} correct`;
  }
  function missed() {
    return all.filter(index => state.results[index] === 'missed');
  }
  function gradeAnswer() {
    const item = bank[state.sequence[state.position]];
    const right = state.answer === item.correct;
    feedback.textContent = right ? `Correct. ${item.explanation}` : 'Try again. Use the hint or choose a different answer.';
    check.disabled = right;
    next.disabled = false;
  }
  function showQuestion(moveFocus = false) {
    const finished = state.position >= state.sequence.length;
    form.hidden = finished;
    end.hidden = !finished;
    again.hidden = !finished || !missed().length;
    restart.hidden = !finished;
    updateProgress();
    feedback.textContent = '';
    if (finished) {
      end.querySelector('p').textContent = missed().length
        ? 'Retry the questions you missed or practice the full set again.'
        : 'You’ve finished this set. Practice again whenever you’re ready.';
      if (moveFocus) end.focus();
      return;
    }
    const item = bank[state.sequence[state.position]];
    marker.textContent = `Question ${state.position + 1} of ${state.sequence.length} · ${item.topic}`;
    heading.textContent = item.prompt;
    hint.open = false;
    hint.querySelector('p').textContent = item.hint;
    choices.replaceChildren(...item.choices.map((text, index) => {
      const label = document.createElement('label');
      label.className = 'choice';
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'answer';
      input.value = index;
      input.checked = state.answer === index;
      label.append(input, document.createTextNode(text));
      return label;
    }));
    check.disabled = state.answer === null;
    next.disabled = !state.checked;
    if (state.checked) gradeAnswer();
    if (moveFocus) heading.focus();
  }
  form.addEventListener('change', event => {
    if (event.target.name !== 'answer') return;
    state.answer = Number(event.target.value);
    state.checked = false;
    check.disabled = false;
    next.disabled = true;
    feedback.textContent = '';
    persist();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (state.answer === null || state.position >= state.sequence.length) return;
    const index = state.sequence[state.position];
    if (state.answer === bank[index].correct) state.results[index] = 'correct';
    else if (state.results[index] !== 'correct') state.results[index] = 'missed';
    state.checked = true;
    gradeAnswer();
    updateProgress();
    persist();
    if (check.disabled) next.focus();
  });
  function begin(sequence) {
    Object.assign(state, { sequence, position: 0, answer: null, checked: false });
    persist();
    showQuestion(true);
  }
  next.addEventListener('click', () => {
    state.position += 1;
    state.answer = null;
    state.checked = false;
    persist();
    showQuestion(true);
  });
  again.addEventListener('click', () => begin(missed()));
  restart.addEventListener('click', () => begin(all));
  showQuestion();
}

for (const root of document.querySelectorAll('[data-quiz]')) mountQuiz(root);

for (const root of document.querySelectorAll('[data-checklist], [data-draft]')) {
  const key = 'english-class-2026:' + (root.dataset.checklist
    ? 'checklist:' + root.dataset.checklist : 'draft:' + root.dataset.draft);
  const fields = [...root.querySelectorAll('[name]')];
  const saved = storage.read(key, {});
  const status = root.querySelector('.storage-status');
  for (const field of fields) {
    if (field.type === 'checkbox') field.checked = saved[field.name] === true;
    else if (typeof saved[field.name] === 'string') field.value = saved[field.name];
  }
  root.addEventListener('input', () => {
    const values = Object.fromEntries(fields.map(field => [field.name, field.type === 'checkbox' ? field.checked : field.value]));
    status.textContent = storage.write(key, values) ? 'Saved in this browser.' : 'This browser could not save your work.';
  });
}
