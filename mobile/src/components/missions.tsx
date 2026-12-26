import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { Bar, Failed, Loading, Section } from './bits';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Text } from './ui/text';
import { api } from '@/lib/api';
import { buzz } from '@/lib/feedback';
import { space } from '@/lib/theme';
import { toast } from '@/lib/toast';
import { num, timeLeft, type Me, type MissionGroup } from '@/lib/types';

export function Missions() {
  const client = useQueryClient(), { data, error, refetch } = useQuery({ queryKey: ['missions'], queryFn: () => api<MissionGroup[]>('/missions'), staleTime: 0 });
  const claim = useMutation({ mutationFn: (code: string) => api<{ xp: number; user: Me }>('/missions/claim', { body: { code } }), onSuccess: r => { client.setQueryData(['me'], r.user); buzz('right'); toast.success(`Bạn nhận được ${r.xp} XP`); }, onError: e => toast.error(e.message), onSettled: () => { for (const key of ['missions', 'profile', 'notifications']) void client.invalidateQueries({ queryKey: [key] }); } });
  return <Section title="Nhiệm vụ">{error ? <Failed error={error} retry={refetch} /> : !data ? <Loading /> : data.map(g => { const daily = g.scope === 'DAILY'; return <Card key={g.scope} tone={daily ? 'cyan' : 'neon'}><View style={styles.row}><Text variant="name" style={styles.flex}>{daily ? 'Nhiệm vụ ngày' : 'Nhiệm vụ tuần'}</Text><Text variant="small" tone="muted">Còn {timeLeft(g.resetsAt)}</Text></View>
    {g.missions.map(q => { const done = q.progress >= q.target; return <View key={q.code} style={styles.row}><View style={styles.mission}><Text variant={q.claimed ? 'body' : 'strong'} tone={q.claimed ? 'muted' : 'text'}>{q.name}</Text>{!q.claimed && <View style={styles.row}><View style={styles.flex}><Bar label={q.name} value={q.progress} max={q.target} tone={done ? 'gold' : daily ? 'cyan' : 'neon'} /></View><Text variant="small" tone="muted">{num(q.progress)}/{num(q.target)}</Text></View>}</View>
      {q.claimed ? <Text variant="strong" tone="good">Đã nhận</Text> : done ? <Button small look="gold" busy={claim.isPending && claim.variables === q.code} disabled={claim.isPending} onPress={() => claim.mutate(q.code)}>{`Nhận ${q.xp} XP`}</Button> : <Text variant="name" tone="violet">+{q.xp} XP</Text>}</View>; })}</Card>; })}</Section>;
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: space.md }, flex: { flex: 1 }, mission: { flex: 1, gap: space.xs } });
