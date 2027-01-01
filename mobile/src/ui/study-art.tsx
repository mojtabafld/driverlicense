import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

// The home and test shortcuts share the course book's colours and proportions.
export function StudyArt({name,size,upright=false}:{name:'learn'|'warning'|'clock';size:number;upright?:boolean}) {
  return <Svg width={size} height={size} viewBox="0 0 96 96">
    <Ellipse cx={48} cy={84} rx={32} ry={5} fill="#213355" opacity={0.13}/>
    {name==='learn'?<G transform={upright ? undefined : 'rotate(-12 48 48)'}>
      <Rect x={17} y={17} width={62} height={62} rx={9} fill="#214aa9"/>
      <Rect x={21} y={21} width={56} height={54} rx={6} fill="#fffdf7"/>
      <Path d="M22 69H74M23 72H71" stroke="#b6c8de" strokeWidth={1.6}/>
      <Path d="M17 66V18Q17 9 27 9H73Q79 9 79 15V60Q79 65 74 65H26Q20 65 17 70Z" fill="#4879f2"/>
      <Path d="M17 66V18Q17 9 27 9H29V65H25Q20 65 17 70Z" fill="#2c5bd2"/>
      <Path d="M57 64V84L64 78L71 84V64Z" fill="#f69747"/>
      <Path d="M38 40L42 31Q43 28 46 28H60Q63 28 64 31L68 40V50H63V47H43V50H38ZM43 37H63L60 31H46Z" fillRule="evenodd" fill="#fff"/>
      <Circle cx={44} cy={42} r={2} fill="#4879f2"/><Circle cx={62} cy={42} r={2} fill="#4879f2"/>
    </G>:name==='warning'?<G>
      <Rect x={13} y={16} width={62} height={66} rx={9} fill="#c65334"/>
      <Rect x={13} y={12} width={62} height={66} rx={9} fill="#f69747"/>
      <Rect x={20} y={19} width={48} height={53} rx={4} fill="#fffdf7"/>
      <Rect x={29} y={13} width={30} height={11} rx={4} fill="#214aa9"/>
      <Path d="M29 17Q29 12 35 12H38A6 6 0 0 1 50 12H53Q59 12 59 17V21H29Z" fill="#4879f2"/>
      <Circle cx={44} cy={12} r={2.6} fill="#fffdf7"/>
      <G fill="none" strokeLinecap="round" strokeLinejoin="round">
        <Path d="M27 34L30 37L36 30" stroke="#2c5bd2" strokeWidth={4}/>
        <Path d="M27 45L34 52M34 45L27 52" stroke="#e94e3d" strokeWidth={4}/>
        <Path d="M44 34H60M44 48H54M27 62H42" stroke="#b6c8de" strokeWidth={4}/>
      </G>
      <Path d="M61 45Q65 38 69 45L89 78Q92 84 85 84H45Q38 84 41 78Z" fill="#b64534"/>
      <Path d="M61 42Q65 35 69 42L89 75Q92 81 85 81H45Q38 81 41 75Z" fill="#fa6049"/>
      <Path d="M65 49L81 75H49Z" fill="#fffdf7" stroke="#fffdf7" strokeWidth={2} strokeLinejoin="round"/>
      <Path d="M65 58V65" stroke="#25314d" strokeWidth={4.5} strokeLinecap="round"/>
      <Circle cx={65} cy={71} r={2.4} fill="#25314d"/>
    </G>:<G>
      <Circle cx={50} cy={49} r={37} fill="#214aa9"/>
      <Circle cx={50} cy={45} r={37} fill="#4879f2"/>
      <Circle cx={50} cy={45} r={29} fill="#fffdf7"/>
      <G fill="none" strokeLinecap="round">
        <Path d="M50 22V25M73 45H70M50 68V65M27 45H30" stroke="#b6c8de" strokeWidth={4}/>
        <Path d="M50 32V45L64 53" stroke="#25314d" strokeWidth={5} strokeLinejoin="round"/>
        <Path d="M54 12.25A33 33 0 0 0 17.5 39" stroke="#f69747" strokeWidth={9}/>
      </G>
      <Circle cx={50} cy={45} r={5} fill="#f69747"/>
      <Path d="M7 38H27L17 50Z" fill="#c65334" stroke="#c65334" strokeWidth={3} strokeLinejoin="round"/>
      <Path d="M7 35H27L17 47Z" fill="#f69747" stroke="#f69747" strokeWidth={3} strokeLinejoin="round"/>
    </G>}
  </Svg>;
}
