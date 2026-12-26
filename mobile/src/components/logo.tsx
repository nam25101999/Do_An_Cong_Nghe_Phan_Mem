import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { Text } from './ui/text';
import { color, space } from '@/lib/theme';

export function Emblem({ size = 40 }: { size?: number }) {
  const id = useId().replace(/\W/g, '');
  return <Svg viewBox="0 0 48 48" width={size} height={size}><Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={color.violet} /><Stop offset="0.5" stopColor={color.primary} /><Stop offset="1" stopColor={color.electric} /></LinearGradient></Defs>
    <Path d="M24 1 44 12.500v23L24 47 4 35.500v-23z" fill={`url(#${id})`} /><Path d="M24 5.500 40 14.700v18.600L24 42.500 8 33.300V14.700z" fill={color.deep} />
    <G fill="none" stroke={color.neon} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><Path d="M20 13c-4-1-7 2-6 5-4 1-4 6-1 8-1 4 2 7 6 7" /><Path d="M29 14h4v5h3M32 25h4M29 34h4v-5" /></G><Path d="M26.500 11 18 26h5l-2 11 9.500-15H25z" fill={color.white} /></Svg>;
}
export const Logo = () => <View accessible accessibilityLabel="Brain Arena" style={styles.row}><Emblem /><Text variant="title">Brain<Text variant="title" tone="neon"> Arena</Text></Text></View>;
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: space.sm } });
