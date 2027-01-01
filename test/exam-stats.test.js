const test = require('node:test');
const assert = require('node:assert/strict');
const stats = import('../mobile/src/lib/exam-stats.ts');
function attempt(mode, correct = 22, size = 25) {
  return { mode, items: Array.from({length: size}, (_, id) => ({id, ok: id < correct})) };
}

test('lessons and practice alone cannot produce a probability', async () => {
  const {estimateFromExams, examAttempts} = await stats;
  for (const history of [[], [attempt('lesson')], [attempt('practice')], [attempt('random', 0, 0)]]) {
    assert.equal(estimateFromExams(history, 25), null);
  }
  assert.deepEqual(examAttempts([attempt('lesson'), attempt('practice')]), []);
});

test('practice changes neither the exam count nor repeat weights or prior', async () => {
  const {estimateFromExams, examAttempts} = await stats;
  const exam = attempt('random');
  const history = [attempt('practice'), exam, attempt('lesson'), attempt('practice')];
  assert.deepEqual(examAttempts(history), [exam]);
  assert.deepEqual(estimateFromExams(history, 25), estimateFromExams([exam], 25));
});

test('warmup, random and new count, and each variant keeps its answer window', async () => {
  const {estimateFromExams, examAttempts} = await stats;
  const exams = [attempt('demo', 4, 5), attempt('random'), attempt('new')];
  assert.deepEqual(examAttempts(exams), exams);
  assert.equal(estimateFromExams(exams, 25).n, 25);
  assert.equal(estimateFromExams(exams, 200).n, 55);
  const p = n => estimateFromExams([attempt('random', n)], 25).prob;
  assert.ok(p(0) >= 0 && p(0) < p(22) && p(22) < p(25) && p(25) <= 1);
});

test('small estimates and their scores stay distinct on the gauge', async () => {
  const {estimateFromExams, chancePercent} = await stats;
  for (let k = 0; k <= 25; k++) {
    const {prob, correct, n} = estimateFromExams([attempt('random', k)], 25);
    assert.equal(correct, k);
    assert.equal(n, 25);
    assert.ok(prob > 0 && prob < 1);
    assert.equal(chancePercent(prob, 'fa') === '۰٪', prob < 0.01);
  }
  const estimate = k => estimateFromExams([attempt('random', k)], 25).prob;
  assert.equal(chancePercent(estimate(9), 'fa'), '۰٪');
  assert.equal(chancePercent(estimate(5), 'fa'), '۰٪');
  assert.equal(chancePercent(estimate(9), 'da'), '0%');
  assert.equal(chancePercent(estimate(20), 'en'), '28%');
});

test('near certainty, exact endpoints, missing data and mixed histories', async () => {
  const {estimateFromExams, chancePercent} = await stats;
  assert.equal(chancePercent(0.9999, 'en'), '>99.9%');
  assert.equal(chancePercent(1, 'en'), '100%');
  assert.equal(chancePercent(0, 'en'), '0%');
  assert.equal(chancePercent(NaN, 'en'), '–');
  const est = estimateFromExams([attempt('random', 25), attempt('lesson', 25), attempt('new', 3, 5)], 25);
  assert.equal(est.correct, 23);
  assert.equal(est.n, 25);
});

test('the arc and label show zero strictly below one percent, before rounding', async () => {
  const {displayedChance, chancePercent} = await stats;
  for (const p of [0, 0.001, 0.0095, 0.00999999]) {
    assert.equal(displayedChance(p), 0);
    assert.equal(chancePercent(p, 'fa'), '۰٪');
    assert.equal(chancePercent(p, 'en'), '0%');
  }
  assert.equal(displayedChance(0.01), 0.01);
  assert.equal(chancePercent(0.01, 'fa'), '۱٪');
  assert.equal(chancePercent(0.011, 'fa'), '۱٫۱٪');
});
