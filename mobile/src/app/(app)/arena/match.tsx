import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { LogOut } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { Loading, Screen } from '@/components/bits';
import { Confirm } from '@/components/confirm';
import { FramedAvatar } from '@/components/framed-avatar';
import { ProgressDots, QuestionBoard, TimerRing } from '@/components/question-board';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useArena } from '@/lib/arena';
import { buzz } from '@/lib/feedback';
import { color, radius, space, type Tone } from '@/lib/theme';
import { toast } from '@/lib/toast';
import { num, type MatchPlayer, type MatchState } from '@/lib/types';
import { useCountdown } from '@/lib/use-countdown';

function Fighter({ p, tone, showLast }: { p: MatchPlayer; tone: Tone; showLast: boolean }) {
  const [note, noteTone]: [string, Tone] = !p.online ? ['Mất kết nối', 'gold'] : showLast && p.last ? (p.last.correct ? [`+${num(p.last.points)}`, 'good'] : [p.last.choice === null ? 'Hết giờ' : 'Sai', 'bad']) : p.answered ? ['Đã trả lời', 'good'] : p.combo > 1 ? [`${p.combo} câu liền`, 'gold'] : [' ', 'muted'];
  return <Card tone={tone} style={styles.fighter}><FramedAvatar player={p} size={46} dim={!p.online} /><Text variant="small" numberOfLines={1}>{p.displayName}</Text><Text variant="title">{num(p.score)}</Text><Text variant="small" tone={noteTone}>{note}</Text></Card>;
}
function Board({ match }: { match: MatchState }) {
  const { send, online } = useArena(), router = useRouter(), client = useQueryClient(), [picked, setPicked] = useState<{ index: number; choice: number } | null>(null), [leaving, setLeaving] = useState(false), { index, phase, rival } = match;
  const left = useCountdown(match.remainingMs, `${match.id}:${index}:${phase}`), mine = match.myChoice ?? (picked?.index === index ? picked.choice : null), last = match.me.last?.correct;
  const choose = useCallback(async (choice: number) => { buzz('tap'); setPicked({ index, choice }); if (!await send('match:answer', { index, choice })) setPicked(null); }, [index, send]);
  useEffect(() => { if (phase === 'ended') { for (const key of ['me', 'history', 'missions', 'notifications']) void client.invalidateQueries({ queryKey: [key] }); router.replace(`/arena/results/${match.id}`); } }, [phase, match.id, client, router]);
  useEffect(() => { if (phase === 'reveal') buzz(last ? 'right' : 'wrong'); }, [phase, index, last]);
  useEffect(() => { const s = BackHandler.addEventListener('hardwareBackPress', () => { setLeaving(true); return true; }); return () => s.remove(); }, []);
  if (!rival) return <Loading />;
  if (phase === 'countdown') return <Screen contentStyle={styles.versus}><Text variant="name" tone="muted">Trận đấu bắt đầu sau</Text><View style={styles.versusRow}>{[match.me, rival].map((p, i) => <View key={i} style={styles.side}><FramedAvatar player={p} size={104} /><Text variant="title" center numberOfLines={1}>{p.displayName}</Text><Text variant="small" tone="muted" center>{match.type === 'PRACTICE' && i ? 'Máy, không phải người thật' : `Hạng ${p.tier}, ${num(p.rating)}`}</Text></View>)}</View><Text variant="hero" tone="gold">VS</Text><Text accessibilityRole="timer" variant="score">{Math.max(1, Math.ceil(left / 1000))}</Text></Screen>;
  const total = match.me.score + rival.score, share = total ? Math.min(96, Math.max(4, (match.me.score / total) * 100)) : 50;
  return <Screen contentStyle={styles.page}>
    {!online && <Card tone="gold"><Text>Bạn đang mất kết nối, hệ thống đang nối lại.</Text></Card>}
    <View style={styles.row}><Fighter p={match.me} tone="electric" showLast={phase === 'reveal'} /><View style={styles.clock}><TimerRing left={left} limit={match.question?.limitMs ?? 1} paused={phase !== 'question'} /><Button small look="ghost" icon={LogOut} label="Bỏ cuộc" onPress={() => setLeaving(true)} /></View><Fighter p={rival} tone="bad" showLast={phase === 'reveal'} /></View>
    <View style={styles.bars}><View accessible={false} style={styles.share}><View style={{ width: `${share}%`, backgroundColor: color.electric }} /><View style={styles.theirs} /></View><ProgressDots index={index} total={match.total} last={phase === 'question' ? null : last ?? null} /></View>
    {!rival.online && <Card tone="gold"><Text>{rival.displayName} mất kết nối. Nếu không quay lại trong ít giây nữa, bạn sẽ thắng.</Text></Card>}
    {match.question && <QuestionBoard key={`${match.id}:${index}`} question={match.question} choice={mine} reveal={match.reveal} rivalChoice={rival.last?.choice} rivalName={rival.displayName} onChoose={choose} />}
    <View accessibilityLiveRegion="polite">{match.reveal ? <Card tone={last ? 'good' : 'bad'}><Text>{match.reveal.explanation}</Text></Card> : phase === 'saving' ? <Text center>Đang tính kết quả</Text> : phase === 'question' && mine !== null ? <Text tone="muted" center>Đã khóa đáp án. Đang chờ {rival.displayName}.</Text> : null}</View>
    <Confirm open={leaving} onClose={() => setLeaving(false)} title="Bỏ cuộc?" text="Bạn sẽ bị xử thua trận này và không nhận được XP." action="Bỏ cuộc" onConfirm={() => void send('room:leave')} /></Screen>;
}
export default function MatchPage() {
  const { state, clear } = useArena(), router = useRouter(), match = state?.match;
  useEffect(() => { if (!state) return; if (!match || match.phase === 'waiting') router.dismissTo('/arena'); else if (match.phase === 'cancelled') { toast(match.note ?? 'Trận đấu đã bị hủy'); clear(); } }, [state, match, router, clear]);
  return match ? <Board match={match} /> : <Screen><Loading /></Screen>;
}
const styles = StyleSheet.create({
  page: { gap: space.md, paddingTop: space.sm }, versus: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' }, row: { flexDirection: 'row', alignItems: 'center', gap: space.sm }, versusRow: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }, side: { flex: 1, minWidth: 0, alignItems: 'center', gap: space.sm }, clock: { alignItems: 'center' },
  fighter: { flex: 1, minWidth: 0, alignItems: 'center', padding: space.sm, gap: 2 }, bars: { gap: space.sm }, share: { flexDirection: 'row', height: 9, borderRadius: radius.full, overflow: 'hidden', gap: 3 }, theirs: { flex: 1, backgroundColor: color.bad },
});
