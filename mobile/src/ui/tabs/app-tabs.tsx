import { router, usePathname } from 'expo-router';
import { TabList, TabSlot, Tabs, TabTrigger } from 'expo-router/ui';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tr } from '@/lib/i18n';
import { T, tap } from '../kit';
import { copy, direction, NordicIcon, useNordic } from '../nordic';
import { TAB_BAR_H } from './tab-look';
import { TABS } from './tabs';

export { TAB_BAR_H };

function Bar() {
  const path = usePathname(), ins = useSafeAreaInsets(), c = useNordic();
  const labels = {
    index: copy('Home','خانه','Hjem'), exam: copy('Tests','آزمون','Prøver'),
    learn: copy('Lessons','آموزش','Lektioner'), settings: copy('Profile','حساب','Profil'),
  };
  return <View pointerEvents="box-none" style={{position:'absolute',bottom:0,left:0,right:0,alignItems:'center'}}>
    <View accessibilityRole="tablist" accessibilityLabel={tr('ناوبری')} style={{
      width:'100%',maxWidth:600,flexDirection:'row',direction,backgroundColor:c.panel,
      borderTopLeftRadius:32,borderTopRightRadius:32,borderWidth:1,borderBottomWidth:0,
      borderColor:c.line,paddingBottom:ins.bottom,height:TAB_BAR_H+ins.bottom,
    }}>
      {TABS.map(t=>{
        const active = path===t.href || (t.href!=='/' && path.startsWith(t.href+'/'));
        const color = active ? c.blue : c.ink;
        return <Pressable key={t.name} accessibilityRole="tab" accessibilityState={{selected:active}}
          accessibilityLabel={labels[t.name]} testID={'nav-'+t.name}
          onPress={()=>{tap(); if(!active) router.navigate(t.href);}}
          style={({pressed})=>({flex:1,alignItems:'center',justifyContent:'center',gap:3,opacity:pressed?0.65:1})}>
          <NordicIcon name={t.name} active={active} color={color} />
          <T raw numberOfLines={1} adjustsFontSizeToFit style={{fontWeight:active?'800':'600',fontSize:14,lineHeight:21,color}}>{labels[t.name]}</T>
        </Pressable>;
      })}
    </View>
  </View>;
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
