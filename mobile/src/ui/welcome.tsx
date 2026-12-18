import { SignLayout } from './sign-layout';
import { bold, medium, useStudio } from './studio';
import { copy } from './nordic';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { API_URL } from '@/lib/config';
import { RTL, UI_LANG, setUiLang, tr } from '@/lib/i18n';
import { LANGS, LANG_FONT, LANG_NAMES } from './lang-wheel';
import { Sheet } from './sheet';

import { Icon, type IconName } from './icon';
import { T, physicalAlign, tap } from './kit';
import { useColors, useIsDark, useM3 } from './theme';
import Svg, { Path } from 'react-native-svg';

// «ادامه با اپل»: hidden until there is an Apple Developer account (Mojtaba 2026-10-21); what it still needs is in
// TODO.md («Sign in with Apple»).
const APPLE = false as boolean;
// Apple's apple, for «ادامه با اپل».
function AppleMark({ size = 20, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path fill={color} d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </Svg>
  );
}

// Google's «G», in its four colours, as its sign-in buttons show it.
function GoogleG({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  );
}

// Welcome, returning accounts and feature cards use the same Material color roles as the signed-in app.
export function useN() {
  const c = useColors(), dark = useIsDark(), m = useM3();
  return { dark, top: c.bg, bottom: c.bg, ink: c.text, muted: c.muted, faint: c.muted, soft: m.primary,
    accent: m.primary, onAccent: m.onPrimary, glass: c.surface, glassEdge: c.line };
}

// A wide button with its icon at the reading side's edge and its label in the middle.
// The app's language from the welcome screen (Mojtaba 2026-10-21), beside the theme button: a sheet of the three, each
// in its own language; another one loads the app again in it (lib/i18n.ts setUiLang).
export function LangButton() {
  const c = useColors();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable onPress={() => setOpen(true)} testID="sign-language" accessibilityRole="button" accessibilityLabel={tr('زبان برنامه')}
        style={({pressed})=>({flexDirection:'row',alignItems:'center',gap:7,paddingHorizontal:13,minHeight:42,
          borderRadius:22,borderWidth:1,borderColor:c.line,backgroundColor:pressed?c.surface2:c.surface})}>
        <Icon name="translate" size={18} color={c.link}/>
        <T raw style={{fontFamily:LANG_FONT(UI_LANG,500),fontSize:14}}>{LANG_NAMES[UI_LANG]}</T>
        <Icon name="chevronDown" size={16} color={c.muted}/>
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)}>
        <View style={{ gap: 10, paddingHorizontal: 4 }}>
          <T style={{ fontSize: 18, lineHeight: 26, fontWeight: '700' }}>زبان برنامه</T>
          {LANGS.map(l => {
            const on = l === UI_LANG;
            return (
              <Pressable key={l} onPress={() => { tap(); setOpen(false); if (!on) setUiLang(l); }} accessibilityRole="button" accessibilityState={{ selected: on }}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, height: 56, paddingHorizontal: 16, borderRadius: 16,
                  backgroundColor: on ? c.accentSoft : c.surface2, opacity: pressed ? 0.8 : 1 })}>
                <T raw style={{ flex: 1, fontSize: 17, fontFamily: LANG_FONT(l, on ? 700 : 500), fontWeight: 'normal', color: c.text, writingDirection: l === 'fa' ? 'rtl' : 'ltr', textAlign: physicalAlign(RTL ? 'right' : 'left') }}>{LANG_NAMES[l]}</T>
                {on ? <Icon name="checkCircle" size={20} color={c.link} /> : null}
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </>
  );
}

function Wide({label, icon, main, onPress, mark, off, id}:{
  label:string; icon?:IconName; main?:boolean; onPress?:()=>void;
  mark?:(fg:string)=>React.ReactNode; off?:boolean; id?:string;
}) {
  const s = useStudio();
  const fg = main?s.onAccent:s.ink;
  return <Pressable accessibilityRole="button" testID={id} disabled={off} accessibilityState={{disabled:!!off}}
    onPress={()=>{tap();onPress?.();}}
    style={({pressed,hovered}:{pressed:boolean;hovered?:boolean})=>({
      flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10,
      minHeight:s.height<740?46:54,borderWidth:1,borderRadius:16,paddingHorizontal:10,
      borderColor:main?s.button:s.line,backgroundColor:main?(hovered?s.edge:s.button):(hovered?s.tile:s.panel),
      opacity:off?.55:pressed?.82:1,transform:[{scale:pressed?.99:1}],
    })}>
    {icon?<Icon name={icon} color={fg} size={21}/>:mark?.(fg)}
    <T raw style={{fontFamily:medium,color:fg,fontSize:16,textAlign:'center',flexShrink:1}}>
      {off ? tr(label)+' · '+tr('به‌زودی') : tr(label)}
    </T>
  </Pressable>;
}

export function Welcome({ onEmail, onGuest, onGoogle, onPasskey, busy, err, mailFirst }: { onEmail: (mode: 'login' | 'register') => void; mailFirst?: boolean; onGuest: () => void; onGoogle?: () => void; onPasskey?: () => void; busy: boolean; err: string }) {
  const c = useColors(), s = useStudio();
  const [byMail, pick] = useState(!!mailFirst);
  const headline = byMail ? tr('ادامه با ایمیل') : copy('Learn to drive in Denmark','آموزش رانندگی در دانمارک','Lær at køre i Danmark');
  const subtitle = byMail ? tr('وارد شوید یا یک حساب تازه بسازید') : copy(
    'Practise with mock tests, review mistakes and track your progress.',
    'با آزمون‌های شبیه‌سازی‌شده تمرین کن، اشتباهاتت رو مرور کن و پیشرفتت رو ببین.',
    'Tag øveprøver, gennemgå dine fejl og følg dine fremskridt.');
  return (
    <SignLayout action={<LangButton/>}>
      <View style={{gap:6,marginBottom:6}}>
        <T raw accessibilityRole="header" style={{fontFamily:bold,fontSize:s.wide?31:s.width<360?21:24,
          lineHeight:s.wide?40:33,letterSpacing:RTL?0:-.7}}>{headline}</T>
        <T raw style={{color:c.muted,fontSize:s.wide?16:14,lineHeight:s.wide?24:21}}>{subtitle}</T>
      </View>
      <View style={{gap:s.height<740?9:12}}>
            {byMail ? <>
              <Wide main id="sign-login" label="ورود" icon="login" onPress={() => onEmail('login')} />
              <Wide id="sign-register" label="ساخت حساب" icon="personAdd" onPress={() => onEmail('register')} />
              <Pressable onPress={() => { tap(); pick(false); }} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'center', paddingVertical: 6, marginTop: 2 }}>
                {({ hovered }: { pressed: boolean; hovered?: boolean }) => (
                  <T style={{ color: s.ink, fontSize: 15.5, fontWeight: '500', textDecorationLine: hovered ? 'underline' : 'none' }}>گزینه‌های دیگر</T>
                )}
              </Pressable>
            </> : <>
              <Wide main id="sign-email" label="ادامه با ایمیل" icon="mail" onPress={() => pick(true)} />
              {APPLE ? <Wide label="ادامه با اپل" mark={fg => <AppleMark color={fg} />} /> : null}
              <Wide label="ادامه با گوگل" mark={() => <GoogleG />} onPress={onGoogle} off={!onGoogle} />
              {/* (the web version, a browser with passkeys: signing in with one, Mojtaba 2026-11-06) */}
              {onPasskey ? <Wide label="ورود با Passkey" icon="fingerprint" onPress={onPasskey} /> : null}
            </>}
            {err && !byMail ? <T style={{ color: c.bad, fontSize: 13.5, textAlign: 'center' }}>{err}</T> : null}
            {byMail ? null : <Pressable testID="sign-guest" disabled={busy} onPress={() => { if (!busy) { tap(); onGuest(); } }} accessibilityRole="link" hitSlop={8} style={{ alignSelf: 'center', paddingVertical: 4, marginTop: 2 }}>
              {({ hovered }: { pressed: boolean; hovered?: boolean }) => (
                <T style={{ color: s.link, fontSize: 15, fontWeight: '500', textDecorationLine: hovered ? 'underline' : 'none' }}>{busy ? '…' : 'ورود به عنوان کاربر مهمان'}</T>
              )}
            </Pressable>}
            <Pressable onPress={() => { tap(); Linking.openURL(`${API_URL}/privacy?lang=${UI_LANG}`).catch(() => {}); }} accessibilityRole="link" style={{alignSelf:'center',flexDirection:'row',justifyContent:'center',flexWrap:'wrap',columnGap:4,marginTop:4}}>
              <T style={{ color: s.muted, fontSize: 13, lineHeight: 20, textAlign: 'center' }}>با ادامه، این را می‌پذیرید:</T>
              <T style={{ color: s.ink, fontSize: 13.5, lineHeight: 20, fontWeight: '500', textAlign: 'center' }}>سیاست حفظ حریم خصوصی</T>
            </Pressable>
      </View>
    </SignLayout>
  );
}
