import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { chancePercent, displayedChance } from '@/lib/exam-stats';
import { UI_LANG } from '@/lib/i18n';
import { T } from './kit';
import { copy, useNordic } from './nordic';

export function PassGauge({ value, width }: {value?: number; width:number}) {
  const c = useNordic();
  const fraction = displayedChance(value ?? 0);
  const title = copy('Chance of passing','شانس قبولی','Chance for at bestå');
  const label = value == null ? '–' : chancePercent(value, UI_LANG);
  const scale = width / 320;
  const angle = Math.PI * fraction;
  const end = [160 - 146 * Math.cos(angle), 162 - 146 * Math.sin(angle)];
  return (
    <View testID="home-readiness" style={{alignSelf:'center', width, height:185*scale, direction:'ltr'}}>
      <Svg width={width} height={185*scale} viewBox="0 0 320 185">
        <Defs>
          <LinearGradient id="nordicArc" x1="0%" y1="100%" x2="95%" y2="10%">
            <Stop offset="0" stopColor={c.accent}/><Stop offset="1" stopColor={c.edge}/>
          </LinearGradient>
        </Defs>
        <Path d="M14 162 A146 146 0 0 1 306 162" fill="none" stroke={c.track} strokeWidth={24} strokeLinecap="round"/>
        {fraction > 0 && <Path d={`M14 162 A146 146 0 0 1 ${end.join(' ')}`} fill="none" stroke="url(#nordicArc)" strokeWidth={24} strokeLinecap="round"/>}
      </Svg>
      <View testID="home-readiness-value" style={{position:'absolute',top:77*scale,width:'100%',alignItems:'center'}}>
        <T raw numberOfLines={1} adjustsFontSizeToFit style={{color:c.ink,fontWeight:'700',fontSize:Math.max(12,15*scale),lineHeight:28*scale}}>{title}</T>
        <T raw testID="pass-percent" numberOfLines={1} style={{color:c.ink,fontWeight:'800',fontSize:(label.length>4?52:74)*scale,lineHeight:82*scale,writingDirection:'ltr'}}>{'\u2066'+label+'\u2069'}</T>
      </View>
    </View>
  );
}
