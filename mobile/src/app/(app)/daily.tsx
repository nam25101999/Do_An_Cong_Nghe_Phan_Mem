import { useRouter } from 'expo-router';
import { Play } from 'lucide-react-native';
import { Empty, Failed, Loading, PlayerRow, Rules, Screen, Section } from '@/components/bits';
import { useStartGame } from '@/components/start-game';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { RULES } from '@/lib/modes';
import { useDaily } from '@/lib/queries';
import { num, timeLeft } from '@/lib/types';
import { useMe } from '@/lib/use-me';

export default function DailyPage() {
  const me = useMe().data, router = useRouter(), start = useStartGame(), { data, error, refetch } = useDaily();
  if (error || !data) return <Screen back title="Thử thách ngày">{error ? <Failed error={error} retry={refetch} /> : <Loading />}</Screen>;
  const { mine } = data, done = !!mine && mine.status !== 'ACTIVE';
  return <Screen back title="Thử thách ngày" text={`${data.total} câu từ dễ đến khó, giống nhau cho mọi người. Đề mới sau ${timeLeft(data.nextAt)}.`} refresh={refetch}>
    <Card tone="gold"><Text variant="name" tone="gold" center>Ngày {data.day.split('-').reverse().join('/')}</Text>{done ? <><Text variant="score" center>{num(mine.score)}</Text><Text center tone="muted">điểm, đúng {mine.correctCount} trên {data.total} câu</Text><Button look="outline" onPress={() => router.push(`/results/${mine.id}`)}>Xem đáp án</Button></>
      : <><Text center tone="muted">{data.players ? `${num(data.players)} người đã chơi hôm nay` : 'Chưa có ai chơi, bạn mở đầu nhé'}</Text><Button icon={Play} busy={start.isPending} onPress={() => (mine ? router.push(`/game/${mine.id}`) : start.mutate({ mode: 'DAILY' }))}>{mine ? 'Chơi tiếp' : 'Bắt đầu'}</Button></>}</Card>
    <Section title="Điểm cao hôm nay">{data.top.length ? data.top.map(t => <PlayerRow key={t.username} player={t} mine={t.username === me?.username} note={`Đúng ${t.correctCount} câu`} left={<Text variant="title" tone={t.rank === 1 ? 'gold' : 'muted'}>{t.rank}</Text>} right={<Text variant="name">{num(t.score)}</Text>} />) : <Empty title="Chưa có ai trên bảng" />}</Section>
    <Section title="Cách chơi"><Rules items={RULES.daily} /></Section></Screen>;
}
