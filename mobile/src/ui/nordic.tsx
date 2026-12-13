import { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import { RTL, UI_LANG, tr } from '@/lib/i18n';
import { faNum, SIZES } from '@/lib/logic';
import { T, tap } from './kit';
import { Icon } from './icon';
import { useIsDark } from './theme';
import type { NewTest } from './new-test';

export const copy = (en: string, fa: string, da: string) => UI_LANG === 'fa' ? fa : UI_LANG === 'da' ? da : en;
export const direction = RTL ? 'rtl' : 'ltr';
export function useNordic() {
  const dark = useIsDark();
  return {
    dark, ink: dark ? '#f5f9ff' : '#081737', muted: dark ? '#c1d5eb' : '#415475',
    blue: dark ? '#45acff' : '#075aff', line: dark ? '#254a66' : '#cddffd',
    bg: dark ? '#051b2a' : '#eff5ff', panel: dark ? '#0d283b' : '#f8fbff',
    tile: dark ? '#102e43' : '#dfeeff', disk: dark ? '#183f61' : '#c9e2ff',
    track: dark ? '#426988' : '#ccdeff',
  };
}

export function NordicStart({ test, height, demo }: { test: NewTest; height: number; demo?: () => void }) {
  const [open, setOpen] = useState(false);
  const c = useNordic(), ins = useSafeAreaInsets();
  const close = () => setOpen(false);
  const title = copy('Start test', 'شروع آزمون', 'Start prøve');
  const disabled = !test.ready;
  const choose = (n: number) => { tap(); close(); test.startWith(n); };
  return <>
    <Pressable testID="start-test" accessibilityRole="button" disabled={disabled}
      accessibilityState={{ disabled, expanded: open }} accessibilityLabel={title}
      onPress={() => { tap(); if (!test.randomLeft && !demo) test.startWith(0); else setOpen(true); }}
      style={({ pressed }) => ({ opacity: disabled ? 0.55 : pressed ? 0.8 : 1, height, flexShrink: 0 })}>
      <LinearGradient colors={['#0764ff', '#004cf2']} start={{x:0,y:0}} end={{x:1,y:1}}
        style={{ flex: 1, borderRadius: 17, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18 }}>
        <View style={{width: 28}} />
        <T raw style={{ flex: 1, textAlign: 'center', fontWeight: '800', color: '#fff', fontSize: Math.min(25,height * 0.4), lineHeight: 34 }}>{title}</T>
        <Icon name={!test.randomLeft && !demo ? 'lock' : 'arrowLeft'} color="#fff" size={28} />
      </LinearGradient>
    </Pressable>
    <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
      <View style={{flex:1,justifyContent:'flex-end',backgroundColor:'#00143088',paddingTop:ins.top+10}}>
        <Pressable accessibilityLabel={tr('بستن')} onPress={close} style={{position:'absolute',top:0,bottom:0,left:0,right:0}} />
        <ScrollView style={{flexGrow:0, width:'100%',maxWidth:540,alignSelf:'center',backgroundColor:c.panel,borderTopLeftRadius:26,borderTopRightRadius:26}}
          contentContainerStyle={{padding:20,paddingBottom:ins.bottom+20,gap:9,direction}}>
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
            <T style={{fontWeight:'700',fontSize:18,color:c.ink}}>{tr('تعداد سؤال‌ها')}</T>
            <Pressable accessibilityRole="button" accessibilityLabel={tr('بستن')} hitSlop={8} onPress={close}><Icon name="xmark" color={c.ink} size={26}/></Pressable>
          </View>
          {[...SIZES].reverse().map(n => <Pressable key={n} accessibilityRole="button" testID={`start-${n}`} onPress={()=>choose(n)}
            style={({pressed})=>({borderRadius:14,flexDirection:'row',alignItems:'center',justifyContent:'space-between',padding:13,backgroundColor:pressed?c.disk:c.tile})}>
            <T raw style={{fontWeight:'700',color:c.ink}}>{copy(n+' questions', faNum(n)+' سؤال', n+' spørgsmål')}</T>
            <Icon name={test.randomLeft?'chevronLeft':'lock'} size={21} color={c.blue}/>
          </Pressable>)}
          {demo && <Pressable accessibilityRole="button" style={{padding:10}} onPress={()=>{close();demo();}}>
            <T raw style={{color:c.blue,textAlign:'center',fontWeight:'700'}}>{copy('Try 5 free questions','آزمون آزمایشی رایگان (۵ سؤال)','Prøv 5 gratis spørgsmål')}</T>
          </Pressable>}
        </ScrollView>
      </View>
    </Modal>
  </>;
}

export function NordicIcon({ name, color, size=26, active=false }: { name:string; color:string; size?:number; active?:boolean }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    {name==='index' ? <Path fill={active?color:'none'} d="M3 10 12 2.5 21 10V21H14.6V14H9.4V21H3Z"/>
      : name==='exam' ? <><Circle cx={12} cy={12} r={9.5}/><Circle cx={12} cy={12} r={2.6}/><Path d="M2.8 10.1 9.5 11.6M21.2 10.1 14.5 11.6M12 14.6V21.5"/></>
      : name==='learn' ? <Path d="M12 5Q7 2 2 4V20Q7 18 12 21Q17 18 22 20V4Q17 2 12 5V21"/>
      : name==='warning' ? <Path d="M10.2 4Q12 1 13.8 4L22 18Q23 21 20 21H4Q1 21 2 18ZM12 9V13M12 17V17.2"/>
      : <><Circle cx={12} cy={7} r={4.5}/><Path d="M3 21C3 11 21 11 21 21Z"/></>}
  </Svg>;
}
