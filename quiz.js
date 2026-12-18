// 正解番号と選択肢番号は 0 始まりです。
export function mountQuiz(container, questions, {practice = false, onHint, progress} = {}) {
  const list = document.createElement('div');
  const cards = [];
  const hintedQuestions = new Set(Array.isArray(progress?.hints)
    ? progress.hints.filter(index => Number.isInteger(index) && questions[index]?.[4])
    : []);
  const answers = questions.map(([, options], index) => {
    const choice = progress?.answers?.[index];
    return Number.isInteger(choice) && choice >= 0 && choice < options.length ? choice : null;
  });
  const score = document.createElement('p');
  score.className = 'score';
  score.setAttribute('role', 'status');
  container.replaceChildren(list, score);

  for (const [index, [prompt, options, , explanation, hint]] of questions.entries()) {
    const card = document.createElement('div');
    card.className = 'question';
    const heading = document.createElement('h3');
    heading.textContent = practice ? prompt : `問 ${index + 1}　${prompt}`;
    heading.tabIndex = -1;

    const choices = document.createElement('div');
    choices.className = 'choices';
    choices.setAttribute('role', 'group');
    choices.setAttribute('aria-label', '回答の選択肢');

    const help = document.createElement('div');
    help.className = 'quiz-help';
    help.hidden = answers[index] === null;
    const hintButton = document.createElement('button');
    hintButton.type = 'button';
    hintButton.className = 'plain';
    hintButton.textContent = 'ヒントを見る';
    hintButton.addEventListener('click', () => {
      hintedQuestions.add(index);
      onHint(hint, hintButton);
    });
    if (hint && onHint) help.append(hintButton);

    if (practice) {
      const reading = document.createElement('details');
      reading.className = 'practice-reading';
      const label = document.createElement('summary');
      label.textContent = '資料の解説を読む';
      const text = document.createElement('p');
      text.textContent = explanation;
      reading.append(label, text);
      help.append(reading);
    }

    const buttons = options.map((option, choice) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = option;
      button.setAttribute('aria-pressed', String(answers[index] === choice));
      button.addEventListener('click', () => {
        answers[index] = choice;
        buttons.forEach((entry, i) => entry.setAttribute('aria-pressed', String(i === choice)));
        help.hidden = false;
        score.textContent = '';
        container.dispatchEvent(new Event('answerchange'));
      });
      return button;
    });
    choices.append(...buttons);
    card.append(heading, choices, help);
    cards.push(card);
    list.append(card);
  }
  return {
    cards,
    hasAnswer: index => answers[index] !== null,
    getProgress: () => ({answers:[...answers], hints:[...hintedQuestions]}),
    showScore() {
      const correct = questions.filter((question, index) => answers[index] === question[2]).length;
      score.textContent = `${questions.length}問中 ${correct}問正解`;
      const missed = questions.flatMap((question, index) => answers[index] === question[2] ? [] : [index]);
      return {correct, missed, hints:hintedQuestions.size};
    }
  };
}
