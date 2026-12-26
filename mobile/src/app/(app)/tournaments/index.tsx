import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Empty, Failed, Loading, Screen, Tag } from '@/components/bits';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useTournaments } from '@/lib/queries';
import { space } from '@/lib/theme';
import { TOURNAMENT_STATUS, when } from '@/lib/types';

export default function Tournaments() {
  const { data, error, refetch } = useTournaments(), router = useRouter();
  return <Screen back title="Giải đấu" text="Đấu loại trực tiếp 1v1. Thua một trận là dừng, vô địch nhận 500 XP." refresh={refetch}>{error ? <Failed error={error} retry={refetch} /> : !data ? <Loading /> : !data.length ? <Empty title="Chưa có giải đấu nào" text="Quản trị viên sẽ mở giải tại đây." /> : <View style={{ gap: space.md }}>{data.map(t => { const s = TOURNAMENT_STATUS[t.status]; return <Pressable key={t.id} accessibilityRole="link" onPress={() => router.push(`/tournaments/${t.id}`)}><Card tone={s.tone}><Text variant="title">{t.name}</Text><View style={{ flexDirection: 'row', gap: space.sm }}><Tag tone={s.tone}>{s.label}</Tag>{t.joined && <Tag tone="violet">Bạn có tham gia</Tag>}</View><Text tone="muted">{t.players}/{t.size} người, bắt đầu {when(t.startsAt)}</Text>{t.winner && <Text tone="gold">Vô địch: {t.winner}</Text>}</Card></Pressable>; })}</View>}</Screen>;
}
