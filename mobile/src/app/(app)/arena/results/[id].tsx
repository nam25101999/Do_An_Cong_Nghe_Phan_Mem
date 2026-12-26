import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { RotateCcw } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Failed, Loading, Screen, UnlockedList } from '@/components/bits';
import { FramedAvatar } from '@/components/framed-avatar';
import { ReviewList } from '@/components/review-list';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { XpProgress } from '@/components/xp-progress';
import { api } from '@/lib/api';
import { lastLevel, useArena } from '@/lib/arena';
import { space } from '@/lib/theme';
import { MODE, num, type MatchResult, type Side } from '@/lib/types';
import { useMe } from '@/lib/use-me';

const TITLE = { WIN: ['Chiến thắng!', 'good'], LOSE: ['Thua trận', 'bad'], DRAW: ['Hòa', 'gold'] } as const;
const Column = ({ s, total }: { s: Side; total: number }) => <View style={styles.side}><FramedAvatar player={s.player} size={84} /><Text variant="name" center numberOfLines={1}>{s.player.displayName}</Text><Text variant="hero">{num(s.score)}</Text><Text variant="small" tone="muted" center>{s.forfeited ? 'Đã bỏ cuộc' : `Đúng ${s.correctCount} trên ${total} câu`}</Text></View>;
// Phòng riêng thì mời đối thủ đấu lại; trận với máy thì vào ngay ván mới cùng trình độ.
function Rematch({ id, rival, bot }: { id: string; rival: string; bot: boolean }) {
  const { send, offer, online } = useArena(), [asked, setAsked] = useState(false), invited = offer === id;
  useEffect(() => { if (!asked) return; const t = setTimeout(() => setAsked(false), 30_000); return () => clearTimeout(t); }, [asked]);
  const go = async () => { setAsked(true); if (!await (bot ? send('practice:start', { level: lastLevel() }) : send('match:rematch', { matchId: id }))) setAsked(false); };
  return <Button icon={RotateCcw} disabled={!online || (asked && !invited)} onPress={() => void go()}>{asked && !invited ? (bot ? 'Đang vào trận' : `Đang chờ ${rival}`) : bot ? 'Đấu lại với máy' : invited ? 'Nhận lời đấu lại' : 'Đấu lại'}</Button>;
}
export default function MatchResultPage() {
  const { id } = useLocalSearchParams<{ id: string }>(), me = useMe().data, router = useRouter(), { send } = useArena(), { data: r, error, refetch } = useQuery({ queryKey: ['match', id], queryFn: () => api<MatchResult>(`/matches/${id}/result`) });
  const again = async () => { if (await send('queue:join')) router.dismissTo('/arena'); };
  if (error || !r || !me) return <Screen back>{error ? <Failed error={error} retry={refetch} /> : <Loading />}</Screen>;
  const [title, tone] = TITLE[r.me.result], bot = r.type === 'PRACTICE', change = r.me.ratingAfter - r.me.ratingBefore;
  return <Screen back><Card tone={tone} style={styles.card}><Text tone="muted" center>{MODE[r.type]}</Text><Text variant="hero" tone={tone} center>{title}</Text>
      {(r.rival.forfeited || r.me.forfeited) && <Text center>{r.rival.forfeited ? `${r.rival.player.displayName} đã rời trận.` : 'Bạn đã rời trận nên bị xử thua.'}</Text>}
      <View style={styles.row}><Column s={r.me} total={r.total} /><Text variant="title" tone="muted">VS</Text><Column s={r.rival} total={r.total} /></View>
      {r.type === 'RANKED' && <Text variant="name" center>Điểm hạng {num(r.me.ratingAfter)} <Text variant="name" tone={change < 0 ? 'bad' : 'good'}>({change >= 0 ? '+' : '−'}{Math.abs(change)})</Text></Text>}
      <Text variant="title" tone="violet">+{num(r.me.xpEarned)} XP</Text><XpProgress me={me} />{bot && <Text variant="small" tone="muted">Trận với máy không đổi điểm hạng và không tính vào bảng xếp hạng.</Text>}</Card>
    <UnlockedList items={r.unlocked} />
    <View style={styles.actions}>{r.type === 'TOURNAMENT' ? <Button onPress={() => router.dismissTo('/tournaments')}>Về giải đấu</Button> : r.type === 'RANKED' ? <Button onPress={() => void again()}>Tìm trận mới</Button> : <Rematch id={id} rival={r.rival.player.displayName} bot={bot} />}<Button look="outline" onPress={() => router.dismissTo('/arena')}>Về đấu trường</Button></View>
    <ReviewList answers={r.answers} /></Screen>;
}
const styles = StyleSheet.create({ card: { paddingVertical: space.xl }, row: { flexDirection: 'row', alignItems: 'center', gap: space.sm }, side: { flex: 1, minWidth: 0, alignItems: 'center', gap: space.xs }, actions: { gap: space.md } });
