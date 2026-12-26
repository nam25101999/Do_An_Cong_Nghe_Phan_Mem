import { useLocalSearchParams, useRouter } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { Bar, Empty, Failed, IconTile, Loading, Screen, Section, Stat } from '@/components/bits';
import { FramedAvatar } from '@/components/framed-avatar';
import { FriendButton } from '@/components/friends';
import { HistoryList } from '@/components/history-list';
import { RankBadge } from '@/components/rank-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useProfile } from '@/lib/queries';
import { space } from '@/lib/theme';
import { num, percent } from '@/lib/types';

export default function ProfilePage() {
  const { username } = useLocalSearchParams<{ username: string }>(), router = useRouter(), { data: p, error, refetch } = useProfile(username);
  if (error || !p) return <Screen back>{error ? <Failed error={error} retry={refetch} /> : <Loading />}</Screen>;
  const s = p.stats, next = p.tierInfo.next;
  return <Screen back refresh={refetch}><View style={styles.head}><FramedAvatar player={p} size={128} /><Text variant="hero" center>{p.displayName}</Text><Text tone="muted" center>@{p.username}, tham gia {new Date(p.joinedAt).toLocaleDateString('vi-VN')}</Text><Text variant="strong">Cấp {p.level}, {num(p.xp)} XP</Text>{p.isMe ? <Button look="outline" icon={Settings} onPress={() => router.push('/settings')}>Sửa hồ sơ</Button> : p.relation && <FriendButton username={p.username} relation={p.relation} />}</View>
    <Card style={styles.row}><RankBadge tier={p.tier} size={64} /><View style={styles.flex}><Text variant="title">Hạng {p.tier}</Text><Text tone="muted">{num(p.rating)} điểm hạng</Text>{next && <><Bar label="Tiến độ lên hạng" value={p.rating - p.tierInfo.min} max={next.at - p.tierInfo.min} tone="cyan" /><Text variant="small" tone="muted">Còn {num(next.at - p.rating)} điểm lên {next.name}</Text></>}</View></Card>
    <Section title="Chỉ số"><View style={styles.stats}><Stat label="Số ván" value={num(s.gamesPlayed)} /><Stat label="Tỉ lệ đúng" value={percent(s.correctAnswers, s.totalAnswers)} /><Stat label="Chuỗi ngày" value={s.streak} /><Stat label="Thắng / thua / hòa" value={`${s.wins}/${s.losses}/${s.draws}`} /><Stat label="Sinh tồn" value={num(s.bestEndless)} /><Stat label="Chuỗi đúng" value={num(s.bestCombo)} /></View></Section>
    {!!p.byCategory.length && <Section title="Tỉ lệ đúng theo chủ đề"><Card>{p.byCategory.map(c => <View key={c.name} style={styles.flex}><View style={styles.between}><Text>{c.name}</Text><Text variant="strong">{percent(c.correct, c.total)}</Text></View><Bar label={c.name} value={c.correct} max={c.total} tone="good" /></View>)}</Card></Section>}
    <Section title="Thành tựu">{p.achievements.length ? <Card style={styles.medals}>{p.achievements.map(a => <View key={a.code} style={styles.medal}><IconTile name={a.icon} tone="gold" size={52} /><Text variant="small" center>{a.name}</Text></View>)}</Card> : <Empty title="Chưa mở thành tựu nào" />}</Section>
    {p.isMe && <Section title="Lịch sử"><HistoryList /></Section>}</Screen>;
}
const styles = StyleSheet.create({ head: { alignItems: 'center', gap: space.sm }, row: { flexDirection: 'row', alignItems: 'center' }, flex: { flex: 1, gap: space.xs }, stats: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }, between: { flexDirection: 'row', justifyContent: 'space-between' }, medals: { flexDirection: 'row', flexWrap: 'wrap', gap: space.lg, justifyContent: 'center' }, medal: { width: 86, alignItems: 'center', gap: space.xs } });
