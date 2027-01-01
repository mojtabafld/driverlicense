import { bold, useStudio } from './studio';
// «آزمون تصادفی» on the exam tab (main site): random questions from the app's own bank (site/newq.js, written from the
// Danish rules, not taken from any other site), 5 to 25 like the real test, optionally only questions not answered
// before («بدون سؤال تکراری»), and how far the user has come through the bank: how many questions answered at least
// once, and of those how many were right the last time. Called «آزمون جدید» until 2026-10-19, beside the random exam of
// the old bank; then it took that card's place and name (Mojtaba). Its exams keep their own mode, 'new'.
// useNewTest holds the card's choices and its start, so the exam tab's header button starts the same test.
// At /app (PROVE_BANK) the same card with prove.dk's bank: its questions, its random exams (mode 'random'), the progress
// through it and its mistakes (Mojtaba 2026-10-20).
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { PROVE_BANK } from '@/lib/config';
import { FREE_RANDOM, toPremium, useFree } from '@/lib/free';
import { RTL, t, tr } from '@/lib/i18n';
import { FULL, SECONDS_PER_Q, SIZES, faNum, mistakeIds, shuffle } from '@/lib/logic';
import { session } from '@/lib/session';
import { useApp } from '@/lib/store';
import { pctText } from './activity';
import { Icon } from './icon';
import { DailyTestsChart } from './daily-tests-chart';
import { NordicAction } from './nordic';
import { T, tap, useCountUp } from './kit';
import { useColors } from './theme';

export type NewTest = ReturnType<typeof useNewTest>;
export function useNewTest(freshOnly = true) {
  const { newBank, bank, attempts } = useApp();
  const src = PROVE_BANK ? bank : newBank;
  const { randomLeft } = useFree();
  const [size, setSize] = useState(FULL);
  const [fresh, setFresh] = useState(freshOnly);
  const ids = src ? src.questions.map(q => q.id) : [], mine = new Set(ids);
  // Each question's latest answer, and those answered wrong at least once.
  // `week`: how many were answered for the first time in the last 7 days.
  const [now] = useState(() => Date.now()), since = now - 7 * 864e5;
  const last = new Map<number, boolean>(), missed = new Set<number>();
  let week = 0;
  attempts.forEach(a => a.items.forEach(it => { if (mine.has(it.id)) { if (!last.has(it.id) && a.at >= since) week++; last.set(it.id, it.ok); if (!it.ok) missed.add(it.id); } }));
  const unseen = ids.filter(id => !last.has(id));
  const pool = fresh ? unseen : ids, count = Math.min(size, pool.length);
  const start = () => {
    if (!randomLeft) { tap(); toPremium(); return; }
    if (!count) return;
    session.plan = { mode: PROVE_BANK ? 'random' : 'new', ids: shuffle(pool).slice(0, count), title: 'آزمون تصادفی' };
    router.push('/run');
  };
  // The dock's start button (ui/tabs/start-button.tsx): `n` questions, those never answered first, then the others.
  const startWith = (n: number) => {
    if (!randomLeft) { tap(); toPremium(); return; }
    if (!ids.length) return;
    const fresh1 = shuffle(unseen), seenIds = shuffle(ids.filter(id => last.has(id)));
    session.plan = { mode: PROVE_BANK ? 'random' : 'new', ids: [...fresh1, ...seenIds].slice(0, n), title: 'آزمون تصادفی' };
    router.push('/run');
  };
  return { ready: ids.length > 0, ids, last, missed, week, unseen, size, setSize, fresh, setFresh, count, start, startWith, randomLeft };
}

// `level` controls spacing and type size; every section remains available by scrolling.
export function NewTestCard({ test, level = 0 }: { test: NewTest; level?: number }) {
  const { ready, ids, last, week } = test;
  if (!ready) return null;
  const total = ids.length, answered = last.size, right = [...last.values()].filter(Boolean).length, wrong = answered - right;
  return (
    <View testID="exam-setup" style={{ flexGrow: 1 }}>
      <Progress answered={answered} total={total} right={right} wrong={wrong} week={week} level={level} />
    </View>
  );
}

function Progress({ answered, total, right, wrong, level = 0 }: { answered: number; total: number; right: number; wrong: number; week: number; level?: number }) {
  const c = useColors(), nordic = useStudio(), [open, setOpen] = useState(false);
  const share = total ? answered / total : 0, animated = useCountUp(share, 1100);
  const shown = total && answered >= total ? 1 : Math.min(0.99, Math.max(0, animated));
  const left = Math.max(0, total - answered);
  const { attempts } = useApp();
  const tests = attempts.filter(a => a.mode !== 'lesson').length, mistakes = mistakeIds(attempts).length;
  const {wide, gap} = nordic;
  const colors = [nordic.dark?'#8CB8E9':'#6090C6', nordic.dark?'#FF8066':'#E44B2F', nordic.track];
  const counts = [right, wrong, left];
  const labels = ['درست', 'اشتباه', 'جواب‌نداده'];
  const numberFont = RTL ? 'Vazirmatn-600' : 'GSans-500';
  return (
    <View style={{gap,flexGrow:1}}>
      <View style={{flexDirection:wide?'row':'column',gap,flexGrow:1}}>
      <View testID="exam-progress-card" style={[nordic.card,{padding:wide?24:15,gap:wide?20:level>=3?8:12,...(wide?{flex:1}:null)}]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{width:8,height:8,borderRadius:4,backgroundColor:nordic.link}} />
          <T style={{ flex: 1, fontSize: 18, lineHeight: 26, fontFamily:bold, color: nordic.ink }}>پیشرفت شما</T>
          {level >= 3 ? <T raw style={{ fontSize: 30, lineHeight: 38, fontFamily: numberFont }}>{pctText(shown)}</T> : null}
          <Pressable onPress={() => { tap(); setOpen(v => !v); }} accessibilityRole="button" accessibilityLabel={tr('جزئیات پیشرفت')} accessibilityState={{ expanded: open }} hitSlop={8}
            style={({ pressed }) => ({ width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: pressed ? c.surface2 : 'transparent' })}>
            <Icon name="more" size={22} color={nordic.link} />
          </Pressable>
        </View>
        <View style={{ gap: 2 }}>
          {level >= 3 ? null : <T raw testID="exam-progress-percent" style={{ fontSize: wide?50:38, lineHeight: wide?60:44, fontFamily: numberFont }}>{pctText(shown)}</T>}
          <T style={{ fontSize: 14, lineHeight: 22, color: c.muted }}>{t('{0} از {1} سؤال', faNum(answered), faNum(total))}</T>
        </View>
        <View testID="exam-progress-bar" accessibilityRole="progressbar" accessibilityLabel={tr('پیشرفت شما')} accessibilityValue={{ min: 0, max: total, now: answered }} aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered}
          style={{ flexDirection: 'row', height: level >= 3 ? 5 : 7, gap: 4, borderRadius: 8, overflow: 'hidden' }}>
          {counts.map((n, i) => n ? <View key={labels[i]} testID={`exam-progress-segment-${i}`} style={{ flexGrow: n, flexBasis: 0, minWidth: 0, borderRadius: 6, backgroundColor: colors[i] }} /> : null)}
        </View>
        <View testID="exam-answer-counts" style={{ flexDirection: 'row', gap: 8 }}>
          {counts.map((n, i) => <View key={labels[i]} testID={`exam-count-${i}`} style={{ flex: 1, minWidth: 0, gap:3, borderStartWidth:2, borderColor:colors[i], paddingStart:wide?12:7 }}>
            <T numberOfLines={1} adjustsFontSizeToFit style={{fontSize:12,lineHeight:18,color:nordic.muted}}>{labels[i]}</T>
            <T raw style={{fontSize:24,lineHeight:30,fontFamily:numberFont,color:nordic.ink}}>{faNum(n)}</T>
            <View accessible={false} style={{flexDirection:'row',justifyContent:'space-between',marginTop:3}}>
              {Array.from({length:10},(_,tick)=><View key={tick} style={{height:level>=3?9:16,width:2,backgroundColor:colors[i]}}/>)}
            </View>
          </View>)}
        </View>
        {open ? <View testID="exam-progress-details" style={{ gap: 12, paddingTop: 8, borderTopWidth: 1, borderTopColor: nordic.line }}>
          {counts.map((n, i) => <View key={labels[i]} style={{ gap: 5 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <T style={{ fontSize: 13, color: c.muted }}>{labels[i]}</T>
              <T raw style={{ fontSize: 13, color: c.muted }}>{pctText(total ? n / total : 0)}</T>
            </View>
            <View style={{ height: 5, borderRadius: 3, backgroundColor: nordic.track, overflow: 'hidden', flexDirection: 'row' }}>
              <View style={{ width: `${total ? n / total * 100 : 0}%`, height: 5, borderRadius: 3, backgroundColor: colors[i] }} />
            </View>
          </View>)}
        </View> : null}
      </View>
      <DailyTestsChart fill compact={level >= 3} />
      </View>
      <View style={{flexDirection:'row',gap:wide?gap:12,minHeight:wide?138:116}}>
        <NordicAction prefix="exam" compact={level >= 2} name="clock" count={tests} label={tr('تاریخچه')} onPress={() => router.push('/history')} />
        <NordicAction prefix="exam" compact={level >= 2} name="warning" count={mistakes} label={tr('اشتباهات')} onPress={() => router.push('/mistakes')} />
      </View>
    </View>
  );
}
