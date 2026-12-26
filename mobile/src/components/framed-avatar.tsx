import { CalendarCheck, CircuitBoard, Crown, Flame, Heart, type LucideIcon } from 'lucide-react-native';
import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { AvatarArt } from './avatar-art';
import { TIERS, tierIndex } from '@/lib/rank';
import { color } from '@/lib/theme';

const FRAME: Record<string, { from: string; to: string; icon: LucideIcon }> = {
  circuit: { from: '#5ff0ff', to: '#1f5fe0', icon: CircuitBoard }, flame: { from: '#ffd27a', to: '#f0441f', icon: Flame }, heart: { from: '#ff9db0', to: '#c42350', icon: Heart },
  calendar: { from: '#b9f7d8', to: '#0f9b78', icon: CalendarCheck }, crown: { from: '#fff0b8', to: '#d18a12', icon: Crown },
};
// Ảnh đại diện có khung kim loại, vát tám cạnh. Khung hạng lấy màu theo bậc; khung khác có biểu tượng ở đáy.
export function FramedAvatar({ player, size = 48, dim }: { player: { avatar: string; frame: string; tier: string }; size?: number; dim?: boolean }) {
  const id = useId().replace(/\W/g, ''), own = FRAME[player.frame], tier = TIERS[tierIndex(player.tier)]!, from = own?.from ?? tier.light, to = own?.to ?? tier.dark, I = own?.icon, badge = Math.round(size * 0.34);
  return <View accessible={false} importantForAccessibility="no-hide-descendants" style={[{ width: size, height: size }, dim && { opacity: 0.4 }]}>
    <View style={[styles.art, { margin: size * 0.07, borderRadius: size * 0.17 }]}><AvatarArt name={player.avatar} size={size * 0.86} /></View>
    <Svg viewBox="0 0 100 100" width={size} height={size} style={StyleSheet.absoluteFill}><Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#ffffff" /><Stop offset="0.18" stopColor={from} /><Stop offset="0.55" stopColor={to} /><Stop offset="1" stopColor={from} /></LinearGradient></Defs><Path d="M20 5h60l15 15v60L80 95H20L5 80V20z" fill="none" stroke={`url(#${id})`} strokeWidth={7} /></Svg>
    {I && size >= 40 && <View style={[styles.badge, { width: badge, height: badge, borderRadius: badge / 2, backgroundColor: from, left: (size - badge) / 2, bottom: -badge * 0.3 }]}><I size={badge * 0.62} color={color.background} strokeWidth={2.6} /></View>}</View>;
}
const styles = StyleSheet.create({ art: { overflow: 'hidden' }, badge: { position: 'absolute', alignItems: 'center', justifyContent: 'center' } });
