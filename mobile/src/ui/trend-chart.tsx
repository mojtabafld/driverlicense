import { bold, medium } from './studio';
// Home's progress chart, in the «Mini Chart»'s design since 2026-11-18 (Mojtaba sent the component,
// src/components/ui/mini-chart.tsx, kept as it came for the web with Tailwind; drawn here with React Native so the web
// and the phones share it). At the top a softly pulsing green dot before the title, the range at the other end (the
// last 10 tests, the last week, the last month), and under them the picked test's score with a smaller percent sign,
// its change as a green or red tag and whose it is; then each test as a round-ended bar in the ink's soft tint, as
// tall as its percent, with its day under it. A tap on a bar picks it: it turns the full ink and grows a little, its
// neighbours a shade deeper, the rest fade, and a tooltip over it shows its percent; a tap on the picked one opens its
// review. A dotted line marks 80% on a fixed scale. (A dot graph and a line chart before, 2026-11-17 to 18.)
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, View, type TextStyle } from 'react-native';

import Svg, { Line } from 'react-native-svg';
import type { Attempt } from '@/lib/bank';
import { RTL, t, tr } from '@/lib/i18n';
import { faNum, fmtDate, pctOf, scoreOf } from '@/lib/logic';
import { Icon } from './icon';
import { T, tap } from './kit';
import { mix, rgba } from './palette';
import { useColors, useIsDark } from './theme';

type Range = 'ten' | 'week' | 'month';
const RANGES: { id: Range; label: () => string }[] = [
  { id: 'ten', label: () => t('{0} آخر', faNum(10)) },
  { id: 'week', label: () => tr('هفته') },
  { id: 'month', label: () => tr('ماه') },
];
const PASS = 0.8, DAY = 864e5, LABEL = 18, TIP = 30;
const WEB = Platform.OS === 'web';
// the day of the month in Copenhagen, under a bar
const dayOf = (at: number) => Number(new Date(at).toLocaleDateString('en-GB', { timeZone: 'Europe/Copenhagen', day: 'numeric' }));

export function TrendChart({ attempts, minH, compact, onOpen, title, big: bigSize, ink: cardInk, expanded, onToggle }: { attempts: Attempt[]; minH: number; compact?: boolean; onOpen: (a: Attempt) => void;
  title?: TextStyle; big?: number; ink?: string; expanded?: boolean; onToggle?: () => void }) {
  const c = useColors(), dark = useIsDark();
  const [range, setRange] = useState<Range>('ten');
  const [pick, setPick] = useState<number | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  // (the moment the week or month counts back from: when the range was last chosen)
  const [now, setNow] = useState(() => Date.now());
  const shown = useMemo(() => {
    if (range === 'ten') return attempts.slice(-10);
    const from = now - (range === 'week' ? 7 : 30) * DAY;
    return attempts.filter(a => a.at >= from);
  }, [attempts, range, now]);
  const n = shown.length;
  const picked = pick != null && pick < n;
  const at = picked ? pick : n - 1;
  const cur = shown[at], prev = at > 0 ? shown[at - 1] : (at === 0 && cur ? attempts[attempts.indexOf(cur) - 1] : undefined);
  const diff = cur && prev ? Math.round((pctOf(cur) - pctOf(prev)) * 100) : null;
  // (shown as it is, no count-up: Mojtaba 2026-11-18)
  const counted = cur ? Math.round(pctOf(cur) * 100) : 0;
  const pctStr = (v: number) => `${faNum(Math.round(v * 100))}${RTL ? '٪' : '%'}`;

  const big = bigSize ?? (compact ? 28 : 34), text = cardInk ?? c.text;
  const tint = (a: number) => rgba(mix(text, c.link, 0.45), a);
  const { w: width, h } = box;
  const gutter = 34, w = Math.max(0, width - gutter);
  const barH = Math.max(20, h - LABEL - TIP);
  const gap = Math.min(n > 14 ? 4 : 8, w / Math.max(1, n) * 0.35);
  const colW = n ? (w - gap * (n - 1)) / n : 0;
  // Keep the 80% reference in the same place across ranges, even for low scores.
  const barW = Math.min(width>480?32:22, colW);
  const heightOf = (v: number) => barH * v;
  const referenceY = TIP + barH * (1 - PASS);
  // (a label under every bar while they fit, else every few)
  const every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(w / 22))));

  // the dot before the title, pulsing as the component's animate-pulse
  const [pulse] = useState(() => new Animated.Value(1));
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then(still => {
      if (!alive || still) return;
      Animated.loop(Animated.sequence([
        Animated.timing(pulse, { toValue: 0.4, duration: 1000, easing: Easing.inOut(Easing.cubic), useNativeDriver: !WEB }),
        Animated.timing(pulse, { toValue: 1, duration: 1000, easing: Easing.inOut(Easing.cubic), useNativeDriver: !WEB }),
      ])).start();
    }).catch(() => {});
    return () => { alive = false; pulse.stopAnimation(); };
  }, [pulse]);

  return (
    <View style={{ flex: 1, gap: compact ? 6 : 12 }}>
      {/* the head: the dot and the title, the range; then the score, its change and whose it is */}
      <View style={{ gap: compact ? 2 : 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <Pressable testID={expanded ? 'close-progress' : 'expand-progress'} accessibilityRole="button"
            accessibilityState={{ expanded }} hitSlop={6} onPress={() => { tap(); onToggle?.(); }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
            <Animated.View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.ok, opacity: pulse }} />
            <T numberOfLines={1} style={{ fontSize: width < 305 ? 14 : compact?17:21, lineHeight: 26, fontFamily:bold, color: text, flexShrink: 1, ...title }}>پیشرفت</T>
            {(width>=330 || expanded) && <Icon name={expanded?'xmark':'arrowUpRight'} color={c.muted} size={16}/>}
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 1, backgroundColor:mix(c.surface,c.accent,dark?.12:.065),padding:3,borderRadius:14 }}>
            {RANGES.map(r => {
              const sel = r.id === range;
              return (
                <Pressable testID={'trend-'+r.id} key={r.id} onPress={() => { tap(); setRange(r.id); setNow(Date.now()); setPick(null); }} accessibilityRole="button" accessibilityState={{ selected: sel }} hitSlop={{top:5,bottom:5,left:0,right:0}}
                  style={{borderRadius:11,paddingVertical:4,paddingHorizontal:width<305?5:compact?7:13,backgroundColor:sel?c.surface:'transparent'}}>
                  <T raw numberOfLines={1} style={{ fontSize: width < 305 ? 10.5 : compact?12:14, lineHeight: 18, fontFamily: sel ? bold : medium, textTransform: RTL ? 'none' : 'capitalize', color: sel ? c.link : c.muted }}>{r.label()}</T>
                </Pressable>
              );
            })}
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: width < 310 ? 5 : 8 }}>
          {/* (the number and a smaller percent sign after it, in the reading order: the sign at its left in Persian) */}
          <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
            <T testID="trend-value" raw style={{ fontSize: big, lineHeight: Math.round(big * 1.3), fontFamily: RTL ? 'Vazirmatn-600' : 'GSans-600', color: text }}>{cur ? faNum(counted) : '–'}</T>
            {cur ? <T raw style={{ fontSize: Math.round(big * 0.55), lineHeight: Math.round(big * 1.3), fontFamily: RTL ? 'Vazirmatn-400' : 'GSans-400', color: c.muted, marginStart: 2 } as object}>{RTL ? '٪' : '%'}</T> : null}
          </View>
          {cur ? (
            <T raw testID="trend-fraction" numberOfLines={1} style={{ fontSize: 13, lineHeight: 19, fontWeight: '600', color: text, writingDirection: 'ltr' }}>
              {`${faNum(scoreOf(cur))}/${faNum(cur.items.length)}`}
            </T>
          ) : null}
          {diff ? (
            <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99, backgroundColor: diff > 0 ? (dark ? 'rgba(74,222,128,0.14)' : 'rgba(22,163,74,0.12)') : (dark ? 'rgba(248,113,113,0.14)' : 'rgba(220,38,38,0.1)') }}>
              <T raw style={{ fontSize: 12, lineHeight: 18, fontWeight: '700', color: diff > 0 ? c.ok : c.bad }}>{`${diff > 0 ? '▲' : '▼'} ${faNum(Math.abs(diff))}${RTL ? '٪' : '%'}`}</T>
            </View>
          ) : null}
          {cur ? <T numberOfLines={1} style={{ flexShrink: 1, fontSize: 12.5, lineHeight: 19, color: c.muted }}>{picked ? fmtDate(cur.at) : 'آخرین آزمون'}</T> : null}
        </View>
      </View>

      {/* the bars: left to right in time, in every language */}
      <View style={{ flex: 1, minHeight: minH }} onLayout={e => { const l = e.nativeEvent.layout; setBox({ w: l.width, h: l.height }); }}
        accessibilityRole="image" accessibilityLabel={tr('نمودار پیشرفت')}>
        {w > 0 && h > 0 && n ? (
          <View style={{ position: 'absolute', top: 0, left: gutter, width: w, height: h, direction: 'ltr' } as any}>
            {shown.map((a, i) => {
              const sel = picked && i === at, near = picked && Math.abs(i - at) === 1;
              const bh = heightOf(pctOf(a));
              return (
                <Pressable key={`b${i}`} testID={`score-${i}`} accessibilityRole="button" accessibilityLabel={`${fmtDate(a.at)}: ${pctStr(pctOf(a))}`}
                  onPress={() => { tap(); if (sel) onOpen(a); else setPick(i); }}
                  style={{ position: 'absolute', top: 0, height: h, left: i * (colW + gap), width: colW, alignItems: 'center' }}>
                  <View testID={`trend-bar-${i}`} style={{ position: 'absolute', top: TIP + barH - bh, height: bh, width: barW, borderRadius: barW / 2,
                    backgroundColor: sel ? c.link : near ? tint(0.3) : picked ? tint(0.1) : i === n - 1 ? c.link : tint(0.32),  // (the newest a shade deeper until one is picked)
                    transform: [{ scaleX: sel ? 1.15 : near ? 1.05 : 1 }] }} />
                  {i % every === (n - 1) % every ? (
                    <T raw numberOfLines={1} style={{ position: 'absolute', bottom: 0, fontSize: compact?10:12, lineHeight: 14, fontWeight: '500', color: sel ? text : c.muted, opacity: sel ? 1 : 0.86, width: 30, textAlign: 'center' }}>{faNum(dayOf(a.at))}</T>
                  ) : null}
                </Pressable>
              );
            })}
            <View pointerEvents="none" testID="trend-80" style={{ position: 'absolute', top: referenceY - 8,
              left: -gutter, width, height: 16, flexDirection: 'row', alignItems: 'center', direction: 'ltr' }}>
              <T raw numberOfLines={1} style={{width: gutter, fontSize: 11, lineHeight: 16, fontWeight: '700',
                color: c.link, textAlign: 'center', paddingRight: 4 }}>{pctStr(PASS)}</T>
              <Svg width={w} height={16}>
                <Line x1={1} x2={w} y1={8} y2={8} stroke={text} strokeOpacity={0.78}
                  strokeWidth={2} strokeDasharray="1 5" strokeLinecap="round" />
              </Svg>
            </View>
            {/* the picked bar's tooltip */}
            {picked && cur ? (() => {
              const cx = at * (colW + gap) + colW / 2, bh = heightOf(pctOf(cur)), tipW = 56;
              return (
                <View pointerEvents="none" style={{ position: 'absolute', top: Math.max(0, TIP + barH - bh - 28), left: Math.max(0, Math.min(w - tipW, cx - tipW / 2)), width: tipW, alignItems: 'center' }}>
                  <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: text }}>
                    <T raw numberOfLines={1} style={{ fontSize: 12, lineHeight: 17, fontWeight: '600', color: c.bg }}>{pctStr(pctOf(cur))}</T>
                  </View>
                </View>
              );
            })() : null}
          </View>
        ) : null}
        {!n ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{marginBottom:6}}><Icon name="trend" size={compact?24:36} color={c.link}/></View>
          <T style={{ fontSize: 14, color: c.muted }}>{attempts.length ? 'در این بازه آزمونی نیست' : 'هنوز آزمونی نداده‌اید'}</T>
          </View>
        ) : null}
      </View>
    </View>
  );
}
