import { StyleSheet, View } from 'react-native';
import { Bar, Failed, IconTile, Loading, Screen } from '@/components/bits';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useAchievements } from '@/lib/queries';
import { space } from '@/lib/theme';
import { num } from '@/lib/types';

export default function Achievements() {
  const { data, error, refetch } = useAchievements();
  if (error || !data) return <Screen back title="Thành tựu">{error ? <Failed error={error} retry={refetch} /> : <Loading />}</Screen>;
  const open = data.filter(a => a.unlockedAt).length, sorted = [...data].sort((a, b) => Number(!!b.unlockedAt) - Number(!!a.unlockedAt) || b.progress / b.threshold - a.progress / a.threshold);
  return <Screen back title="Thành tựu" text={`Bạn đã mở ${open} trên ${data.length} thành tựu. Mỗi thành tựu có thưởng XP.`} refresh={refetch}><Bar label="Thành tựu đã mở" value={open} max={data.length} tone="gold" />
    <View style={{ gap: space.sm }}>{sorted.map(a => <Card key={a.code} tone={a.unlockedAt ? 'gold' : undefined} style={styles.row}><IconTile name={a.icon} tone={a.unlockedAt ? 'gold' : 'muted'} /><View style={styles.flex}><Text variant="name">{a.name}</Text><Text variant="small" tone="muted">{a.description}</Text>{a.unlockedAt ? <Text variant="small" tone="gold">Mở ngày {new Date(a.unlockedAt).toLocaleDateString('vi-VN')}, +{a.xpReward} XP</Text> : <><Bar label={`Tiến độ ${a.name}`} value={a.progress} max={a.threshold} /><Text variant="small" tone="muted">{num(a.progress)}/{num(a.threshold)}, thưởng {a.xpReward} XP</Text></>}</View></Card>)}</View></Screen>;
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center' }, flex: { flex: 1, gap: 4 } });
