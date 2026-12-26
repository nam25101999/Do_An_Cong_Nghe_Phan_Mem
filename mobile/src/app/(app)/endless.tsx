import { useRouter } from 'expo-router';
import { Heart, Play, RotateCcw } from 'lucide-react-native';
import { View } from 'react-native';
import { Rules, Screen, Section } from '@/components/bits';
import { useStartGame } from '@/components/start-game';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { RULES } from '@/lib/modes';
import { useProfile, useUnfinished } from '@/lib/queries';
import { color, space } from '@/lib/theme';
import { num } from '@/lib/types';
import { useMe } from '@/lib/use-me';

export default function EndlessPage() {
  const me = useMe().data, router = useRouter(), best = useProfile(me?.username ?? '', true).data?.stats.bestEndless, run = useUnfinished().data?.game, start = useStartGame(), open = run?.mode === 'ENDLESS' ? run : null;
  return <Screen back title="Sinh tồn" text="Trụ được bao nhiêu câu với ba mạng?"><Card tone="bad"><View accessible accessibilityLabel={`Còn ${open?.lives ?? 3} mạng`} style={{ flexDirection: 'row', justifyContent: 'center', gap: space.md }}>{[0, 1, 2].map(i => <Heart key={i} size={38} color={color.bad} fill={!open || i < open.lives ? color.bad : 'none'} />)}</View>
      <Text center tone="muted">Kỷ lục của bạn</Text><Text variant="score" center>{best ?? '–'}</Text><Text center tone="muted">câu đúng trong một ván</Text>
      {open ? <><Text center>Đang ở câu {open.index + 1}, {num(open.score)} điểm.</Text><Button icon={RotateCcw} onPress={() => router.push(`/game/${open.id}`)}>Chơi tiếp</Button></> : <Button icon={Play} busy={start.isPending} onPress={() => start.mutate({ mode: 'ENDLESS' })}>Bắt đầu sinh tồn</Button>}
      {run?.mode === 'SOLO' && <Text variant="small" tone="muted">Bạn đang dở một ván chơi đơn. Bắt đầu sinh tồn thì ván đó không được tính điểm.</Text>}</Card>
    <Section title="Cách chơi"><Rules items={RULES.endless} /></Section></Screen>;
}
