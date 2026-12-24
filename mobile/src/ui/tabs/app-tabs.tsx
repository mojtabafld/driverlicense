import { router, usePathname } from 'expo-router';
import { TabList, TabSlot, Tabs, TabTrigger } from 'expo-router/ui';
import { Pressable, View } from 'react-native';
import { tr } from '@/lib/i18n';
import { T, tap, ThemeRound, useHeaderTop } from '../kit';
import { copy, direction, NordicIcon } from '../nordic';
import { TOP_NAV, Wordmark, medium, useStudio } from '../studio';
import { BellButton } from '../bell-button';
import { TAB_BAR_H } from './tab-look';
import { TABS } from './tabs';

export { TAB_BAR_H };

function Bar() {
  const path = usePathname(), c = useStudio();
  // The phone's top edge is the page itself. Wide screens have a navigation panel there.
  useHeaderTop(c.wide ? c.panel : c.canvas);
  const labels = {
    index: copy('Home','خانه','Hjem'), exam: copy('Tests','آزمون','Prøver'),
    learn: copy('Lessons','آموزش','Lektioner'), settings: copy('Profile','حساب','Profil'),
  };
  const nav = <View accessibilityRole="tablist" accessibilityLabel={tr('ناوبری')} style={{
    flexDirection:'row',direction,alignItems:'center',
    ...(c.wide ? {gap:5} : {width:'94%',maxWidth:550,paddingHorizontal:6})}}>
    {TABS.map(t=>{
      const active = path===t.href || (t.href!=='/' && path.startsWith(t.href+'/'));
      const color = active ? c.link : c.muted;
      return <Pressable key={t.name} accessibilityRole="tab" accessibilityState={{selected:active}}
        accessibilityLabel={labels[t.name]} testID={'nav-'+t.name}
        onPress={()=>{tap(); if(!active) router.navigate(t.href);}}
        style={({pressed,hovered}:{pressed:boolean;hovered?:boolean})=>({
          ...(c.wide?{paddingHorizontal:17,height:44}:{flex:1,height:54}),flexDirection:c.wide?'row':'column',
          alignItems:'center',justifyContent:'center',gap:c.wide?8:2,borderRadius:20,
          backgroundColor:active?c.tile:hovered?c.canvas:'transparent',opacity:pressed?0.65:1})}>
        <NordicIcon name={t.name} active={active} size={c.wide?20:22} color={color} />
        <T raw numberOfLines={1} adjustsFontSizeToFit style={{fontFamily:medium,fontSize:c.wide?15:12,lineHeight:18,color}}>{labels[t.name]}</T>
      </Pressable>;
    })}
  </View>;
  return c.wide ? (
    <View testID="desktop-nav" style={{position:'absolute',top:0,left:0,right:0,paddingTop:c.ins.top,
      backgroundColor:c.panel,borderBottomWidth:1,borderBottomColor:c.hair,direction}}>
      <View style={[c.frame,{height:TOP_NAV-1,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}]}>
        <Pressable accessibilityRole="button" accessibilityLabel={labels.index} onPress={()=>router.navigate('/')}><Wordmark/></Pressable>
        {nav}
        <View style={{flexDirection:'row',gap:6}}><ThemeRound/><BellButton ink={c.ink}/></View>
      </View>
    </View>
  ) : (
    // Paint the dock to the bottom edge. Only the controls stay above the gesture area.
    <View testID="mobile-nav" style={{position:'absolute',bottom:0,left:0,right:0,
      height:c.bottom,paddingBottom:c.ins.bottom,alignItems:'center',justifyContent:'center',
      backgroundColor:c.panel,borderTopWidth:1,borderTopColor:c.hair,borderTopLeftRadius:26,borderTopRightRadius:26,
      boxShadow:'0 -2px 20px rgba(15,27,51,0.10)'}}>
      {nav}
    </View>
  );
}

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />
      <TabList style={{ display: 'none' }}>
        {TABS.map(t => <TabTrigger key={t.name} name={t.name} href={t.href as any} />)}
      </TabList>
      <Bar />
    </Tabs>
  );
}
