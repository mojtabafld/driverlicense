// «آموزش»: five parts as cards one under the other, each with its picture (made by the server's image model; the part's
// icon until it is there) in a rounded pastel frame beside its title, a
// short line on what is in it and its progress note; a card opens its part's page: the app's own course «آموزش گام‌به‌گام» (app/course.tsx), the rules,
// the road signs, right of way and the test's glossary.
// At /app (prove.dk's copy) the cards stay two by two and the first one is prove.dk's 44 lessons one by one
// (app/learn-lessons.tsx) instead of the app's own course.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { router, useIsFocused, type Href } from 'expo-router';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { API_URL, PROVE_BANK, PROVE_PICS } from '@/lib/config';
import { COURSE } from '@/lib/course';
import { useCourseProgress } from '@/lib/course-progress';
import { faNum } from '@/lib/logic';
import { tr } from '@/lib/i18n';
import { useApp } from '@/lib/store';
import { CoachButton } from '@/ui/coach-button';
import { Icon, type IconName } from '@/ui/icon';
import { TabPage, bold, medium, useStudio } from '@/ui/studio';
import { copy } from '@/ui/nordic';
import { StudyArt } from '@/ui/study-art';
import { Card, RoundIcon, T, tap } from '@/ui/kit';
import { iconOf } from '@/ui/home-knowledge';
import { SearchBox } from '@/ui/search-box';
import type { ServiceItem } from '@/ui/service-carousel';
import { useColors, useIsDark } from '@/ui/theme';
import { mix, rgba } from '@/ui/palette';

// The five learning cards show their original illustrations inside theme-colored pastel frames.
function Part({ n, icon, title, text, note, href }: { n: number; icon: IconName; title: string; text: string; note?: string; href: Href }) {
  const c = useColors(), studio = useStudio();
  const { learnArt } = useApp();
  // The dark theme draws the card's own dark picture (6–10: the same drawing on a dark tint of its colour; Mojtaba
  // 2026-10-22) once the server has made it, with the light theme's fade; until then the light one.
  const dark = useIsDark(), pn = dark && learnArt[n + 5] ? n + 5 : n, v = learnArt[pn];
  // Short phones: lower cards; very short ones (iPhone SE first generation) without the short line, so all five fit
  // above the tab bar (Mojtaba 2026-10-22). The height left by the status bar and the home indicator counts (an
  // iPhone's 844 points are about 760 there).
  const ins = useSafeAreaInsets(), h = useWindowDimensions().height - ins.top - ins.bottom, short = h < 780, tiny = h < 640;
  const pictureSize = tiny ? 40 : short ? 48 : 68;
  const frameColors = [mix(c.link, c.surface, dark ? 0.82 : 0.86), mix(c.link, c.surface, dark ? 0.92 : 0.96)] as const;
  // The round ‹ at the card's end, beside the words, not on the picture (Mojtaba 2026-10-22).
  const arrow = (
    <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="chevronLeft" size={14} color={c.muted} weight="semibold" />
    </View>
  );
  return (
    <Card onPress={() => router.push(href)} style={{...studio.card,flexGrow:1,flexShrink:0,padding:0,overflow:'hidden',minHeight:studio.wide?112:tiny?58:short?70:96,...(studio.wide && n>1?{width:'48%'}:null)}}>
      <View accessibilityRole="button" accessibilityLabel={title} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: tiny ? 6 : short ? 7 : 12, paddingHorizontal: 12 }}>
        <LinearGradient colors={frameColors} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
          style={{ width: pictureSize, height: pictureSize, flexShrink: 0, borderRadius: pictureSize * 14 / 48, borderWidth: 1.2,
            borderColor: rgba(c.link, dark ? 0.28 : 0.18), alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {v ? <Image source={{ uri: `${API_URL}/learn-art/${pn}.png?v=${v}-c3` }} style={{ width: '100%', height: '100%' }} contentFit="contain" transition={250} />
            : <Icon name={icon} size={Math.round(pictureSize * 0.65)} color={c.link} weight="semibold" />}
        </LinearGradient>
        <View style={{ flex: 1, gap: 1 }}>
          <T style={{ fontSize: short ? 16 : 17.5, lineHeight: short ? 22 : 25, fontFamily:bold }} numberOfLines={short ? 1 : 2}>{title}</T>
          {tiny ? null : <T style={{ fontSize: 12.5, lineHeight: 18, color: c.muted }} numberOfLines={1}>{text}</T>}
          {note ? <T style={{ fontSize: 11.5, lineHeight: 17, color: c.faint }} numberOfLines={1}>{note}</T> : null}
        </View>
        {arrow}
      </View>
    </Card>
  );
}

// /app (prove.dk's copy) keeps its cards two by two, each with its picture on top.
function Tile({ n, icon, title, note, href }: { n: number; icon: IconName; title: string; note?: string; href: Href }) {
  const c = useColors();
  const { learnArt } = useApp();
  const short = useWindowDimensions().height < 700; // less text on short screens
  // The dark theme's own pictures (6–10) here too (Mojtaba 2026-10-22), as on the main site's cards.
  const pn = useIsDark() && learnArt[n + 5] ? n + 5 : n, v = learnArt[pn];
  return (
    <Card onPress={() => router.push(href)} style={{ flex: 1, padding: 0, overflow: 'hidden' }}>
      {/* The picture, whole (never cropped), in the card's top, the rest of
          it in the picture's own background colour; the icon on a soft tile until the picture is made. */}
      <View style={{ height: short ? 96 : 120, backgroundColor: v ? 'transparent' : c.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
        {v ? <Image source={{ uri: `${API_URL}/learn-art/${pn}.png?v=${v}-c3` }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} contentFit="contain" transition={250} />
          : <Icon name={icon} size={40} color={c.link} weight="semibold" />}
      </View>
      <View style={{ padding: 12, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <T style={{ flex: 1, fontWeight: '700', fontSize: 17.5, lineHeight: 26 }} numberOfLines={1}>{title}</T>
          <Icon name="chevronLeft" size={15} color={c.faint} weight="semibold" />
        </View>
        {/* A line for the note on every card (empty when there is none), so the four pictures are the same size. */}
        <T style={{ color: c.text, fontSize: 11.5, lineHeight: 17, height: 17, fontWeight: '600' }} numberOfLines={1}>{note ?? ''}</T>
      </View>
    </Card>
  );
}

// The main site's learn tab in the home page's language (Mojtaba 2026-11-08, after fonts.google.com/knowledge): the
// search, then the course as a section (its title, a line with how far you are, its chapters as outlined tiles that
// scroll sideways, «همه‌ی فصل‌ها»), then the guides as gradient cards that slide sideways (rules, signs, right of way,
// glossary; outlined tiles until 2026-11-13).
const CHAPTER_ICON: Record<string, IconName> = { ready: 'car', road: 'road', priority: 'priority', signs: 'sign', manoeuvres: 'parking',
  people: 'person', special: 'headlight', incidents: 'warning', final: 'exam' };
// The guides, as the home page's tall gradient cards that slide sideways (ui/service-carousel.tsx; Mojtaba 2026-11-13;
// a grid of outlined tiles before).
const GUIDES: ServiceItem[] = [
  { number: '001', title: 'قوانین', description: 'قوانین مهم به زبان ساده', icon: 'rules', tone: 'purple', onPress: () => router.push('/rules') },
  { number: '002', title: 'علائم رانندگی', description: 'تابلوها و خط‌کشی‌ها', icon: 'sign', tone: 'red', onPress: () => router.push('/signs') },
  { number: '003', title: 'آموزش حق تقدم', description: 'چه کسی اول می‌رود؟', icon: 'priority', tone: 'amber', onPress: () => router.push('/priority') },
  { number: '004', title: 'واژه‌نامه‌ی آزمون', description: 'واژه‌های دانمارکی آزمون', icon: 'translate', tone: 'blue', onPress: () => router.push('/glossary') },
];
function LearnSections({ search }: { search: ReactNode }) {
  const { done } = useCourseProgress(), s = useStudio();
  const lessons = COURSE.flatMap(ch => ch.lessons), finished = lessons.filter(l => done[l.id]).length;
  const next = lessons.find(l=>!done[l.id]);
  const gap = s.wide?16:12;
  const columns = s.wide?4:2;
  const heading = {fontFamily:medium,fontSize:s.wide?23:20,lineHeight:30};
  return (
    <View style={{gap:s.wide?24:18}}>
      {search}
      <Pressable testID="course-resume" accessibilityRole="button"
        onPress={()=>{tap();if(next)router.push({pathname:'/course-lesson',params:{id:next.id}});else router.push('/course');}}
        style={({pressed})=>({...s.card,backgroundColor:s.panel,padding:s.wide?26:16,flexDirection:'row',
          gap:s.wide?24:12,alignItems:'center',opacity:pressed?.8:1})}>
        <StudyArt name="learn" size={s.wide?94:s.width<360?48:64}/>
        <View style={{flex:1,gap:6}}>
          <T raw style={{fontFamily:medium,color:s.link,fontSize:13,lineHeight:20}}>
            {next?(finished?copy('Continue lesson','ادامهٔ درس','Fortsæt lektion'):copy('First lesson','اولین درس','Første lektion')):tr('همه‌ی فصل‌ها')}
          </T>
          <T numberOfLines={2} style={heading}>{next?.title ?? 'آموزش گام‌به‌گام'}</T>
          <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
            <View style={{flex:1,height:7,borderRadius:6,backgroundColor:s.track,overflow:'hidden'}}>
              <View style={{width:`${100*finished/Math.max(1,lessons.length)}%`,height:7,backgroundColor:s.link,borderRadius:6}}/>
            </View>
            <T raw style={{fontSize:13,fontFamily:medium,writingDirection:'ltr'}}>{faNum(finished)}/{faNum(lessons.length)}</T>
          </View>
        </View>
        <Icon name="arrowLeft" color={s.link} size={23}/>
      </Pressable>
      <View style={{gap:10}}>
        <T style={heading}>راهنماها</T>
        <View style={{flexWrap:'wrap',flexDirection:'row',gap}}>
          {GUIDES.map((g,i)=>
            <Pressable key={g.number} accessibilityRole="button" testID={'guide-'+g.number} onPress={()=>{tap();g.onPress?.();}}
              style={({pressed})=>({width:Math.floor((s.inner-gap*(columns-1))/columns),minHeight:s.wide?138:110,
                borderRadius:24,overflow:'hidden',alignItems:'center',justifyContent:'center',gap:8,
                padding:12,backgroundColor:s.panel,opacity:pressed?.8:1})}>
              <View style={{position:'absolute',top:12,end:12}}><Icon name="arrowUpRight" color={s.ink} size={16}/></View>
              <View style={{padding:11,borderRadius:24,backgroundColor:s.tile}}><Icon name={g.icon} color={s.dark?s.ink:['#426DA2','#202B3D','#13795E','#CD442A'][i]} size={s.wide?32:26}/></View>
              <T style={{fontFamily:medium,textAlign:'center',fontSize:s.wide?17:15,lineHeight:22}}>{g.title}</T>
            </Pressable>)}
        </View>
      </View>
      <View style={{gap:12}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
          <T style={{...heading,flex:1}}>آموزش گام‌به‌گام</T>
          <Pressable accessibilityRole="button" style={{paddingVertical:8,flexDirection:'row',alignItems:'center'}} onPress={()=>{tap();router.push('/course');}}>
            <T style={{fontFamily:medium,fontSize:14,color:s.link}}>همه‌ی فصل‌ها</T><Icon name="chevronLeft" color={s.link} size={18}/>
          </Pressable>
        </View>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap}}>
          {COURSE.map((ch,i)=>{
            const remaining=ch.lessons.find(l=>!done[l.id]);
            const lesson=remaining ?? ch.lessons[0];
            return <Pressable key={ch.id} accessibilityRole="button"
              onPress={()=>{tap();router.push({pathname:'/course-lesson',params:{id:lesson.id}});}}
              style={({pressed})=>({...s.card,width:s.wide?Math.floor((s.inner-gap)/2):'100%',
                flexDirection:'row',alignItems:'center',gap:13,padding:16,opacity:pressed?.8:1})}>
              <View style={{padding:11,backgroundColor:s.tile,borderRadius:25}}>
                <Icon name={CHAPTER_ICON[ch.id] ?? iconOf(ch.title)} size={25} color={s.link}/>
              </View>
              <View style={{flex:1,gap:3}}>
                <T style={{fontFamily:medium,fontSize:16,lineHeight:22}}>{ch.title}</T>
                <T style={{fontSize:13,color:s.muted,lineHeight:20}}>{ch.sub}</T>
              </View>
              {remaining?<T raw style={{color:s.muted,fontFamily:medium}}>{faNum(i+1)}</T>:<Icon name="checkCircle" size={22} color={s.link}/>}
            </Pressable>;
          })}
        </View>
      </View>
    </View>
  );
}

export default function Learn() {
  const focused = useIsFocused(), studio = useStudio();
  const [searchDocked, setSearchDocked] = useState(false);
  const [searchHeight, setSearchHeight] = useState(56);
  // Screen places its first body item 6px below the fixed header. Keep this slot's size while search is in the header.
  const search = <View onLayout={e => setSearchHeight(e.nativeEvent.layout.height)}
    pointerEvents={searchDocked ? 'none' : 'auto'} aria-hidden={searchDocked || undefined} style={{ opacity: searchDocked ? 0 : 1 }}>
    {searchDocked ? <View style={{ height: searchHeight }} /> : <SearchBox />}
  </View>;
  const { done } = useCourseProgress();
  const { bank, attempts } = useApp();
  const ready = COURSE.flatMap(ch => ch.lessons), finished = ready.filter(l => done[l.id]).length;
  const tried = new Set(attempts.filter(a => a.mode === 'lesson').map(a => a.lesson)).size, all = bank?.tests.length ?? 44;
  return (
    <TabPage id="lessons-page" title={copy('Lessons','آموزش','Lektioner')}
      headerContent={!PROVE_PICS && searchDocked ? <SearchBox compact/> : undefined}
      onScrollY={!PROVE_PICS ? y=>{if(focused)setSearchDocked(y>=searchHeight+6);} : undefined}
      actions={<><CoachButton from="learn"/><RoundIcon icon="calendar" label="تقویم" onPress={()=>router.push('/calendar')}/></>}>
      {PROVE_PICS ? (
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Tile n={1} icon="learn" title="آموزش درس‌به‌درس" href="/learn-lessons"
              note={tried ? `${faNum(tried)} از ${faNum(all)} درس انجام شده` : undefined} />
            <Tile n={2} icon="rules" title="قوانین" href="/rules" />
          </View>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Tile n={3} icon="sign" title="علائم رانندگی" href="/signs" />
            <Tile n={4} icon="priority" title="آموزش حق تقدم" href="/priority" />
          </View>
        </View>
      ) : (
        PROVE_BANK ? (
        <View style={{ gap:studio.gap }}>
          {/* Search the learning pages (the course, rules, signs, right of way) by their words and, with «جستجو», by the
              AI; the results open on their own page (app/course-search.tsx). */}
          {search}
          {/* /app: prove.dk's 44 numbered tests in place of the app's own course (Mojtaba 2026-10-20). */}
          {PROVE_BANK ? (
            <Part n={1} icon="learn" title="آموزش درس‌به‌درس" href="/learn-lessons" text={`${faNum(all)} درس رسمی`}
              note={tried ? `${faNum(tried)} از ${faNum(all)} درس انجام شده` : undefined} />
          ) : (
            <Part n={1} icon="learn" title="آموزش گام‌به‌گام" href="/course" text="فصل به فصل، مثل آزمون"
              note={finished ? `${faNum(finished)} از ${faNum(ready.length)} درس انجام شده` : undefined} />
          )}
          <View style={{flexDirection:studio.wide?'row':'column',flexWrap:'wrap',gap:studio.gap}}>
          <Part n={2} icon="rules" title="قوانین" href="/rules" text="قوانین مهم به زبان ساده" />
          <Part n={3} icon="sign" title="علائم رانندگی" href="/signs" text="تابلوها و خط‌کشی‌ها" />
          <Part n={4} icon="priority" title="آموزش حق تقدم" href="/priority" text="چه کسی اول می‌رود؟" />
          <Part n={5} icon="translate" title="واژه‌نامه‌ی آزمون" href="/glossary" text="واژه‌های دانمارکی آزمون" />
          </View>
        </View>
        ) : <LearnSections search={search} />
      )}
    </TabPage>
  );
}
