import { useState } from 'react';
import { Modal, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import { RTL, UI_LANG, tr } from '@/lib/i18n';
import { readTestSize, saveTestSize } from '@/lib/prefs';
import { faNum, FULL, SIZES } from '@/lib/logic';
import { T, tap } from './kit';
import { Icon } from './icon';
import { mix, rgba } from './palette';
import { luminance, textOn } from './tabs/tab-look';
import { useColors, useIsDark } from './theme';
import type { NewTest } from './new-test';

export const copy = (en: string, fa: string, da: string) => UI_LANG === 'fa' ? fa : UI_LANG === 'da' ? da : en;
export const direction = RTL ? 'rtl' : 'ltr';

// Keep the brightest end of the gradient readable under light text and icons.
function shadeForLightText(base: string, foreground: string, shade: string) {
  const maxLum = (luminance(foreground) + 0.05) / 4.5 - 0.05;
  let fill = base;
  for (let i = 1; i <= 20 && luminance(fill) > maxLum; i++) {
    fill = mix(base, shade, i / 20);
  }
  return fill;
}

// Keep the Nordic layout while deriving every surface from the account palette.
export function useNordic() {
  const dark = useIsDark(), theme = useColors();
  const { accent, text: ink, surface } = theme;
  const panel = dark ? mix(surface, accent, 0.045) : mix('#ffffff',accent,0.008);
  const disk = mix(panel, accent, 0.16);
  // Retain the hue on tinted badges, darkening or lightening only as needed.
  let link = theme.link;
  const bgLum = luminance(disk);
  for (let step = 1; step <= 10; step++) {
    const fg = luminance(link);
    if ((Math.max(fg, bgLum) + 0.05) / (Math.min(fg, bgLum) + 0.05) >= 4.5) break;
    link = mix(theme.link, ink, step / 10);
  }
  const onAccent = dark ? textOn(accent, theme.accentText) : '#ffffff';
  const button = dark ? accent : shadeForLightText(accent, onAccent, '#000000');
  const edge = mix(button, luminance(onAccent) > 0.5 ? '#000000' : '#ffffff', 0.09);
  return {
    dark, ink, accent, link, button, onAccent, edge, panel, disk,
    background: [mix(theme.bg, accent, 0.025), mix(theme.bg, accent, 0.075)] as const,
    line: mix(theme.line, accent, 0.12), tile: mix(panel, accent, dark ? .09 : .095),
    track: mix(panel, accent, dark ? 0.23 : 0.17),
    scrim: rgba(mix('#000000', accent, 0.14), 0.55),
  };
}

export function NordicStart({ test, height, demo }: { test: NewTest; height: number; demo?: () => void }) {
  const [open, setOpen] = useState(false);
  const c = useNordic(), ins = useSafeAreaInsets();
  const wide = useWindowDimensions().width >= 900;
  const close = () => setOpen(false);
  const title = copy('Start test', 'شروع آزمون', 'Start prøve');
  const disabled = !test.ready;
  // Soften the active accent against the current panel, especially in dark mode.
  const foreground = c.dark ? mix(c.link, '#ffffff', 0.84) : '#ffffff';
  const shade = c.dark ? c.panel : c.ink;
  const fill = shadeForLightText(mix(c.accent, c.panel, c.dark ? 0.18 : 0.07), foreground, shade);
  const edge = mix(fill, shade, c.dark ? 0.07 : 0.10);
  const [size, setSize] = useState(FULL);
  const showPicker = () => {
    tap();
    if (!test.randomLeft && !demo) return test.startWith(0);
    const saved = readTestSize();
    setSize(SIZES.includes(saved) ? saved : FULL);
    setOpen(true);
  };
  const confirm = () => {
    if (disabled) return;
    tap();
    close();
    if (test.randomLeft) saveTestSize(size);
    test.startWith(size);
  };
  return <>
    <Pressable testID="start-test" accessibilityRole="button" disabled={disabled}
      accessibilityState={{ disabled, expanded: open }} accessibilityLabel={title}
      onPress={showPicker}
      style={({ pressed }) => ({ opacity: disabled ? 0.55 : pressed ? 0.8 : 1, height, flexShrink: 0 })}>
      <LinearGradient colors={[fill,edge]} start={{x:0,y:0}} end={{x:1,y:1}}
        style={{ flex: 1, borderRadius: 17, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18,justifyContent:'center',gap:12 }}>
        <T raw testID="start-test-label" style={{ textAlign: 'center', fontFamily: RTL?'Vazirmatn-700':'GSans-700', color: foreground, fontSize: 18, lineHeight: 34 }}>{title}</T>
        <Icon name={!test.randomLeft && !demo ? 'lock' : 'arrowLeft'} color={foreground} size={22} />
      </LinearGradient>
    </Pressable>
    <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
      <View style={{flex:1,justifyContent:wide?'center':'flex-end',backgroundColor:c.scrim,paddingTop:ins.top+10}}>
        <Pressable accessibilityLabel={tr('بستن')} onPress={close} style={{position:'absolute',top:0,bottom:0,left:0,right:0}} />
        <ScrollView style={{flexGrow:0, width:'100%',maxWidth:490,alignSelf:'center',backgroundColor:c.panel,borderRadius:wide?26:0,borderTopLeftRadius:26,borderTopRightRadius:26}}
          contentContainerStyle={{padding:20,paddingTop:wide?22:10,paddingBottom:ins.bottom+20,gap:18,direction}}>
          {!wide && <View style={{alignSelf:'center',width:40,height:5,borderRadius:3,backgroundColor:c.line}}/>}
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
            <T style={{fontWeight:'700',fontSize:18,color:c.ink}}>{tr('تعداد سؤال‌ها')}</T>
            <Pressable accessibilityRole="button" accessibilityLabel={tr('بستن')} hitSlop={8} onPress={close}><Icon name="xmark" color={c.ink} size={26}/></Pressable>
          </View>
          <View testID="test-size-picker" style={{flexDirection:'row',borderRadius:16,overflow:'hidden',
            backgroundColor:c.tile,borderColor:c.line,borderWidth:1}}>
            {SIZES.map((n,i) => {
              const selected = n === size;
              return <Pressable key={n} accessibilityRole="button" accessibilityState={{selected}}
                accessibilityLabel={copy(n+' questions',faNum(n)+' سؤال',n+' spørgsmål')}
                testID={`start-${n}`} onPress={()=>{tap();setSize(n);}}
                style={({pressed})=>({flex:1,minHeight:52,justifyContent:'center',alignItems:'center',
                  borderStartWidth:i && !selected && SIZES[i-1]!==size ? 1 : 0,borderColor:c.line,
                  backgroundColor:selected?fill:pressed?c.disk:'transparent'})}>
                <T raw style={{fontWeight:'700',fontSize:18,color:selected?foreground:c.ink}}>{faNum(n)}</T>
              </Pressable>;
            })}
          </View>
          <View style={{alignItems:'center',gap:4,paddingVertical:6}}>
            <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
              <NordicIcon name="clock" size={23} color={c.ink}/>
              <T raw testID="test-duration" accessibilityLiveRegion="polite" style={{fontWeight:'700',fontSize:21,lineHeight:30,color:c.ink}}>
                {copy(size+' minutes',faNum(size)+' دقیقه',size+' minutter')}
              </T>
            </View>
            <T raw style={{fontSize:14,color:mix(c.ink,c.panel,.28)}}>
              {copy('1 minute per question','۱ دقیقه برای هر سؤال','1 minut pr. spørgsmål')}
            </T>
          </View>
          <Pressable testID="confirm-start-test" accessibilityRole="button" disabled={disabled}
            onPress={confirm} style={({pressed})=>({opacity:disabled ? .55 : pressed ? .82 : 1})}>
            <LinearGradient colors={[fill,edge]} start={{x:0,y:0}} end={{x:1,y:1}}
              style={{minHeight:54,borderRadius:17,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10}}>
              <Icon name={test.randomLeft?'play':'lock'} size={20} color={foreground}/>
              <T raw style={{fontWeight:'700',fontSize:18,color:foreground}}>{title}</T>
            </LinearGradient>
          </Pressable>
          {demo && <Pressable accessibilityRole="button" style={{padding:10}} onPress={()=>{close();demo();}}>
            <T raw style={{color:c.link,textAlign:'center',fontWeight:'700'}}>{copy('Try 5 free questions','آزمون آزمایشی رایگان (۵ سؤال)','Prøv 5 gratis spørgsmål')}</T>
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
      : name==='clock' ? <><Circle cx={12} cy={12} r={9.5}/><Path d="M12 6V12L16 14"/></>
      : name==='learn' ? <Path d="M12 5Q7 2 2 4V20Q7 18 12 21Q17 18 22 20V4Q17 2 12 5V21"/>
      : name==='warning' ? <Path d="M10.2 4Q12 1 13.8 4L22 18Q23 21 20 21H4Q1 21 2 18ZM12 9V13M12 17V17.2"/>
      : <><Circle cx={12} cy={7} r={4.5}/><Path d="M3 21C3 11 21 11 21 21Z"/></>}
  </Svg>;
}

export function NordicAction({prefix="home",name,label,count,total,onPress,compact}:{prefix?:'home'|'exam';name:'clock'|'learn'|'warning';label:string;count:number;total?:number;onPress:()=>void;compact:boolean}) {
  const c = useNordic();
  const {width} = useWindowDimensions();
  const wide = width >= 900;
  const font = RTL?'Vazirmatn-700':'GSans-700';
  const lesson = name === 'learn';
  const color = name !== 'warning' ? (c.dark?'#80baff':'#0769da') : (c.dark?'#64dfb0':'#008356');
  const badge = mix(c.panel,color,c.dark ? .18 : .12);
  const small = !wide && (compact || width < 360);
  const size = small ? 32 : 40;
  const progress = total ? Math.min(1,count/total) : 0;
  return (
    <Pressable testID={prefix+'-'+name} accessibilityRole="button" onPress={()=>{tap();onPress();}}
      style={({pressed,hovered}:{pressed:boolean;hovered?:boolean})=>({
        flex:1,minWidth:0,justifyContent:'space-between',gap:small?3:5,
        backgroundColor:pressed?badge:c.panel,borderWidth:1,borderColor:hovered?color:mix(c.panel,c.ink,c.dark ? .21 : .16),
        borderRadius:20,paddingHorizontal:small?11:wide?18:14,paddingVertical:small||wide?9:12,
        transform:[{scale:pressed ? .98 : 1}],
      })}>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start'}}>
        <View testID={prefix+'-art-'+name} style={{width:size,height:size,borderRadius:size*.29,
          alignItems:'center',justifyContent:'center',backgroundColor:badge}}>
          <NordicIcon name={name} color={color} size={small?21:25}/>
        </View>
        <Icon name="arrowUpRight" size={small?17:20} color={color}/>
      </View>
      <View style={{gap:small?0:2}}>
        <View style={{flexDirection:'row',direction:'ltr',alignSelf:'flex-start',alignItems:'baseline',gap:5}}>
          <T raw testID={prefix+'-count-'+name} style={{fontFamily:font,fontSize:small?26:32,lineHeight:small?30:37,color:c.ink}}>{faNum(count)}</T>
          {lesson && !!total && <T raw testID="home-lesson-total" style={{fontFamily:font,fontSize:small?16:19,lineHeight:23,
            writingDirection:'ltr',color:mix(c.ink,c.panel,.35)}}>{'/ '+faNum(total)}</T>}
        </View>
        <T raw numberOfLines={2} adjustsFontSizeToFit style={{fontFamily:font,fontSize:small?13:wide?17:15,
          lineHeight:small?18:21,color:c.ink}}>{label}</T>
      </View>
      <View style={{height:small?5:6,marginTop:small?2:4}}>
        {lesson && <View testID="home-lesson-track" style={{flex:1,borderRadius:6,backgroundColor:badge,overflow:'hidden'}}>
          <View testID="home-lesson-fill" style={{height:'100%',width:`${progress*100}%`,borderRadius:6,backgroundColor:color}}/>
        </View>}
      </View>
    </Pressable>
  );
}
