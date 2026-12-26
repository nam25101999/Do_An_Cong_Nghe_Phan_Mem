import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Failed, Loading, Screen, Stat, UnlockedList } from '@/components/bits';
import { ReviewList } from '@/components/review-list';
import { useStartGame } from '@/components/start-game';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { XpProgress } from '@/components/xp-progress';
import { api } from '@/lib/api';
import { space } from '@/lib/theme';
import { MODE, num, percent, type GameResult } from '@/lib/types';
import { useMe } from '@/lib/use-me';

const praise = (r: GameResult) => { const p = r.total ? r.correctCount / r.total : 0; return r.mode === 'ENDLESS' ? `Bạn trụ được ${r.total} câu` : p === 1 ? 'Hoàn hảo!' : p >= 0.7 ? 'Rất tốt!' : p >= 0.4 ? 'Khá ổn' : 'Thử lại nhé, bạn sẽ khá hơn'; };
export default function ResultPage() {
  const { id } = useLocalSearchParams<{ id: string }>(), me = useMe().data, router = useRouter(), start = useStartGame(), { data: r, error, refetch } = useQuery({ queryKey: ['result', id], queryFn: () => api<GameResult>(`/games/${id}/result`) });
  if (error || !r || !me) return <Screen back>{error ? <Failed error={error} retry={refetch} /> : <Loading />}</Screen>;
  const share = r.total ? r.correctCount / r.total : 0;
  return <Screen back><Card tone={share >= 0.7 ? 'good' : share >= 0.4 ? 'gold' : 'bad'} style={styles.card}><Text tone="muted" center>{MODE[r.mode]}</Text><Text variant="hero" center>{praise(r)}</Text><Text accessibilityLabel={`${num(r.score)} điểm`} variant="score" center>{num(r.score)}</Text><Text tone="muted" center>điểm</Text>
      <View style={styles.row}><Stat label="Đúng" value={`${r.correctCount}/${r.total}`} /><Stat label="Tỉ lệ" value={percent(r.correctCount, r.total)} /><Stat label="Chuỗi đúng" value={r.maxCombo} /></View><Text variant="title" tone="violet">+{num(r.xpEarned)} XP</Text><XpProgress me={me} /></Card>
    <UnlockedList items={r.unlocked} />
    <View style={styles.actions}>{r.mode === 'DAILY' ? <Button onPress={() => router.dismissTo('/daily')}>Xem bảng điểm hôm nay</Button> : <Button busy={start.isPending} onPress={() => start.mutate({ mode: r.mode })}>Chơi ván nữa</Button>}<Button look="outline" onPress={() => router.dismissTo('/play')}>Đổi cách chơi</Button></View>
    <ReviewList answers={r.answers} /></Screen>;
}
const styles = StyleSheet.create({ card: { paddingVertical: space.xl }, row: { flexDirection: 'row', gap: space.sm }, actions: { gap: space.md } });
