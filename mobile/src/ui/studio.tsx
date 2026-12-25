import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Platform, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { RTL } from '@/lib/i18n';
import { T, useTopOnFocus } from './kit';
import { direction, useNordic } from './nordic';
import { PageScroll } from './page-scroll';
import { mix, rgba } from './palette';
import { TAB_BAR_H } from './tabs/tab-look';
import { useColors } from './theme';

export const bold = RTL ? 'Vazirmatn-700' : 'GSans-700';
export const medium = RTL ? 'Vazirmatn-600' : 'GSans-600';
export const MAX_PAGE = 1120;
export const TOP_NAV = 80;
export function useStudio() {
  const {width, height} = useWindowDimensions();
  const ins = useSafeAreaInsets(), n = useNordic(), theme = useColors();
  const wide = width >= 900;
  const pad = wide ? 28 : width < 360 ? 12 : 16;
  const top = ins.top + (wide ? TOP_NAV : 0);
  // Float above the edge without stacking another gap on top of Android navigation.
  const dockInset = Platform.OS === 'android' ? Math.max(18, ins.bottom) : 18;
  const bottom = wide ? ins.bottom : TAB_BAR_H + dockInset;
  const room = height - top - bottom;
  const compact = room < 650;
  const maxWidth = wide ? MAX_PAGE : 640;
  const canvas = mix(n.dark ? '#0c111b' : '#f5f7fb', n.accent, n.dark ? 0.035 : 0.022);
  const hair = rgba(n.ink, n.dark ? 0.105 : 0.075);
  const card = {backgroundColor:n.panel, borderRadius:20, borderWidth:1, borderColor:hair,
    boxShadow: n.dark ? '0 6px 18px rgba(0,0,0,0.12)' : '0 4px 16px rgba(39,53,81,0.045)'};
  const frame = {width:'100%', maxWidth, alignSelf:'center', paddingHorizontal:pad} as const;
  const headerActions = {flexDirection:'row',alignItems:'center',backgroundColor:n.panel,borderWidth:1,borderColor:hair,borderRadius:24} as const;
  return {...n, headerActions, width, height, ins, wide, compact, pad, frame, room, top, bottom, dockInset, canvas, hair, card,
    inner:Math.min(width,maxWidth)-pad*2, muted:theme.muted, gap:wide ? 20 : compact ? 10 : 14};
}

export function Wordmark({small = false}:{small?:boolean}) {
  const c = useNordic(), size = small ? 32 : 39;
  return <View accessible accessibilityLabel="TeoriPro" style={{flexDirection:'row', direction:'ltr', alignItems:'center', gap:9}}>
    <LinearGradient colors={[c.button,c.edge]} start={{x:0,y:0}} end={{x:1,y:1}}
      style={{width:size,height:size,borderRadius:size*.33,alignItems:'center',justifyContent:'center'}}>
      <Svg width={size*.78} height={size*.78} viewBox="0 0 32 32" fill={c.onAccent}>
        <Path d="M1 25L12 6H15L9 25ZM17 6H20L31 25H23ZM15.5 10H16.5L17 14H15ZM15 17H17L18 24H14Z"/>
      </Svg>
    </LinearGradient>
    <T raw keepDa style={{fontFamily:'GSans-700',fontSize:small?23:27,lineHeight:34,letterSpacing:-1,writingDirection:'ltr',color:c.ink}}>Teori<T raw style={{fontFamily:'GSans-700',fontSize:small?23:27,lineHeight:34,color:c.link}}>Pro</T></T>
  </View>;
}

export function TabPage({title, actions, children, onScrollY, headerContent, fill, footer, id}:{
  title:string; actions:ReactNode; children:ReactNode; onScrollY?:(y:number)=>void; headerContent?:ReactNode; fill?:boolean; footer?:ReactNode; id:string;
}) {
  const s = useStudio(), ref = useTopOnFocus();
  return <View testID={id} style={{flex:1,paddingTop:s.top,backgroundColor:s.canvas,direction}}>
    <View testID="main-page-header" style={[s.frame,{minHeight:s.wide?88:68,flexDirection:'row',gap:10,alignItems:'center',justifyContent:'space-between'}]}>
      <View style={{flex:1,minWidth:0}}>
        {headerContent ?? <T accessibilityRole="header" raw style={{fontFamily:bold,fontSize:s.wide?32:26,lineHeight:42,letterSpacing:RTL?0:-.8}}>{title}</T>}
      </View>
      {actions && <View style={s.headerActions}>{actions}</View>}
    </View>
    <PageScroll ref={ref} testID="main-page-scroll" style={{flex:1}} contentInsetAdjustmentBehavior="never"
      onScroll={onScrollY ? e=>onScrollY(e.nativeEvent.contentOffset.y) : undefined} scrollEventThrottle={32}
      contentContainerStyle={{flexGrow:1,paddingBottom:footer?0:s.bottom+s.gap}}>
      <View style={[s.frame,{gap:s.gap,paddingTop:6,flexGrow:fill && !s.wide?1:0}]}>{children}</View>
    </PageScroll>
    {footer && <View style={[s.frame,{paddingTop:s.gap,paddingBottom:s.bottom+s.gap}]}>
      {footer}
    </View>}
  </View>;
}
