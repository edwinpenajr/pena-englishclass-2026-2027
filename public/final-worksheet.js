import { storage } from './practice.js';

const worksheet = document.querySelector('[data-final-worksheet]');
const key = 'english-class-2026:11-final-worksheet:v1';

if (worksheet) {
  const saved = storage.read(key, {});
  const responses = saved.responses ?? {};
  const checked = saved.checked ?? {};
  const count = worksheet.querySelector('#worksheet-count');
  const progress = worksheet.querySelector('progress');
  const storageStatus = worksheet.querySelector('[data-worksheet-storage]');
  const forms = [...worksheet.querySelectorAll('form')];
  const questions = [...worksheet.querySelectorAll('[data-objective]')];
  const controls = [...worksheet.querySelectorAll('form [name]')];

  function readQuestion(question) {
    const radios = [...question.querySelectorAll('input[type="radio"]')];
    const selects = [...question.querySelectorAll('select')];
    const name = radios[0]?.name ?? selects[0].name;
    const selected = radios.find(input => input.checked);
    const answered = radios.length ? Boolean(selected) : selects.every(select => select.value);
    const correct = answered && (radios.length ? selected.hasAttribute('data-answer')
      : selects.every(select => select.value === select.dataset.answer));
    return { name, answered, correct };
  }

  function showFeedback(question, result) {
    const feedback = question.querySelector('[data-explanation]');
    feedback.textContent = result.correct ? `Correct. ${feedback.dataset.explanation}` :
      result.answered ? 'Try again. Review your answer and check this section again.' :
        'Choose an answer for each field.';
  }

  function updateProgress() {
    const correct = questions.map(readQuestion).filter(result => checked[result.name] && result.correct).length;
    progress.value = correct;
    count.textContent = `${correct} of ${questions.length} checked questions correct`;
  }

  function persist() {
    storageStatus.textContent = storage.write(key, { responses, checked })
      ? 'Answers and drafts saved in this browser.'
      : 'Your browser could not save your work.';
  }

  for (const control of controls) {
    const value = responses[control.name];
    if (control.type === 'radio') control.checked = control.value === value;
    else if (typeof value === 'string') control.value = value;
  }
  for (const question of questions) {
    const result = readQuestion(question);
    if (checked[result.name]) showFeedback(question, result);
  }
  updateProgress();

  for (const form of forms) {
    const sectionFeedback = form.querySelector('[data-section-feedback]');
    form.querySelector('button[type="submit"]').disabled = false;
    form.addEventListener('input', event => {
      const control = event.target;
      if (!control.name) return;
      responses[control.name] = control.value;
      const question = control.closest('[data-objective]');
      if (question) {
        delete checked[readQuestion(question).name];
        question.querySelector('[data-explanation]').textContent = '';
        sectionFeedback.textContent = '';
        updateProgress();
      }
      persist();
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const section = [...form.querySelectorAll('[data-objective]')];
      let correct = 0;
      for (const question of section) {
        const result = readQuestion(question);
        checked[result.name] = true;
        if (result.correct) correct += 1;
        showFeedback(question, result);
      }
      sectionFeedback.textContent = `${correct} of ${section.length} checked questions correct in this section. Compare your written responses with the samples.`;
      updateProgress();
      persist();
    });
  }
}
