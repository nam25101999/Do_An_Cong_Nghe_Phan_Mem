import { StyleSheet, View, type ViewProps } from 'react-native';
import { color, fade, radius, space, type Tone } from '@/lib/theme';

// Có tone: khối nhấn với viền màu (plate bên web). Không có: khối trầm cho danh sách (panel bên web).
export function Card({ tone, style, ...props }: ViewProps & { tone?: Tone }) {
  return <View {...props} style={[styles.card, tone && { borderColor: fade(color[tone], 0.65), borderTopWidth: 3 }, style]} />;
}
const styles = StyleSheet.create({ card: { backgroundColor: color.card, borderWidth: 1, borderColor: color.border, borderRadius: radius.lg, padding: space.lg, gap: space.md } });
