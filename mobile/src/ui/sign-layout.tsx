import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { RTL } from '@/lib/i18n';
import { Image } from 'expo-image';
import { T, useHeaderTop } from './kit';
import { copy, direction } from './nordic';
import { PageScroll } from './page-scroll';
import { mix } from './palette';
import { Wordmark, bold, medium, useStudio } from './studio';

export function SignLayout({children, action, step, fullHeight=false, keyboard=0}:{
  children:ReactNode; action?:ReactNode; step?:boolean; fullHeight?:boolean; keyboard?:number;
}) {
  const s = useStudio();
  const background = fullHeight ? s.panel : s.canvas;
  useHeaderTop(background);
  const tint = mix(s.panel, s.accent, s.dark ? 0.13 : 0.12);
  const inset = s.width > 1060 ? 42 : 30;
  const small = s.height < 740;
  const headerHeight = s.wide?92:small?60:74;
  const formPadding = s.wide?40:small?18:26;
  // On phones the title follows the artwork. Leave room for the controls on short screens.
  const available = s.height - s.ins.top - s.ins.bottom;
  const artHeight = fullHeight
    ? Math.max(121, Math.min(s.height/2 - s.ins.top - headerHeight - formPadding - 16.5,
        available - headerHeight - (small?340:405)))
    : Math.min(242, Math.max(121, available*.26));
  return <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined}
    style={{flex:1,backgroundColor:background,direction,paddingBottom:keyboard}}>
    <StatusBar style={s.dark?'light':'dark'}/>
    <PageScroll keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{flexGrow:1}}>
      <View testID={fullHeight?'sign-layout':undefined} style={{flexGrow:1,paddingTop:s.ins.top,
        paddingBottom:s.ins.bottom+(fullHeight?0:s.wide?36:14),backgroundColor:background}}>
      <View style={[s.frame,{maxWidth:s.wide?1160:510,flexGrow:1},fullHeight && {paddingHorizontal:0}]}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:fullHeight?s.pad:0,height:headerHeight}}>
          <Wordmark small={!s.wide}/>{action}
        </View>
        <View style={{flexGrow:1,justifyContent:s.wide?'center':'flex-start',paddingBottom:s.wide && !fullHeight?36:0}}>
          <View testID={fullHeight?undefined:"sign-layout"} style={[fullHeight?{flexGrow:1}:s.card,{borderRadius:fullHeight?0:s.wide?34:26,overflow:'hidden',
            flexDirection:s.wide?'row':'column',minHeight:fullHeight?0:s.wide?Math.max(520,Math.min(680,s.height-180)):0}]}>
            {s.wide || !step ? <View testID="sign-illustration" style={{overflow:'hidden',
              ...(s.wide?{flex:1.13,minHeight:520}:{height:artHeight})}}>
              <LinearGradient colors={[tint,s.wide ? s.tile : s.panel]} style={{position:'absolute',top:0,bottom:0,left:0,right:0}}/>
              {s.wide && (
                <View style={{paddingHorizontal:inset,paddingTop:inset,gap:12}}>
                  <View style={{flexDirection:'row',alignItems:'center',gap:9}}>
                    <View style={{width:24,height:17,borderRadius:3,backgroundColor:'#db3348',direction:'ltr',overflow:'hidden'}}>
                      <View style={{position:'absolute',top:7,left:0,right:0,height:3,backgroundColor:'white'}}/>
                      <View style={{position:'absolute',top:0,bottom:0,left:7,width:3,backgroundColor:'white'}}/>
                    </View>
                    <T raw style={{fontFamily:medium,color:s.ink,fontSize:15}}>{copy('Danish driving theory','آیین‌نامهٔ رانندگی دانمارک','Dansk køreteori')}</T>
                  </View>
                  <T raw style={{color:s.ink,fontFamily:bold,fontSize:s.width>1060?44:36,lineHeight:52,letterSpacing:RTL?0:-1.6}}>
                    {copy('From your first lesson\nto your theory test.','از اولین درس\nتا آزمون تئوری','Fra første lektion\ntil teoriprøven.')}
                  </T>
                </View>
              )}
              <View pointerEvents="none" aria-hidden style={{flex:1,paddingHorizontal:s.wide?inset:20,
                paddingTop:s.wide?20:14,paddingBottom:s.wide?inset:6}}>
                <Image source={require('../../assets/images/sign-in-licence.webp')} contentFit="contain"
                  style={{flex:1,width:'100%',maxWidth:s.wide?400:308,alignSelf:'center'}}/>
              </View>
            </View> : null}
            <View testID="sign-form" style={{justifyContent:fullHeight && !s.wide?'flex-start':'center',paddingHorizontal:s.wide?(s.width>1080?56:33):s.width<360?15:22,
              paddingVertical:formPadding,gap:s.wide?18:12,...(s.wide?{flex:1}:fullHeight?{flexGrow:1}:null)}}>
              {children}
            </View>
          </View>
        </View>
      </View>
      </View>
    </PageScroll>
  </KeyboardAvoidingView>;
}
