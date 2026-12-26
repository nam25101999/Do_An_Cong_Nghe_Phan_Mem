import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { Empty, Failed, Loading } from './bits';
import { Card } from './ui/card';
import { Text } from './ui/text';
import { useHistory } from '@/lib/queries';
import { color, space } from '@/lib/theme';
import { MODE, num, RESULT, when } from '@/lib/types';

export function HistoryList({ limit = 20 }: { limit?: number }) {
  const { data, error, refetch } = useHistory(), router = useRouter();
  if (error) return <Failed error={error} retry={refetch} />;
  if (!data) return <Loading />;
  if (!data.length) return <Empty title="Chưa có ván nào" text="Chơi xong một ván, kết quả sẽ hiện ở đây." />;
  return <Card style={styles.list}>{data.slice(0, limit).map((h, i) => <Pressable key={h.id} accessibilityRole="link" onPress={() => router.push(h.kind === 'match' ? `/arena/results/${h.id}` : `/results/${h.id}`)} style={({ pressed }) => [styles.item, i > 0 && styles.line, pressed && { backgroundColor: color.raised }]}>
    <View style={styles.flex}><Text variant="strong" numberOfLines={1}>{MODE[h.mode]}{h.rival ? ` với ${h.rival}` : ''}</Text><Text variant="small" tone="muted">{when(h.at)}, đúng {h.correctCount} câu</Text></View>
    <View style={styles.end}><Text variant="name">{num(h.score)}</Text>{h.result && <Text variant="small" tone={RESULT[h.result].tone}>{RESULT[h.result].label}</Text>}</View><ChevronRight size={18} color={color.muted} /></Pressable>)}</Card>;
}
const styles = StyleSheet.create({ list: { padding: 0, gap: 0, overflow: 'hidden' }, item: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, minHeight: 60 }, line: { borderTopWidth: 1, borderTopColor: color.border }, flex: { flex: 1 }, end: { alignItems: 'flex-end' } });
