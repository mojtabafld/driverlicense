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
