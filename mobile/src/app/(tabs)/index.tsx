import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, ScrollView, View } from 'react-native';
import { Wordmark, useStudio } from '@/ui/studio';
import { Coast } from '@/ui/coast';
import { rgba } from '@/ui/palette';
import { PROVE_BANK } from '@/lib/config';
import { COURSE } from '@/lib/course';
import { useCourseProgress } from '@/lib/course-progress';
import { RTL, tr } from '@/lib/i18n';
import { examAttempts, faNum, lessonNumber, mistakeIds, passEstimate, shuffle } from '@/lib/logic';
import { loadPromoSeen, savePromoSeen } from '@/lib/prefs';
import { usePromoGate } from '@/lib/promo-gate';
import { session } from '@/lib/session';
import { useApp } from '@/lib/store';
import { ActivityList, openAttempt } from '@/ui/activity';
import { Avatar } from '@/ui/avatar';
import { BellButton } from '@/ui/bell-button';
import { TestStats } from '@/ui/chart-view';
import { T, tap } from '@/ui/kit';
import { useNewTest } from '@/ui/new-test';
import { copy, direction, NordicAction, NordicStart } from '@/ui/nordic';
import { PassGauge } from '@/ui/pass-gauge';
import { PasskeyOffer } from '@/ui/passkey-offer';

import { TrendChart } from '@/ui/trend-chart';

export default function Home() {
  const c = useStudio();
  const {user,attempts,bank,premium,Q,newBank,ready:loaded,settings} = useApp();
  const exams = examAttempts(attempts), est = passEstimate(attempts);
  const test = useNewTest();
  const {done} = useCourseProgress();
  const [detail,setDetail] = useState(false);
  const tryout = !PROVE_BANK && !exams.length && !!newBank?.questions.length;
  const startTryout = () => {
    if (!newBank?.questions.length) return;
    tap();
    session.plan = { mode: 'demo', ids: shuffle(newBank.questions.map(q => q.id)).slice(0, 5), title: 'آزمون آزمایشی' };
    router.push('/run');
  };
  const gate = usePromoGate(user ? `${user.username}:${user.created || 0}` : ''), homeShown = useIsFocused();
  const newAccount = !!user && Date.now() - (user.created || 0) < 24 * 3600e3;
  useEffect(() => {
    if (!tryout || !loaded || !user || user.verify || !newAccount || gate !== 'done' || !homeShown) return;
    const key = `w:${user.username}:${user.created || 0}`;
    let live = true;
    loadPromoSeen().then(seen => {
      if (!live || seen.includes(key)) return;
      savePromoSeen([...seen, key].slice(-20));
      router.push('/warmup');
    });
    return () => { live = false; };
  }, [tryout, loaded, user?.username, newAccount, gate, homeShown]); // eslint-disable-line react-hooks/exhaustive-deps

  // Match the lesson list and resume target. Repeating a lesson never adds a step.
  const lessons = COURSE.flatMap(ch => ch.lessons);
  const completed = new Set(attempts.filter(a => a.mode === 'lesson').map(a => a.lesson));
  const finished = PROVE_BANK
    ? (bank?.tests.filter(l => completed.has(l.id)).length ?? 0)
    : lessons.filter(l => done[l.id]).length;

  const resume = () => {
    if (PROVE_BANK) {
      const i = bank?.tests.findIndex(l=>!completed.has(l.id)) ?? -1;
      const lesson = bank?.tests[i], ids = lesson?.qs.filter(id=>Q.has(id));
      if (!lesson || !ids?.length) return router.push('/learn-lessons');
      session.plan = {mode:'lesson',ids,lesson:lesson.id,title:tr('درس')+' '+faNum(lessonNumber(lesson.title,i))};
      router.push('/run');
    } else {
      const next = lessons.find(l=>!done[l.id]);
      if (next) router.push({pathname:'/course-lesson',params:{id:next.id}});
      else router.push('/course');
    }
  };

  const {wide,compact,room,gap,inner} = c;
  const gauge = wide ? 274 : Math.min(231,inner*.48,Math.max(143,room*.24));
  const hero = wide ? Math.min(356,Math.max(286,room*.42)) : Math.round(gauge*.84);
  const chart = wide ? Math.max(302,Math.min(390,room*.42)) : Math.min(340,Math.max(201,room*.32));
  const start = <NordicStart height={wide?54:compact?48:56} test={test} demo={tryout?startTryout:undefined}/>;
  const panel = <View testID="home-readiness-card" style={[c.card,{overflow:'hidden',height:hero,
    flexDirection:'row',borderRadius:wide?28:23}]}>
    <View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,left:0,right:0,flexDirection:'row',justifyContent:'flex-end'}}>
      <View testID="home-scene" style={{width:wide?'70%':'55%'}}>
        <Coast portrait={!wide}/>
        <LinearGradient colors={[c.panel,rgba(c.panel,0),rgba(c.panel,0)]} locations={[0,wide?.24:.28,1]}
          start={{x:RTL?1:0,y:0}} end={{x:RTL?0:1,y:0}} style={{flex:1}}/>
      </View>
    </View>
    <View style={{width:wide?'37%':'53%',justifyContent:'center',alignItems:'center',gap:wide?16:0}}>
      <PassGauge width={gauge} value={est?.prob}/>
      {wide && <View style={{width:'80%',maxWidth:284}}>{start}</View>}
    </View>
  </View>;
  return <View style={{flex:1,paddingTop:c.top,paddingBottom:c.bottom,direction,backgroundColor:c.canvas}}>
    {!wide && <View testID="main-page-header" style={[c.frame,{height:compact?56:68,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}]}>
      <Wordmark small/>
      <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
        <BellButton ink={c.ink} dot={c.link}/>
        <Pressable onPress={()=>router.navigate('/settings')} accessibilityRole="button" accessibilityLabel={tr('حساب کاربری و تنظیمات')}
          style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}>
          <Avatar size={38} premium={premium} bare/>
        </Pressable>
      </View>
    </View>}
    <ScrollView testID="main-page-scroll" style={{flex:1}} contentInsetAdjustmentBehavior="never"
      contentContainerStyle={[c.frame,{flexGrow:1,paddingTop:wide?28:4,paddingBottom:wide?28:gap,gap,
        justifyContent:detail||wide?'flex-start':'space-evenly'}]}>
      {!detail && panel}
      {!detail && !wide && start}
      <View style={{flexDirection:wide&&!detail?'row':'column',gap}}>
        <View testID="home-progress" style={[c.card,{height:detail?(wide?400:320):chart,padding:wide?24:inner<330?11:15,
          ...(wide&&!detail?{flex:1.75}:null)}]}>
          <TrendChart attempts={exams} minH={detail?120:84} compact={!wide && (compact || !detail)} onOpen={openAttempt} ink={c.ink}
            expanded={detail} onToggle={()=>setDetail(v=>!v)}/>
        </View>
        {detail ? <>
          <TestStats attempts={exams}/>
          <ActivityList attempts={exams} limit={3} title="آخرین آزمون‌ها" allHref="/history"/>
        </> : (
          <View style={{flexDirection:wide?'column':'row',gap:wide?gap:12,
            ...(wide?{flex:1}:{minHeight:compact?116:Math.min(155,room*.188)})}}>
            <NordicAction compact={compact} name="learn" count={finished} label={copy('Continue lesson','ادامهٔ درس','Fortsæt lektion')} onPress={resume}/>
            <NordicAction compact={compact} name="warning" label={copy('Review mistakes','مرور اشتباهات','Gennemgå fejl')} count={mistakeIds(attempts).length} onPress={()=>router.push('/mistakes')}/>
          </View>
        )}
      </View>
    </ScrollView>
    <PasskeyOffer wait={!settings.langChosen || (newAccount && gate !== 'done')}/>
  </View>;
}
