import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Empty, Failed, Loading, PlayerRow, Screen, Section, Tag } from '@/components/bits';
import { FramedAvatar } from '@/components/framed-avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { api } from '@/lib/api';
import { useTournament } from '@/lib/queries';
import { color, space } from '@/lib/theme';
import { toast } from '@/lib/toast';
import { num, timeLeft, TOURNAMENT_STATUS, when, type Tournament } from '@/lib/types';
import { useMe } from '@/lib/use-me';

const roundName = (round: number, rounds: number) => (rounds - round === 1 ? 'Chung kết' : rounds - round === 2 ? 'Bán kết' : rounds - round === 3 ? 'Tứ kết' : `Vòng ${round + 1}`);
const PLACE: Record<number, string> = { 1: 'Vô địch', 2: 'Á quân', 3: 'Vào bán kết' };
export default function TournamentPage() {
  const { id } = useLocalSearchParams<{ id: string }>(), me = useMe().data, client = useQueryClient(), { data: t, error, refetch } = useTournament(id);
  const act = useMutation({ mutationFn: (what: 'join' | 'leave') => api<Tournament>(`/tournaments/${id}/${what}`, { method: 'POST' }), onSuccess: r => { client.setQueryData(['tournament', id], r); void client.invalidateQueries({ queryKey: ['tournaments'] }); toast.success(r.joined ? 'Bạn đã có tên trong giải' : 'Đã rút tên khỏi giải'); }, onError: e => toast.error(e.message) });
  if (error || !t) return <Screen back>{error ? <Failed error={error} retry={refetch} /> : <Loading />}</Screen>;
  const rounds = 1 + Math.max(-1, ...t.matches.map(m => m.round)), champion = t.players.find(p => p.place === 1), status = TOURNAMENT_STATUS[t.status], full = t.players.length >= t.size, name = (u: string | null) => t.players.find(p => p.username === u)?.displayName ?? 'Chưa có';
  return <Screen back title={t.name} text={`Bắt đầu ${when(t.startsAt)}${t.status === 'OPEN' ? ` (còn ${timeLeft(t.startsAt)})` : ''}`} refresh={refetch}><View style={styles.row}><Tag tone={status.tone}>{status.label}</Tag></View>
    {t.status === 'OPEN' && (t.joined ? <Card tone="neon"><Text>Hãy mở app trước giờ bắt đầu. Trận của bạn sẽ tự mở; vắng mặt quá một phút là bị xử thua.</Text><Button look="outline" busy={act.isPending} onPress={() => act.mutate('leave')}>Rút tên</Button></Card> : <Button disabled={full} busy={act.isPending} onPress={() => act.mutate('join')}>{full ? 'Đã đủ người' : 'Tham gia'}</Button>)}
    {champion && <Card tone="gold" style={styles.champion}><FramedAvatar player={champion} size={104} /><Text variant="hero" center>{champion.displayName}</Text><Text variant="title" tone="gold">Vô địch</Text></Card>}
    {Array.from({ length: rounds }, (_, r) => <Section key={r} title={roundName(r, rounds)}>{t.matches.filter(m => m.round === r).map(m => <Card key={m.slot} style={[styles.match, [m.a, m.b].includes(me?.username ?? '') && { borderColor: color.neon }, m.live && { borderColor: color.gold }]}>{r === 0 && !m.b ? <Text>{name(m.a)} <Text tone="muted">đi thẳng vào vòng sau</Text></Text> : [m.a, m.b].map((u, i) => <Text key={i} variant={m.winner && m.winner === u ? 'strong' : 'body'} tone={m.winner ? (m.winner === u ? 'good' : 'muted') : u ? 'text' : 'muted'}>{name(u)}{m.winner && m.winner === u ? ' (thắng)' : ''}</Text>)}{m.live && <Text variant="small" tone="gold">Đang đấu</Text>}</Card>)}</Section>)}
    <Section title={`Người tham gia (${t.players.length}/${t.size})`}>{t.players.length ? t.players.map(p => <PlayerRow key={p.username} player={p} mine={p.username === me?.username} note={(p.place && PLACE[p.place]) || `Hạng ${p.tier}`} right={<Text variant="strong" tone="muted">{num(p.rating)}</Text>} />) : <Empty title="Chưa có ai đăng ký" />}</Section>
    <Section title="Phần thưởng"><Card>{t.prizes.map(p => <View key={p.place} style={styles.between}><Text variant="strong">{PLACE[p.place]}</Text><Text variant="name" tone="gold">{p.xp} XP</Text></View>)}</Card></Section></Screen>;
}
const styles = StyleSheet.create({ row: { flexDirection: 'row' }, champion: { alignItems: 'center' }, match: { gap: space.xs, padding: space.md }, between: { flexDirection: 'row', justifyContent: 'space-between' } });
