import { PageScroll } from '@/ui/page-scroll';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router, usePathname, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { useFonts } from 'expo-font';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { api } from '@/lib/api';
import { RTL, UI_LANG, syncNativeDir, tr } from '@/lib/i18n';
import { useOnline } from '@/lib/online';
import { initialOnboarded, loadOnboarded, loadPromoSeen, saveOnboarded, savePromoSeen } from '@/lib/prefs';
import { PROVE_PICS } from '@/lib/config';
import { ProPromo } from '@/ui/pro-promo';
import { setPromoGate } from '@/lib/promo-gate';
import { AppProvider, useApp } from '@/lib/store';
import { useUsage } from '@/lib/usage';
import { DA_FONTS, FA_FONTS } from '@/ui/fonts';
import { Backdrop, PageSkeleton, setWebTop } from '@/ui/kit';
import { LangPick } from '@/ui/lang-pick';
import { OFFLINE_TOP, Offline, OfflinePreload } from '@/ui/offline';
import { Onboarding, useIntroBg } from '@/ui/onboarding';
import { useTapTopToScroll } from '@/ui/tap-top';
import { UpdatePrompt } from '@/ui/update-prompt';
import { VerifiedPopup } from '@/ui/verified-popup';
import { VerifyEmail } from '@/ui/verify-email';
import { ARC, useColors, useIsDark } from '@/ui/theme';
import { ThemeModeProvider } from '@/ui/theme-mode';

SplashScreen.preventAutoHideAsync().catch(() => {});

// The web version is a right-to-left Persian page (left to right in English and Danish, lib/i18n.ts), with no visible scroll bars. Vazirmatn comes with the app (src/ui/fonts.ts); Inter for
// Danish text too; Poppins (numbers) is loaded from Google Fonts.
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.documentElement.dir = RTL ? 'rtl' : 'ltr'; document.documentElement.lang = UI_LANG;
  const l = document.createElement('link'); l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;700&display=swap'; document.head.appendChild(l);
  const s = document.createElement('style'); s.textContent = 'html,body{overflow:hidden;height:100%;overscroll-behavior:none}body,div,span,input,textarea{font-family:' + (RTL ? 'Vazirmatn-400' : 'GSans-400, Vazirmatn-400') + ',system-ui,sans-serif}*{scrollbar-width:none}*::-webkit-scrollbar{display:none;width:0;height:0}'; document.head.appendChild(s);
}

function Root() {
  useTapTopToScroll();
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const viewport = window.visualViewport;
    const root = document.getElementById('root');
    if (!root) return;
    root.style.setProperty('--app-status-height', 'env(safe-area-inset-top, 0px)');
    const resize = () => {
      // Pinch zoom should magnify the layout, not resize it.
      if (viewport && Math.abs(viewport.scale - 1) > 0.01) return;
      // Leave normal resizing to CSS so a previous pixel value cannot persist
      // between the layout change and the browser's next resize event.
      const visible = viewport?.height || window.innerHeight;
      let height = visible;
      // iOS standalone can include the status bar twice. Only cap full-width
      // portrait windows, since screen dimensions may not rotate with the page.
      const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone;
      const installed = iosStandalone ||
        window.matchMedia('(display-mode: standalone)').matches;
      if (installed && screen.width === window.innerWidth && screen.height > screen.width) {
        height = Math.min(height, screen.height);
        // A cover-mode iPhone can also subtract the status bar even though
        // the header already reserves it. Keep genuine keyboard resizes.
        if (iosStandalone && height > 0 && height < screen.height) {
          const top = parseFloat(getComputedStyle(root).getPropertyValue('--app-status-height'));
          if (top > 0 && Math.abs(screen.height - height - top) <= 1) height = screen.height;
        }
      }
      if (height > 0 && (installed || Math.abs(height - window.innerHeight) > 1)) {
        root.style.setProperty('--app-viewport', height + 'px');
      } else {
        root.style.removeProperty('--app-viewport');
      }
    };
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pageshow', resize);
    viewport?.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pageshow', resize);
      viewport?.removeEventListener('resize', resize);
      root.style.removeProperty('--app-status-height');
      root.style.removeProperty('--app-viewport');
    };
  }, []);
  // Android: the layout's direction follows the language (right to left for Persian only).
  useEffect(() => { syncNativeDir(); }, []);
  const { ready, user, bank, settings, refresh } = useApp();
  // No internet while the app has nothing loaded yet (at start, or before signing in): a page of its own; when the
  // connection is back the app loads again (the web page reloads, the phone app reads the account again). Losing the
  // connection later (e.g. in an exam) does not interrupt anything.
  const { online, check } = useOnline();
  const blocked = !online && !bank;
  const wasBlocked = useRef(false);
  useEffect(() => {
    if (blocked) { wasBlocked.current = true; return; }
    if (!online || !wasBlocked.current) return;
    wasBlocked.current = false;
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.reload();
    else refresh().catch(() => {});
  }, [blocked, online, refresh]);
  const dark = useIsDark(), c = useColors(), INTRO_BG = useIntroBg();
  const [fontsLoaded, fontError] = useFonts({ ...FA_FONTS, ...DA_FONTS });
  const fonts = fontsLoaded || !!fontError;
  // The intro, once per device (also on devices that ran a version without it): over everything until it is closed.
  const [onboarded, setOnboarded] = useState<boolean | null>(initialOnboarded);
  useEffect(() => { if (onboarded === null) loadOnboarded().then(setOnboarded); }, [onboarded]);
  // The questions' language and the look: asked once per account, on its first sign-in (Mojtaba, 2026-10-16); an
  // account that already has its settings, from any device, is not asked again.
  const askLang = !!user && !settings.langChosen;
  const { premium, pay, configReady } = useApp();
  const [promo, setPromo] = useState(false);
  // Right after an account is made (made in the last day; not a guest's), never again on this device (Mojtaba
  // 2026-10-29). It offers the free trial, so it needs only the server's premium on (pay), on every platform. Not while
  // the new account waits for its email link (the verify page is shown instead), and marked as seen only once it has
  // really been on screen a moment or is closed: a reload right after signing up (the account's theme) or the verify
  // page used to mark it seen unseen.
  // (keyed by the account and when it was made: an account deleted and made again with the same name is new again)
  const promoKey = user ? `${user.username}:${user.created || 0}` : '';
  const markPromo = () => { if (promoKey) loadPromoSeen().then(seen => { if (!seen.includes(promoKey)) savePromoSeen([...seen, promoKey].slice(-20)); }); };
  // (the warm-up waits for it: lib/promo-gate.ts; 'done' as soon as it is known not to show)
  useEffect(() => {
    const fresh = !!user && !user.guest && !user.verify && Date.now() - (user.created || 0) < 24 * 3600e3;
    if (!onboarded || askLang || (user && user.verify) || (user && !configReady)) return;
    if (!user || !fresh || premium || !pay || PROVE_PICS) { if (!promo) setPromoGate('done', promoKey); return; }
    let live = true;
    loadPromoSeen().then(seen => {
      if (!live) return;
      if (seen.includes(promoKey)) { if (!promo) setPromoGate('done', promoKey); return; }
      setPromoGate('open', promoKey); setPromo(true);
    });
    return () => { live = false; };
  }, [onboarded, promoKey, user?.verify, askLang, premium, !!pay, configReady]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!promo) return;
    const id = setTimeout(markPromo, 2500);
    return () => clearTimeout(id);
  }, [promo]); // eslint-disable-line react-hooks/exhaustive-deps
  // The pages opened, counted (without the account) for the daily AI report (lib/usage.ts).
  useUsage(!!user && !!onboarded);
  useEffect(() => { if (ready && fonts && onboarded !== null) SplashScreen.hideAsync().catch(() => {}); }, [ready, fonts, onboarded]);
  // On the web the page behind the app, and the browser's own bar (theme-color), take the top colour of the
  // background gradient, so the top of the screen runs into the page; over the intro and the language screen, their
  // navy (the intro's changes with its picture).
  const [introTop, setIntroTop] = useState<string | null>(null);
  const navigationBase = dark ? DarkTheme : DefaultTheme;
  const navigationTheme = { ...navigationBase, colors: { ...navigationBase.colors, background: c.bg, card: c.bg } };
  // Main site: the language screens are on the page's own colour (ui/lang-wheel.tsx, ui/lang-pick.tsx), so the top runs
  // into them in it too (Mojtaba 2026-10-20).
  const cover = blocked ? (ARC ? c.bg : OFFLINE_TOP) : ARC && (onboarded === false || askLang) ? c.bg : onboarded === false ? introTop ?? INTRO_BG[0] : askLang ? INTRO_BG[0] : null;
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.documentElement.style.colorScheme = (cover && cover !== c.bg) || dark ? 'dark' : 'light';
    setWebTop(c.bg, cover);
  }, [dark, c.bg, cover]);
  if (blocked) return <Offline onRetry={check} />;
  // A new account waiting for its email link: only that page (the app loads once the link is opened).
  if (ready && fonts && onboarded && user?.verify) return <ThemeProvider value={navigationTheme}><StatusBar style={dark ? 'light' : 'dark'} /><VerifyEmail /></ThemeProvider>;
  // arc: Arc's skeleton of a page while it loads; /app keeps the spinner.
  if (!ready || !fonts || onboarded === null || (user && !bank)) return ARC ? <PageSkeleton /> : <Backdrop><ActivityIndicator style={{ flex: 1 }} /></Backdrop>;
  return (
    <ThemeProvider value={navigationTheme}>
      {Platform.OS === 'web' && !ARC ? <OfflinePreload /> : null}
      {/* Phones: status bar text in the theme's contrast colour over the gradient (the app draws edge to edge). */}
      <StatusBar style={dark || (!ARC && (!onboarded || askLang)) ? 'light' : 'dark'} />
      {/* While the intro is open the screens (sign-in included) are not there at all: hidden password fields behind it
          made iOS / Android offer saved passwords during the intro. */}
      {!onboarded ? (
        <Onboarding onTop={setIntroTop} onDone={() => { saveOnboarded(); setOnboarded(true); }} />
      ) : (
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg },
        animation: 'fade', animationDuration: 180 /* inner pages: a short, light fade (minimal, as in Uber); the exam and the result keep theirs */ }}>
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="run" options={{ presentation: 'fullScreenModal', gestureEnabled: false, animation: 'slide_from_bottom' }} />
          <Stack.Screen name="warmup" options={{ presentation: 'fullScreenModal', gestureEnabled: false, animation: 'slide_from_bottom' }} />
          <Stack.Screen name="result" options={{ presentation: 'modal' }} />
          <Stack.Screen name="mistakes" />
          <Stack.Screen name="mistakes-view" />
          <Stack.Screen name="history" />
          <Stack.Screen name="account" />
          <Stack.Screen name="learn-lessons" />
          <Stack.Screen name="rules" />
          <Stack.Screen name="signs" />
          <Stack.Screen name="priority" />
          <Stack.Screen name="guide-view" />
          <Stack.Screen name="course" />
          <Stack.Screen name="course-lesson" />
          <Stack.Screen name="course-search" />
          <Stack.Screen name="sign-cards" />
          <Stack.Screen name="priority-cards" />
          <Stack.Screen name="glossary" />
          <Stack.Screen name="calendar" />
          <Stack.Screen name="coach" />
          <Stack.Screen name="ask" />
          <Stack.Screen name="devices" />
          <Stack.Screen name="language" />
          <Stack.Screen name="drill" />
          <Stack.Screen name="help" />
          <Stack.Screen name="report" />
          <Stack.Screen name="premium" />
          <Stack.Screen name="news" />
        </Stack.Protected>
        <Stack.Protected guard={!user}>
          <Stack.Screen name="login" />
        </Stack.Protected>
        {/* the links that open the app (Google sign-in's return, the email link) only go on to it, with no slide */}
        <Stack.Screen name="google" options={{ animation: 'none' }} />
        <Stack.Screen name="verified" options={{ animation: 'none' }} />
      </Stack>
      )}
      {onboarded && askLang ? (
        // After the intro and signing in: the questions' language (once per account, and once on each phone).
        <View style={StyleSheet.absoluteFill}><LangPick /></View>
      ) : null}
      {/* The first premium page: right after signing up, to a user without premium, after the intro and the language
          screen (Mojtaba 2026-10-29). */}
      {promo ? <View style={StyleSheet.absoluteFill}><ProPromo onClose={() => { markPromo(); setPromo(false); setPromoGate('done', promoKey); }} /></View> : null}
      {/* A newer Android app is out: asks once per start to install it (after the intro and the language screen). */}
      {onboarded && user && !askLang ? <UpdatePrompt /> : null}
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return <ThemeModeProvider><AppProvider><Root /><VerifiedPopup /></AppProvider></ThemeModeProvider>;
}

// A page that broke while drawing (Mojtaba 2026-10-21: the review opened as a blank white page): its error said on the
// screen instead of a blank one, with «دوباره امتحان کنید» and «بازگشت», and sent to the server (/api/clienterror,
// for the admin panel and the log). Plain parts only: the app's providers may be what broke.
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const c = useColors(), route = usePathname();
  const path = Platform.OS === 'web' && typeof location !== 'undefined' ? `${location.pathname}${location.search}` : route;
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return; sent.current = true;
    api('POST', 'clienterror', { message: error?.message, stack: error?.stack, path, version: Platform.OS }).catch(() => {});
  }, [error, path]);
  const btn = (label: string, onPress: () => void, main?: boolean) => (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ height: 50, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20,
      backgroundColor: 'transparent', borderWidth: 1, borderColor: main ? c.cta : c.line, opacity: pressed ? 0.8 : 1 })}>
      <Text style={{ color: main ? c.cta : c.text, fontSize: 16, fontWeight: '500' }}>{label}</Text>
    </Pressable>
  );
  return (
    <PageScroll style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
      <Text style={{ color: c.text, fontSize: 22, fontWeight: '700', textAlign: RTL ? 'right' : 'left' }}>{tr('این صفحه باز نشد')}</Text>
      <Text style={{ color: c.muted, fontSize: 15, lineHeight: 23, textAlign: RTL ? 'right' : 'left' }}>{tr('خطا برای ما فرستاده شد. دوباره امتحان کنید یا برگردید.')}</Text>
      <View style={{ padding: 12, borderRadius: 12, backgroundColor: c.surface2 }}>
        <Text selectable style={{ color: c.bad, fontSize: 13, lineHeight: 19, fontFamily: Platform.OS === 'web' ? 'monospace' : undefined, writingDirection: 'ltr', textAlign: 'left' }}>
          {`${path}\n${error?.message ?? ''}\n${(error?.stack ?? '').split('\n').slice(0, 6).join('\n')}`}
        </Text>
      </View>
      {btn(tr('دوباره امتحان کنید'), () => { retry(); }, true)}
      {btn(tr('بازگشت'), () => { if (router.canGoBack()) router.back(); else router.replace('/'); retry(); })}
    </PageScroll>
  );
}
