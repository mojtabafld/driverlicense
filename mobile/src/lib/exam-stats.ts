import type { Attempt } from './bank';

export const FULL = 25;
// Pass with at most 1 wrong picture in 5 (20 of 25), as in the official test.
export const passMin = (n: number) => n - Math.floor(n / 5);
// An exam like the real one (the random exam and «آزمون جدید»), not a lesson or a practice.
export const isExamMode = (mode: string) => mode === 'random' || mode === 'new' || mode === 'demo';
export const examAttempts = (attempts: Attempt[]) => attempts.filter(a => isExamMode(a.mode));

// ---- pass probability (beta-binomial, see site/app.js for the reasoning) ----
// PASS_MAX_ANSWERS: how many of the latest answers count; the main site 25 (asked by the owner, so it follows recent
// progress), the /app copy 200.
// (the main site: the last 25 answers, one test's worth; Mojtaba 2026-10-25)
const PASS_HALF_LIFE = 50, REPEAT_WEIGHT = 0.5;
const PRIOR_N = 20, PRIOR_P = 0.6, PRIOR_FADE = 150;
function logGamma(x: number): number {
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  x -= 1; let a = c[0]; const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
const logBeta = (a: number, b: number) => logGamma(a) + logGamma(b) - logGamma(a + b);
function betaBinomTailAtLeast(n: number, k: number, a: number, b: number) {
  let s = 0;
  for (let i = k; i <= n; i++) s += Math.exp(logGamma(n + 1) - logGamma(i + 1) - logGamma(n - i + 1) + logBeta(i + a, n - i + b) - logBeta(a, b));
  return Math.min(1, s);
}
export function estimateFromExams(attempts: Attempt[], maxAnswers: number) {
  const seen = new Set<number>();
  const answers: { ok: boolean; repeat: boolean; exam: number }[] = [];
  examAttempts(attempts).forEach((att, exam) => att.items.forEach(it => {
    answers.push({ ok: it.ok, repeat: seen.has(it.id), exam });
    seen.add(it.id);
  }));
  const recent = answers.slice(-maxAnswers);
  if (!recent.length) return null;
  const newer: Record<number, number> = {};
  recent.forEach(x => { for (const k in newer) if (+k < x.exam) newer[k]++; newer[x.exam] = newer[x.exam] || 0; });
  let good = 0, bad = 0;
  recent.forEach(x => { const w = 0.5 ** (newer[x.exam] / PASS_HALF_LIFE) * (x.repeat ? REPEAT_WEIGHT : 1); if (x.ok) good += w; else bad += w; });
  // A new learner's starting point (Mojtaba 2026-10-30: a few right answers alone must not make it «close to passing»):
  // as if PRIOR_N answers at PRIOR_P were already given, fading out over the first PRIOR_FADE answers in qualifying exams.
  const n0 = PRIOR_N * Math.max(0, 1 - answers.length / PRIOR_FADE);
  const a = 1 + good + n0 * PRIOR_P, b = 1 + bad + n0 * (1 - PRIOR_P);
  return { p: a / (a + b), prob: betaBinomTailAtLeast(FULL, passMin(FULL), a, b), n: recent.length, correct: recent.filter(x => x.ok).length };
}

// Keep the estimated chance distinct from the raw score. Never round a
// nonzero probability to zero or an uncertain one to a guaranteed pass.
export function chancePercent(prob: number, language: 'fa' | 'en' | 'da') {
  if (!Number.isFinite(prob) || prob < 0 || prob > 1) return '–';
  const n = prob * 100;
  const display = prob > 0 && prob < 0.001 ? '<0.1'
    : prob < 1 && prob > 0.999 ? '>99.9'
    : String(n < 10 || n > 90 ? Math.round(n * 10) / 10 : Math.round(n));
  const local = display.replace('.', language === 'fa' ? '٫' : language === 'da' ? ',' : '.');
  return language === 'fa' ? local.replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[+d]) + '٪' : local + '%';
}
