import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Attempt } from '@/lib/bank';
import { PROVE_BANK } from '@/lib/config';
import { COURSE } from '@/lib/course';
import { useCourseProgress } from '@/lib/course-progress';
import { tr } from '@/lib/i18n';
import { examAttempts, faNum, lessonNumber, mistakeIds, passEstimate, pctOf, shuffle } from '@/lib/logic';
import { loadPromoSeen, savePromoSeen } from '@/lib/prefs';
import { usePromoGate } from '@/lib/promo-gate';
import { session } from '@/lib/session';
import { useApp } from '@/lib/store';
import { ActivityList, openAttempt, pctText } from '@/ui/activity';
import { Avatar } from '@/ui/avatar';
import { BellButton } from '@/ui/bell-button';
import { TestStats } from '@/ui/chart-view';
import { Icon } from '@/ui/icon';
import { T, tap } from '@/ui/kit';
import { useNewTest } from '@/ui/new-test';
import { copy, direction, NordicIcon, NordicStart, useNordic } from '@/ui/nordic';
import { PassGauge } from '@/ui/pass-gauge';
import { PasskeyOffer } from '@/ui/passkey-offer';
import { TAB_BAR_H } from '@/ui/tabs/tab-look';
import { TrendChart } from '@/ui/trend-chart';

function Progress({exams, height, expand}: {exams:Attempt[]; height:number; expand:()=>void}) {
  const c = useNordic();
  const recent = exams.slice(-6);
  const title = copy('Progress','پیشرفت','Fremskridt');
  return <View testID="home-progress" style={{height, borderRadius:19, borderWidth:1, borderColor:c.line, backgroundColor:c.panel, paddingHorizontal:15,paddingVertical:10, gap:10}}>
    <Pressable onPress={()=>{tap();expand();}} accessibilityRole="button" accessibilityLabel={tr('تاریخچه‌ی آزمون‌ها')}
      style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
      <T raw style={{color:c.ink,fontSize:19,lineHeight:26,fontWeight:'800'}}>{title}</T>
      <Icon name="chevronLeft" color={c.muted} size={19}/>
    </Pressable>
    {recent.length ? <View style={{flex:1,flexDirection:'row',direction:'ltr',gap:9,paddingVertical:8}}>
      <View style={{width:42,justifyContent:'space-between',marginVertical:-9}}>
        {[100,75,50,25,0].map(n=><T key={n} raw numberOfLines={1} adjustsFontSizeToFit style={{color:c.muted,fontSize:13,lineHeight:18,textAlign:'right',writingDirection:'ltr'}}>{pctText(n/100)}</T>)}
      </View>
      <View style={{flex:1}}>
        <View pointerEvents="none" style={{position:'absolute',top:0,bottom:0,left:0,right:0,justifyContent:'space-between'}}>
          {[0,1,2,3,4].map(n=><View key={n} style={{height:1,backgroundColor:c.line}}/>)}
        </View>
        <View style={{flex:1,flexDirection:'row',alignItems:'stretch',justifyContent:'space-evenly'}}>
          {recent.map((a,i)=>{
            const pct = pctOf(a), alpha = 1-(recent.length-1-i)*0.13;
            return <Pressable accessibilityRole="button" accessibilityLabel={pctText(pct)} key={a.at+':'+i}
              testID={'score-'+i} onPress={()=>{tap();openAttempt(a);}}
              style={({pressed})=>({flex:1,alignItems:'center',justifyContent:'flex-end',opacity:pressed?0.65:1})}>
              <LinearGradient colors={c.dark?['#53baff','#0075ff']:['#4ba3ff','#0055ff']}
                style={{height:`${pct*100}%`,minHeight:2,width:'75%',maxWidth:45,borderRadius:6,opacity:alpha}}/>
            </Pressable>;
          })}
        </View>
      </View>
    </View> : <View style={{flex:1,alignItems:'center',justifyContent:'center',gap:6}}>
      <Icon name="chart" color={c.blue} size={26}/>
      <T raw style={{fontSize:14,lineHeight:21,textAlign:'center',color:c.muted}}>{copy('Take your first test to see your progress.','برای دیدن پیشرفت، اولین آزمون را انجام دهید.','Tag din første prøve for at se dine fremskridt.')}</T>
    </View>}
  </View>;
}

function Action({name,label,count,onPress,compact}:{name:'learn'|'warning';label:string;count?:number;onPress:()=>void;compact:boolean}) {
  const c = useNordic(), size = compact ? 42 : 54;
  return <Pressable accessibilityRole="button" testID={'home-'+name} onPress={()=>{tap();onPress();}}
    style={({pressed})=>({flex:1,borderRadius:20,borderWidth:1,borderColor:c.line,alignItems:'center',
      backgroundColor:c.tile,opacity:pressed?0.7:1,paddingVertical:compact?7:10,paddingHorizontal:6,justifyContent:'center',gap:4})}>
    <View style={{width:size,height:size,backgroundColor:c.disk,borderRadius:size/2,alignItems:'center',justifyContent:'center'}}>
      <NordicIcon name={name} size={size*0.6} color={c.blue}/>
    </View>
    <T raw numberOfLines={2} adjustsFontSizeToFit style={{textAlign:'center',fontSize:compact?16:18,fontWeight:'800',color:c.ink,lineHeight:compact?19:22}}>{label}</T>
    {count!=null && <View style={{paddingHorizontal:18,borderRadius:16,backgroundColor:c.disk}}>
      <T raw style={{color:c.blue,fontSize:15,fontWeight:'800',lineHeight:20}}>{faNum(count)}</T>
    </View>}
  </Pressable>;
}

export default function Home() {
  const c = useNordic(), ins = useSafeAreaInsets(), {width,height} = useWindowDimensions();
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

  const resume = () => {
    if (PROVE_BANK) {
      const completed = new Set(attempts.filter(a=>a.mode==='lesson').map(a=>a.lesson));
      const i = bank?.tests.findIndex(l=>!completed.has(l.id)) ?? -1;
      const lesson = bank?.tests[i], ids = lesson?.qs.filter(id=>Q.has(id));
      if (!lesson || !ids?.length) return router.push('/learn-lessons');
      session.plan = {mode:'lesson',ids,lesson:lesson.id,title:tr('درس')+' '+faNum(lessonNumber(lesson.title,i))};
      router.push('/run');
    } else {
      const next = COURSE.flatMap(ch=>ch.lessons).find(l=>!done[l.id]);
      if (next) router.push({pathname:'/course-lesson',params:{id:next.id}});
      else router.push('/course');
    }
  };

  const available = height-ins.top-ins.bottom-TAB_BAR_H;
  const compact = available<655;
  const gap = Math.max(9,Math.min(18,Math.round(available*0.019)));
  const gauge = Math.min(width-56,364,Math.max(214,available*0.44));
  const chart = Math.max(145, Math.min(224,Math.round(available*0.245)));
  const button = Math.max(48,Math.min(66,Math.round(available*0.083)));
  return <LinearGradient colors={c.dark?['#082335','#041725']:['#f6f9ff','#ebf3ff']}
    style={{flex:1,paddingTop:ins.top,paddingBottom:TAB_BAR_H+ins.bottom,direction}}>
    <View testID="main-page-header" style={{width:'100%',maxWidth:570,alignSelf:'center',height:compact?56:72,
      paddingHorizontal:20,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
      <Pressable onPress={()=>router.navigate('/settings')} accessibilityRole="button" accessibilityLabel={tr('حساب کاربری و تنظیمات')}>
        <Avatar size={44} premium={premium} bare/>
      </Pressable>
      <View style={{flexDirection:'row',direction:'ltr'}} accessible accessibilityLabel="TeoriPro">
        {['Teori','Pro'].map((part,i)=><T key={part} raw style={{fontWeight:'800',fontSize:29,lineHeight:39,
          letterSpacing:-1,writingDirection:'ltr',color:i?c.blue:c.ink}}>{part}</T>)}
      </View>
      <BellButton ink={c.ink} dot={c.blue}/>
    </View>
    <ScrollView testID="main-page-scroll" style={{flex:1}} contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{flexGrow:1,paddingHorizontal:18,paddingVertical:gap,gap,width:'100%',maxWidth:570,alignSelf:'center',justifyContent:'space-evenly'}}>
      {detail ? <>
        <Pressable accessibilityRole="button" testID="close-progress" onPress={()=>setDetail(false)}
          style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingVertical:8}}>
          <T raw style={{fontWeight:'700',fontSize:18,color:c.ink}}>{copy('Progress','پیشرفت','Fremskridt')}</T>
          <Icon name="xmark" color={c.ink} size={24}/>
        </Pressable>
        <View style={{height:320,padding:14,borderRadius:20,backgroundColor:c.panel}}>
          <TrendChart attempts={exams} minH={120} compact={compact} onOpen={openAttempt} ink={c.ink}/>
        </View>
        <TestStats attempts={exams}/>
        <ActivityList attempts={exams} limit={3} title="آخرین آزمون‌ها" allHref="/history"/>
      </> : <>
        <PassGauge width={gauge} value={est?.prob}/>
        <NordicStart height={button} test={test} demo={tryout?startTryout:undefined}/>
        <Progress height={chart} exams={exams} expand={()=>setDetail(true)}/>
        <View style={{flexDirection:'row',gap:13,minHeight:compact?120:Math.min(165,available*0.195)}}>
          <Action compact={compact} name="learn" label={copy('Continue\nlesson','ادامهٔ درس','Fortsæt\nlektion')} onPress={resume}/>
          <Action compact={compact} name="warning" label={copy('Review\nmistakes','مرور اشتباهات','Gennemgå\nfejl')} count={mistakeIds(attempts).length} onPress={()=>router.push('/mistakes')}/>
        </View>
      </>}
    </ScrollView>
    <PasskeyOffer wait={!settings.langChosen || (newAccount && gate !== 'done')}/>
  </LinearGradient>;
}
