import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { IconTile } from './bits';
import { Text } from './ui/text';
import { MODES } from '@/lib/modes';
import { color, fade, radius, space } from '@/lib/theme';

const SOLO = { href: '/play', title: 'Chơi đơn', text: '10 câu, tự chọn chủ đề và độ khó.', icon: 'puzzle', tone: 'good' } as const;
// solo: thêm thẻ Chơi đơn, dùng ở trang Tổng quan. Trang Chơi đã có sẵn phần đó.
export function ModeCards({ solo }: { solo?: boolean }) {
  const router = useRouter();
  return <View style={styles.list}>{[...(solo ? [SOLO] : []), ...MODES].map(m => <Pressable key={m.href} accessibilityRole="link" onPress={() => router.push(m.href)} style={({ pressed }) => [styles.card, { borderColor: fade(color[m.tone], 0.5) }, pressed && { backgroundColor: color.raised }]}><IconTile name={m.icon} tone={m.tone} /><View style={styles.flex}><Text variant="name">{m.title}</Text><Text variant="small" tone="muted">{m.text}</Text></View><ChevronRight size={20} color={color.muted} /></Pressable>)}</View>;
}
const styles = StyleSheet.create({ list: { gap: space.sm }, card: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderWidth: 1, borderRadius: radius.lg, backgroundColor: color.card }, flex: { flex: 1 } });
