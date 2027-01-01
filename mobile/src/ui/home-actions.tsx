import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { tr } from '@/lib/i18n';
import { Avatar } from './avatar';
import { BellButton } from './bell-button';
import { useStudio } from './studio';

export function HomeActions() {
  const c = useStudio();
  return (
    <View testID="home-header-actions" style={[c.headerActions,{backgroundColor:'transparent',gap:8}]}>
      <View style={{backgroundColor:c.panel,borderRadius:22}}><BellButton ink={c.ink} dot="#E44A2F"/></View>
      <Pressable onPress={() => router.navigate('/settings')} accessibilityRole="button"
        accessibilityLabel={tr('حساب کاربری و تنظیمات')}
        style={({pressed}) => ({width:44,height:44,borderRadius:22,backgroundColor:c.panel,alignItems:'center',justifyContent:'center',opacity:pressed?0.6:1})}>
        <Avatar size={38} bare/>
      </Pressable>
    </View>
  );
}
