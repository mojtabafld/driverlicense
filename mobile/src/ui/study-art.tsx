import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

// Small illustrations share the same perspective and light source as the guide tiles.
export function StudyArt({name,size}:{name:'learn'|'warning'|'clock';size:number}) {
  return <Svg width={size} height={size} viewBox="0 0 96 96">
    <Ellipse cx={48} cy={84} rx={32} ry={5} fill="#213355" opacity={0.13}/>
    {name==='learn'?<G transform="rotate(-12 48 48)">
      <Rect x={17} y={17} width={62} height={62} rx={9} fill="#214aa9"/>
      <Rect x={21} y={21} width={56} height={54} rx={6} fill="#fffdf7"/>
      <Path d="M22 69H74M23 72H71" stroke="#b6c8de" strokeWidth={1.6}/>
      <Path d="M17 66V18Q17 9 27 9H73Q79 9 79 15V60Q79 65 74 65H26Q20 65 17 70Z" fill="#4879f2"/>
      <Path d="M17 66V18Q17 9 27 9H29V65H25Q20 65 17 70Z" fill="#2c5bd2"/>
      <Path d="M57 64V84L64 78L71 84V64Z" fill="#f69747"/>
      <Path d="M38 40L42 31Q43 28 46 28H60Q63 28 64 31L68 40V50H63V47H43V50H38ZM43 37H63L60 31H46Z" fillRule="evenodd" fill="#fff"/>
      <Circle cx={44} cy={42} r={2} fill="#4879f2"/><Circle cx={62} cy={42} r={2} fill="#4879f2"/>
    </G>:name==='warning'?<G transform="rotate(9 48 48)">
      <Path d="M42 20Q50 7 59 20L91 68Q97 80 82 80H20Q5 80 13 67Z" fill="#b64534"/>
      <Path d="M39 16Q47 3 55 16L87 64Q94 76 80 76H14Q0 76 7 64Z" fill="#fa6a51"/>
      <Path d="M47 22L76 65H18Z" stroke="#fff5df" strokeWidth={4} strokeLinejoin="round" fill="#fff5df"/>
      <Path d="M47 39V51" strokeWidth={6} stroke="#25314d" strokeLinecap="round"/>
      <Circle cx={47} cy={59} r={3.5} fill="#25314d"/>
    </G>:<G>
      <Circle cx={51} cy={49} r={37} fill="#2458ab"/><Circle cx={46} cy={45} r={37} fill="#5788f9"/>
      <Circle cx={46} cy={45} r={29} fill="#fffdf5"/>
      <Path d="M46 23V45L62 53" fill="none" stroke="#2d375d" strokeWidth={5} strokeLinecap="round"/>
      <Circle cx={46} cy={45} r={5} fill="#ff8658"/>
    </G>}
  </Svg>;
}
