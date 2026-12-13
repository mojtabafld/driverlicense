// Exam rules and statistics, the same as on the web site (site/app.js).
import { FULL, passMin, estimateFromExams } from './exam-stats';
export { FULL, passMin, isExamMode, examAttempts } from './exam-stats';
import type { Attempt, Bank, Item, Question } from './bank';
import { PROVE_PICS } from './config';
import { DATE_LOCALE, RTL, latin } from './i18n';

export const SIZES = [5, 10, 15, 20, 25];
export const SECONDS_PER_Q = 60;
export const scoreOf = (a: Attempt) => a.items.filter(x => x.ok).length;
export const isFull = (a: Attempt) => a.items.length >= FULL;
export const isPass = (a: Attempt) => isFull(a) && scoreOf(a) >= passMin(a.items.length);
export const pctOf = (a: Attempt) => scoreOf(a) / Math.max(1, a.items.length);

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// A picture counts as right only when every statement is answered right.
export function grade(q: Question, ticks: boolean[]): Item & { wrong: boolean[] } {
  const a = q.st.map((_, k) => (ticks[k] ? 1 : 0));
  const wrong = q.st.map((s, k) => a[k] !== s.ok);
  return { id: q.id, a, wrong, ok: wrong.every(w => !w), w: wrong.filter(Boolean).length };
}

export const randomIds = (bank: Bank, size: number) => shuffle(bank.questions.map(q => q.id)).slice(0, size);

// Questions whose latest answer was wrong, most recent first.
export function mistakeIds(attempts: Attempt[]): number[] {
  const last = new Map<number, boolean>();
  attempts.forEach(a => a.items.forEach(it => last.set(it.id, it.ok)));
  return [...last].filter(([, ok]) => !ok).map(([id]) => id).reverse();
}

// Per-question wrong counts across all attempts, most-missed first (as the site's mistakeStats).
export type MistakeStat = { id: number; wrong: number; seen: number; lastOk: boolean; lastA?: number[]; lastAttempt: number };
export function mistakeStats(attempts: Attempt[], has: (id: number) => boolean): MistakeStat[] {
  const m = new Map<number, MistakeStat>();
  attempts.forEach((a, ai) => a.items.forEach(it => {
    if (!has(it.id)) return;
    const s = m.get(it.id) || { id: it.id, wrong: 0, seen: 0, lastOk: true, lastAttempt: -1 };
    s.seen++; if (!it.ok) s.wrong++;
    s.lastOk = it.ok; s.lastA = it.a; s.lastAttempt = ai;
    m.set(it.id, s);
  }));
  return [...m.values()].filter(s => s.wrong > 0)
    .sort((a, b) => b.wrong - a.wrong || b.wrong / b.seen - a.wrong / a.seen || b.lastAttempt - a.lastAttempt);
}

export function passEstimate(attempts: Attempt[]) {
  return estimateFromExams(attempts, PROVE_PICS ? 200 : 25);
}

// Persian digits, as on the site.
export const faNum = (v: number | string) => (RTL ? String(v).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[+d]) : latin(String(v)));
export const lessonNumber = (title: string, i: number) => (title.match(/\d+/) || [String(i + 1)])[0];
// In Copenhagen time, as every date and time of the app (lib/names.ts), so a list and the result never disagree.
export const fmtDate = (t: number) => new Date(t).toLocaleDateString(DATE_LOCALE, { timeZone: 'Europe/Copenhagen', month: 'short', day: 'numeric' });
