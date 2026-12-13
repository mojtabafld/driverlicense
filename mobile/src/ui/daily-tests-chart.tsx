// The last seven Copenhagen calendar days, shown as an accessible Material bar chart.
import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { RTL, t } from '@/lib/i18n';
import { faNum } from '@/lib/logic';
import { useApp } from '@/lib/store';
import { dayLabel, dayOf } from './date-pick';
import { T, tap } from './kit';
import { useNordic } from './nordic';
import { useColors } from './theme';

const DAYS = 7, DAY = 864e5;

export function DailyTestsChart({ height = 120, fill, compact }: { height?: number; fill?: boolean; code?: string; compact?: boolean }) {
  const c = useColors(), n = useNordic(), { attempts } = useApp();
  const [today, setToday] = useState(() => dayOf(Date.now()));
  useEffect(() => {
    const timer = setInterval(() => setToday(dayOf(Date.now())), 60000);
    return () => clearInterval(timer);
  }, []);
  const days = useMemo(() => {
    // Count calendar dates from noon UTC rather than subtracting 24 hours from local time across DST changes.
    const end = Date.parse(`${today}T12:00:00Z`);
    const keys = Array.from({ length: DAYS }, (_, i) => new Date(end - (DAYS - 1 - i) * DAY).toISOString().slice(0, 10));
    const counts = new Map(keys.map(k => [k, 0]));
    for (const attempt of attempts) {
      if (attempt.mode === 'lesson') continue;
      const k = dayOf(attempt.at);
      if (counts.has(k)) counts.set(k, counts.get(k)! + 1);
    }
    return keys.map(k => ({ k, n: counts.get(k)! }));
  }, [attempts, today]);
  const [pick, setPick] = useState<string | null>(null);
  const selected = days.find(d => d.k === pick);
  const total = days.reduce((sum, d) => sum + d.n, 0), max = Math.max(1, ...days.map(d => d.n));
  return (
    <View testID="daily-tests-card" style={{ borderRadius: 20, padding: 14, gap: compact ? 8 : 10, backgroundColor: n.panel, flexGrow: fill ? 1 : 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{width:8,height:8,borderRadius:4,backgroundColor:n.link}} />
        <T style={{ flex: 1, fontSize: 18, lineHeight: 26, fontWeight: '700', color: n.ink }}>آزمون‌های روزانه</T>
      </View>
      <T testID="daily-tests-total" style={{ fontSize: 14, lineHeight: 22, color: c.muted }}>{t('{0} آزمون در ۷ روز گذشته', faNum(total))}</T>
      <View testID="daily-tests-bars" style={{ flexGrow: fill ? 1 : 0, flexDirection: 'row', direction: 'ltr', alignItems: 'stretch', gap: 6 }}>
        {days.map(d => {
          const on = pick ? pick === d.k : d.k === today;
          return (
            <Pressable key={d.k} testID={`daily-bar-${d.k}`} onPress={() => { tap(); setPick(d.k); }} accessibilityRole="button" accessibilityState={{ selected: on }}
              accessibilityLabel={`${dayLabel(d.k, { weekday: 'long', day: 'numeric', month: 'long' })}: ${t('{0} آزمون', faNum(d.n))}`}
              style={({ pressed }) => ({ flex: 1, minWidth: 0, gap: 8, opacity: pressed ? 0.65 : 1 })}>
              <View style={{ height: fill ? undefined : height + 28, flexGrow: 1, minHeight: 60, alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                <T raw style={{ fontSize: 13, lineHeight: 20, fontWeight: '500', textAlign: 'center' }}>{faNum(d.n)}</T>
                <View testID={`daily-bar-fill-${d.k}`} style={{ width: '72%', maxWidth: 32, minHeight: 4, borderRadius: 20,
                  flexGrow: d.n / max, flexBasis: 0, backgroundColor: on ? n.link : d.n ? n.accent : n.track, opacity: on || !d.n ? 1 : 0.55 }} />
              </View>
              <View style={{ minHeight: 26, borderRadius: 13, paddingHorizontal: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: d.k === today ? n.disk : 'transparent' }}>
                <T raw numberOfLines={1} style={{ fontSize: 10.5, lineHeight: 16, color: on || d.k === today ? n.link : c.muted, textAlign: 'center', fontWeight: d.k === today ? '500' : '400' }}>{dayLabel(d.k, { weekday: RTL ? 'narrow' : 'short' })}</T>
              </View>
            </Pressable>
          );
        })}
      </View>
      {selected ? <T raw testID="daily-tests-selection" style={{ fontSize: 12, lineHeight: 19, color: c.muted }}>{dayLabel(selected.k, { day: 'numeric', month: 'long' })} · {t('{0} آزمون', faNum(selected.n))}</T> : null}
    </View>
  );
}
