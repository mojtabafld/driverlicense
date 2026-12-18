import { SignLayout } from './sign-layout';
import { bold } from './studio';
import { Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { API_URL } from '@/lib/config';
import type { LastUser } from '@/lib/prefs';
import { useApp } from '@/lib/store';
import { Icon } from './icon';
import { L, T, tap } from './kit';

import { useN, LangButton } from './welcome';

function Face({ u, size }: { u: LastUser; size: number }) {
  const { avatarArt } = useApp(), N = useN();
  const uri = u.photo ?? (u.preset && avatarArt[u.preset] ? `${API_URL}/avatar-art/${u.preset}.png?v=${avatarArt[u.preset]}` : null);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: N.glass }}>
      {uri ? <Image source={{ uri }} style={{ width: size, height: size }} contentFit="cover" transition={150} /> : <Icon name="person" size={size * 0.48} color={N.ink} />}
    </View>
  );
}

export function WelcomeBack({ last, onPick, onNotYou }: { last: LastUser; onPick: () => void; onNotYou: () => void }) {
  const N = useN();
  return (
    <SignLayout action={<LangButton/>}>
          <T style={{fontFamily:bold,fontSize:28,lineHeight:40}}>خوش برگشتید</T>
          <Pressable onPress={() => { tap(); onPick(); }} accessibilityRole="button" accessibilityLabel={last.name}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 24,
              backgroundColor: N.glass, borderWidth: 1, borderColor: N.glassEdge, opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] })}>
            <Face u={last} size={52} />
            <View style={{ flex: 1, gap: 2 }}>
              <T raw keepDa numberOfLines={1} style={{ fontSize: 16, lineHeight: 23, fontWeight: '500', color: N.ink }}>{last.name}</T>
              <L numberOfLines={1} style={{ fontSize: 14, lineHeight: 20, color: N.muted, alignSelf: 'flex-start' }}>{last.id}</L>
            </View>
            <Icon name="chevronLeft" size={18} color={N.accent} weight="semibold" />
          </Pressable>
          <T style={{ fontSize: 15, lineHeight: 25, color: N.muted, textAlign: 'center' }}>به نظر می‌رسد قبلاً حساب Teoripro دارید. برای ورود دوباره روی نام‌تان بزنید.</T>
          <Pressable onPress={() => { tap(); onNotYou(); }} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'center', paddingVertical: 8, marginTop: 6 }}>
            {({ hovered }: { pressed: boolean; hovered?: boolean }) => <T style={{ fontSize: 16, fontWeight: '500', color: N.ink, textDecorationLine: hovered ? 'underline' : 'none' }}>شما نیستید؟</T>}
          </Pressable>
    </SignLayout>
  );
}
