import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { RTL } from '@/lib/i18n';
import { Coast } from './coast';
import { T, useHeaderTop } from './kit';
import { copy, direction } from './nordic';
import { PageScroll } from './page-scroll';
import { rgba } from './palette';
import { Wordmark, bold, medium, useStudio } from './studio';

export function SignLayout({children, action, step, keyboard=0}:{
  children:ReactNode; action?:ReactNode; step?:boolean; keyboard?:number;
}) {
  const s = useStudio();
  useHeaderTop(s.canvas);
  const sky = s.dark ? '#101d46' : '#7dcafa';
  const fg = s.dark ? '#f5f8ff' : '#102f50';
  const small = s.height < 740;
  return <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined}
    style={{flex:1,backgroundColor:s.canvas,direction,paddingBottom:keyboard}}>
    <StatusBar style={s.dark?'light':'dark'}/>
    <PageScroll keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{flexGrow:1,paddingTop:s.ins.top,paddingBottom:s.ins.bottom+(s.wide?36:14)}}>
      <View style={[s.frame,{maxWidth:s.wide?1160:510,flexGrow:1}]}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',height:s.wide?92:small?60:74}}>
          <Wordmark small={!s.wide}/>{action}
        </View>
        <View style={{flexGrow:1,justifyContent:s.wide?'center':'flex-start',paddingBottom:s.wide?36:0}}>
          <View testID="sign-layout" style={[s.card,{borderRadius:s.wide?34:26,overflow:'hidden',
            flexDirection:s.wide?'row':'column',minHeight:s.wide?Math.max(520,Math.min(680,s.height-180)):0}]}>
            {s.wide || !step ? <View testID="sign-illustration" style={{overflow:'hidden',backgroundColor:sky,
              ...(s.wide?{flex:1.13,minHeight:520}:{height:Math.min(242,Math.max(121,(s.height-s.ins.top-s.ins.bottom)*.26))})}}>
              {s.wide ? <>
                <View style={{position:'absolute',bottom:0,left:0,right:0,height:'65%',maxHeight:Math.max(345,Math.min(s.width*.43,490))}}>
                  <Coast portrait/>
                  <LinearGradient colors={[sky,rgba(sky,0)]} style={{height:'24%'}}/>
                </View>
                <View style={{padding:s.width>1060?42:30,gap:12}}>
                  <View style={{flexDirection:'row',alignItems:'center',gap:9}}>
                    <View style={{width:24,height:17,borderRadius:3,backgroundColor:'#db3348',direction:'ltr',overflow:'hidden'}}>
                      <View style={{position:'absolute',top:7,left:0,right:0,height:3,backgroundColor:'white'}}/>
                      <View style={{position:'absolute',top:0,bottom:0,left:7,width:3,backgroundColor:'white'}}/>
                    </View>
                    <T raw style={{fontFamily:medium,color:fg,fontSize:15}}>{copy('Danish driving theory','آیین‌نامهٔ رانندگی دانمارک','Dansk køreteori')}</T>
                  </View>
                  <T raw style={{color:fg,fontFamily:bold,fontSize:s.width>1060?44:36,lineHeight:52,letterSpacing:RTL?0:-1.6}}>
                    {copy('From your first lesson\nto your theory test.','از اولین درس\nتا آزمون تئوری','Fra første lektion\ntil teoriprøven.')}
                  </T>
                </View>
              </> : <Coast portrait/>}
            </View> : null}
            <View testID="sign-form" style={{justifyContent:'center',paddingHorizontal:s.wide?(s.width>1080?56:33):s.width<360?15:22,
              paddingVertical:s.wide?40:small?18:26,gap:s.wide?18:12,...(s.wide?{flex:1}:null)}}>
              {children}
            </View>
          </View>
        </View>
      </View>
    </PageScroll>
  </KeyboardAvoidingView>;
}
