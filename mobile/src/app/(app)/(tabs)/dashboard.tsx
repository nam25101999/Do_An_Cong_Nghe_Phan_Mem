import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Award, Flame, Play, Settings } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { Screen, Section } from '@/components/bits';
import { FramedAvatar } from '@/components/framed-avatar';
import { HistoryList } from '@/components/history-list';
import { Missions } from '@/components/missions';
import { ModeCards } from '@/components/mode-cards';
import { RankBadge } from '@/components/rank-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { XpProgress } from '@/components/xp-progress';
import { useUnfinished } from '@/lib/queries';
import { color, space } from '@/lib/theme';
import { MODE, num } from '@/lib/types';
import { useMe } from '@/lib/use-me';

export default function Dashboard() {
  const me = useMe().data, router = useRouter(), client = useQueryClient(), game = useUnfinished().data?.game;
  if (!me) return null;
  return <Screen refresh={() => client.refetchQueries({ type: 'active' })}>
    <View style={styles.row}><Pressable accessibilityRole="link" accessibilityLabel="Mở hồ sơ của bạn" onPress={() => router.push(`/profile/${me.username}`)} style={[styles.row, styles.flex]}><FramedAvatar player={me} size={64} /><View style={styles.flex}><Text variant="title" numberOfLines={1}>{me.displayName}</Text><View style={styles.rank}><RankBadge tier={me.tier} size={20} /><Text variant="small" tone="muted">Hạng {me.tier}, {num(me.rating)} điểm</Text></View></View></Pressable>
      <Button small look="ghost" icon={Settings} label="Cài đặt" onPress={() => router.push('/settings')} /></View>
    <Card><View style={styles.row}><View style={styles.flex}><XpProgress me={me} /></View><View accessible accessibilityLabel={`${me.streak} ngày chơi liên tiếp`} style={styles.streak}><Flame size={24} color={me.streak ? color.gold : color.muted} /><Text variant="title">{me.streak}</Text></View></View></Card>
    {game && <Card tone="good"><Text variant="name">Bạn đang dở một ván {MODE[game.mode]!.toLowerCase()}</Text><Text tone="muted">Đang ở câu {game.index + 1}, {num(game.score)} điểm.</Text><Button icon={Play} onPress={() => router.push(`/game/${game.id}`)}>Chơi tiếp</Button></Card>}
    <Section title="Chọn cách chơi"><ModeCards solo /></Section>
    <Missions />
    <Section title="Ván gần đây"><HistoryList limit={5} /></Section>
    <Button look="outline" icon={Award} onPress={() => router.push('/achievements')}>Thành tựu của bạn</Button></Screen>;
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: space.md }, flex: { flex: 1, minWidth: 0 }, rank: { flexDirection: 'row', alignItems: 'center', gap: space.xs }, streak: { alignItems: 'center', paddingLeft: space.md } });
