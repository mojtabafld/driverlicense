import { memo, useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { mix } from './palette';
import { useIsDark } from './theme';

// A local, scalable waterfront scene. Each mounted tab owns its paint servers on web.
const houses = ['#d9684c','#e5b05a','#ebd6ae','#d07d59','#8fb6ae','#f5bd5a','#ce6153','#fff0c1','#94c4c0','#f19b57'];
export const Coast = memo(function Coast({portrait=false}:{portrait?:boolean}) {
  const night = useIsDark();
  const id = 'dk' + useId().replace(/[^a-z0-9]/gi, '');
  const paint = (key: string) => 'url(#' + id + key + ')';
  const color = (a: string, b: string) => night ? b : a;
  const green = color('#207674','#173853'), shade = color('#155160','#102742');
  const cream = color('#fff9dc','#ffc675'), sea = color('#52b8c2','#24537b');
  const grad = (name: string, a: string, b: string) => (
    <LinearGradient id={id+name} x1="0%" y1="0%" x2="0%" y2="100%">
      <Stop offset="0" stopColor={a}/><Stop offset="1" stopColor={b}/>
    </LinearGradient>
  );
  return <View style={{position:'absolute',top:0,bottom:0,left:0,right:0,direction:'ltr'}} pointerEvents="none" accessible={false} aria-hidden>
    <Svg width="100%" height="100%" viewBox={portrait?"92 0 708 440":"0 0 800 440"} preserveAspectRatio="xMidYMid slice">
      <Defs>
        {grad('sky',color('#7dcafa','#101d46'),color('#fff4cf','#8269a4'))}
        {grad('sea',color('#79d2d7','#3e5786'),color('#399cb9','#113958'))}
        {grad('road',color('#71839b','#404e71'),color('#354661','#192840'))}
        {grad('car',color('#fffef3','#cedcf3'),color('#b9ceda','#7793b7'))}
      </Defs>
      <Rect width={800} height={260} fill={paint('sky')}/>
      {night && Array.from({length:34},(_,i)=><Circle key={i} cx={(i*349)%796} cy={12+(i*i*13)%142} r={i%3===0?1.5:0.8} fill="#eaffff"/>)}
      <Circle cx={323} cy={145} r={91} fill={cream} opacity={0.12}/>
      <Circle cx={323} cy={145} r={68} fill={cream} opacity={0.25}/>
      <Circle cx={323} cy={145} r={49} fill={color('#fff9cc','#fff5da')}/>
      <G fill={color('#ffffff','#94a4d5')} opacity={night?0.12:0.65}>
        <Path d="M-20 102Q4 77 54 88C66 48 130 47 149 79Q188 68 204 95Q243 94 269 105H-20Z"/>
        <Path d="M444 97Q452 86 484 86Q503 58 533 73C556 20 637 42 649 76Q689 62 720 92L773 98Z"/>
        <Path d="M58 141L309 138L224 133H156ZM372 163H548L477 156H424Z"/>
      </G>
      <Path d="M204 118q9-4 16 4q2-9 13-9m-4-10q6-4 12 2q2-8 12-9m-53-6q5-2 10 2q2-6 10-6" fill="none" stroke={shade} strokeWidth={2.2} strokeLinecap="round"/>
      <Path d="M0 216Q60 193 102 204L154 211Q226 184 285 208L382 203L399 177L422 176L452 190L600 166L800 192V264H0Z" fill={color('#89b2ba','#354973')}/>
      {[67,154,234].map((x,i)=><G key={x} transform={`translate(${x} ${151+i*16}) scale(${1-i*.22})`} fill={color('#f6fcf9','#bac8de')}>
        <Path d="M-1 0H1L3 93H-3Z"/>
        {[10,130,250].map(a=><Path key={a} transform={`rotate(${a+i*19})`} d="M0 2Q-8-16 0-58L2-3Z"/>)}
        <Circle r={3}/>
      </G>)}
      <G fill={green}>
        <Path d="M503 201V133H509L514 104L519 133H525V201ZM489 201H541V159H489Z"/>
        <Path d="M496 151V142Q515 124 533 142V151ZM509 113L514 59L519 113Z"/>
        <Circle cx={514} cy={76} r={3} fill={cream}/>
        <Path d="M512 64V53H515V64Z"/>
      </G>
      <Rect y={230} width={800} height={210} fill={paint('sea')}/>
      {houses.map((house,i)=>{
        const x=346+i*42, h=45+(i*29)%34+Math.floor(i*3), y=236-h;
        const wall=night?mix(house,'#243154',.68):house;
        return <G key={x} transform={`translate(${x} ${y})`}>
          <Rect width={43} height={h} fill={wall}/>
          <Path d={`M0 0L42 0V${h}H35V0Z`} fill={shade} opacity={.17}/>
          <Path d="M-2 0L6-16H38L44 0Z" fill={color('#485574','#1b2b4d')}/>
          <Rect x={6} y={-21} width={5} height={11} fill={wall}/>
          <Path d="M10 0L21-15L32 0Z" fill={wall}/>
          <Rect x={18} y={-8} width={6} height={7} fill={shade}/>
          <Path d="M0 1H42" stroke={cream} strokeWidth={2} opacity={.8}/>
          {Array.from({length:Math.floor(h/16)},(_,r)=><Path key={r} d={`M6 ${7+r*16}h6v9H6Z m12 0h6v9h-6Z m12 0h6v9h-6Z`}
            fill={night && (r+i)%3!==0?cream:shade} stroke={night?shade:'#fff1d2'} strokeWidth={1.2}/>)}
          <Rect y={h+4} width={39} height={23+i%4*5} fill={house} opacity={night?.13:.24}/>
        </G>;
      })}
      <Path d="M320 233H800V241H320Z" fill={shade}/>
      <Path d="M30 259H190M74 268H133M7 285H188M124 301H253M196 265H297M281 249H330M63 327H150M304 257H372M386 251H442M453 261H482" stroke={cream} opacity={.54} strokeWidth={3} strokeLinecap="round"/>
      <Path d="M222 258l6-52v52Z M232 218v40h27Z" fill={cream}/>
      <Path d="M214 261H265L254 268H222Z" fill={shade}/>
      <Path d="M0 408Q164 305 421 277Q548 265 800 250V440H0Z" fill={green}/>
      <Path d="M0 440Q170 311 454 279Q532 271 511 258C554 272 664 298 841 319V440Z" fill={paint('road')}/>
      <Path d="M2 440Q170 311 454 279Q532 271 511 258Q518 270 453 276Q163 301 -22 440Z" fill={cream}/>
      <Path d="M800 313Q585 291 511 258Q590 296 800 323Z" fill={cream}/>
      <Path d="M234 443L267 414L293 414L259 443ZM303 389L337 371H354L324 389ZM370 353L395 342H410L385 353ZM427 329L449 318H460L439 329ZM472 306L488 298H496L481 306ZM505 290L513 284H518L511 290Z" fill="#fffae4"/>
      <Path d="M0 396Q185 301 429 275" stroke={shade} strokeWidth={7} fill="none"/>
      <Path d="M0 390Q185 297 429 273" stroke={color('#deebe5','#718cab')} strokeWidth={5} fill="none"/>
      <Path d="M65 362V393M161 329V353M235 310V328M296 296V308M351 285V294M391 278V286" stroke={shade} strokeWidth={6}/>
      {[[791,298,1.45],[722,293,1],[671,288,.7],[626,282,.45],[585,274,.34],[11,421,1.35],[70,372,.62]].map(([x,y,k])=>
        <G key={x} transform={`translate(${x} ${y}) scale(${k})`}>
          <Path d="M-4 0L-2-96H2L4 0Z" fill={shade}/>
          <Path d="M0-162L-33-97H-21L-44-57H-26L-53-24H50L24-58H40L17-97H30Z" fill={green}/>
          <Path d="M0-162L-33-97H-21L-44-57H-26L-53-24L-1-36L-14-55L0-56L-11-89L-1-92Z" fill={shade} opacity={.8}/>
        </G>)}
      <G transform="translate(672 204)">
        <Path d="M-3 15H3V100H-3Z" fill={shade}/>
        <Circle r={34} fill="#f95348" stroke="#fff9ee" strokeWidth={2}/>
        <Circle r={25} fill="#fffbf3"/>
        <Path d="M-3-11H-15L-16 0Q-1-5-2 6Q-3 15-16 10M9-12C0-12 0 12 9 12C19 12 19-12 9-12Z" stroke="#1b2944" fill="none" strokeWidth={4.5} strokeLinejoin="round"/>
      </G>
      {/* Compact hatchback with a glass roof, wheel arches and a light strip. */}
      <G transform="translate(400 254)">
        <Ellipse cx={99} cy={105} rx={110} ry={13} fill="#0d1934" opacity={.48}/>
        <Rect x={11} y={68} width={23} height={42} rx={8} fill="#111c34"/>
        <Rect x={123} y={68} width={23} height={42} rx={8} fill="#111c34"/>
        <Rect x={151} y={56} width={18} height={35} rx={7} fill="#111c34"/>
        <Path d="M10 50L26 16Q30 8 42 7Q85 0 124 8Q144 11 158 39L168 50L169 81L144 98Q87 108 12 97Q3 83 6 57Z" fill={paint('car')}/>
        <Path d="M15 44L30 16Q77 6 122 15L138 45Q84 50 15 44Z" fill="#172c48"/>
        <Path d="M22 40L33 19Q70 12 108 16L69 43Z" fill={color('#4b6986','#2a415e')}/>
        <Path d="M131 16L148 45L158 43Q145 21 131 16Z" fill="#1e334e"/>
        <Path d="M22 12Q70 1 124 9L120 15Q75 10 26 18Z" fill={shade}/>
        <Path d="M18 45Q-5 35 1 47L12 50M154 45Q176 31 173 45L159 49" fill="#152843"/>
        <Path d="M6 57Q76 63 146 55L140 69Q76 72 12 69Z" fill="#17263a"/>
        <Path d="M10 60L43 62L51 66M142 59L109 62L101 66" fill="none" stroke="#ff4546" strokeWidth={6}/>
        <Path d="M12 60Q78 65 140 59" stroke="#ff877a" strokeWidth={2} fill="none"/>
        <Path d="M7 85L27 90H120L144 85L140 99Q74 105 13 98Z" fill="#23374e"/>
        <Rect x={54} y={75} width={44} height={10} rx={2} fill="#fffdf3"/>
        <Rect x={54} y={75} width={5} height={10} fill="#3956cf"/>
        <Path d="M62 80H74M77 80H93" strokeWidth={2.5} stroke={shade}/>
        <Path d="M146 56L162 48L164 67L149 86Z" fill={sea} opacity={.2}/>
      </G>
    </Svg>
  </View>;
});
