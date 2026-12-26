import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Empty, Failed, Loading, PlayerRow, Screen, Tabs } from '@/components/bits';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useBoard } from '@/lib/queries';
import { space, type Tone } from '@/lib/theme';
import { num } from '@/lib/types';
import { useMe } from '@/lib/use-me';

const PERIODS = [['week', 'Tuần'], ['season', 'Mùa'], ['all', 'Toàn cầu'], ['rating', 'Hạng']] as const, WHO = [['all', 'Mọi người'], ['friends', 'Bạn bè']] as const;
const MEDAL: Record<number, Tone> = { 1: 'gold', 2: 'text', 3: 'violet' };
export default function Leaderboard() {
  const me = useMe().data, [period, setPeriod] = useState<(typeof PERIODS)[number][0]>('week'), [who, setWho] = useState<'all' | 'friends'>('all'), { data, error, refetch } = useBoard(period, who === 'friends');
  return <Screen title="Xếp hạng" refresh={refetch}><View style={styles.gap}><Tabs value={period} onChange={setPeriod} items={PERIODS} /><Tabs value={who} onChange={setWho} items={WHO} /></View>
    {error ? <Failed error={error} retry={refetch} /> : !data ? <Loading /> : <View style={styles.gap}>
      {data.me && <Card tone="neon" style={styles.mine}><Text variant="name">Bạn đứng thứ {num(data.me.rank)}</Text><Text variant="name" tone="violet">{num(data.me.score)} điểm</Text></Card>}
      {data.entries.length ? data.entries.map(p => <PlayerRow key={p.username} player={p} mine={p.username === me?.username} note={`Cấp ${p.level}, hạng ${p.tier}`} left={<Text variant="title" tone={MEDAL[p.rank] ?? 'muted'} center style={styles.rank} numberOfLines={1} adjustsFontSizeToFit>{p.rank}</Text>} right={<Text variant="name">{num(p.score)}</Text>} />) : <Empty title="Chưa có ai trên bảng này" text={period === 'rating' ? 'Đấu hạng một trận để có tên trên bảng.' : 'Chơi một ván để mở đầu bảng xếp hạng.'} />}</View>}</Screen>;
}
const styles = StyleSheet.create({ gap: { gap: space.sm }, mine: { flexDirection: 'row', justifyContent: 'space-between' }, rank: { width: 34 } });
