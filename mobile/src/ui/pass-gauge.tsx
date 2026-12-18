import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { chancePercent, displayedChance } from '@/lib/exam-stats';
import { UI_LANG } from '@/lib/i18n';
import { T } from './kit';
import { copy, useNordic } from './nordic';
import { bold, medium } from './studio';

const point = (fraction: number, radius: number) => [
  160 - radius * Math.cos(Math.PI*fraction), 156 - radius * Math.sin(Math.PI*fraction)
];

export function PassGauge({ value, width }: {value?: number; width:number}) {
  const c = useNordic();
  const fraction = displayedChance(value ?? 0);
  const title = copy('Chance of passing','شانس قبولی','Chance for at bestå');
  const label = value == null ? '–' : chancePercent(value, UI_LANG);
  const scale = width / 320;
  const [x,y] = point(fraction,141);
  return (
    <View testID="home-readiness" accessible accessibilityLabel={title+' '+label}
      style={{alignSelf:'center', width, height:210*scale, direction:'ltr'}}>
      <Svg width={width} height={174*scale} viewBox="0 0 320 174">
        <Defs>
          <LinearGradient id="nordicArc" x1="0%" y1="100%" x2="95%" y2="10%">
            <Stop offset="0" stopColor={c.accent}/><Stop offset="1" stopColor={c.edge}/>
          </LinearGradient>
        </Defs>
        <Path d="M19 156 A141 141 0 0 1 301 156" fill="none" stroke={c.track} strokeWidth={21} strokeLinecap="round"/>
        {Array.from({length:31},(_,i)=><Path key={i} d={`M${point(i/30,118).join(' ')}L${point(i/30,i%5===0?105:112).join(' ')}`}
          stroke={c.ink} opacity={i%5===0?.55:.25} strokeWidth={i%5===0?3:2} strokeLinecap="round"/>)}
        {fraction > 0 && <Path d={`M19 156 A141 141 0 0 1 ${x} ${y}`} fill="none" stroke="url(#nordicArc)" strokeWidth={21} strokeLinecap="round"/>}
        <Circle cx={x} cy={y} r={13} fill={c.link}/><Circle cx={x} cy={y} r={6} fill={c.panel}/>
      </Svg>
      <View testID="home-readiness-value" style={{position:'absolute',top:77*scale,width:'100%',alignItems:'center'}}>
        <T raw testID="pass-percent" numberOfLines={1} adjustsFontSizeToFit style={{color:c.ink,fontFamily:bold,
          fontSize:(label.length>4?52:69)*scale,letterSpacing:-1*scale,lineHeight:88*scale,writingDirection:'ltr'}}>{'\u2066'+label+'\u2069'}</T>
        <T raw numberOfLines={1} adjustsFontSizeToFit style={{color:c.ink,fontFamily:medium,fontSize:Math.max(12,18*scale),lineHeight:Math.max(20,30*scale)}}>{title}</T>
      </View>
    </View>
  );
}
