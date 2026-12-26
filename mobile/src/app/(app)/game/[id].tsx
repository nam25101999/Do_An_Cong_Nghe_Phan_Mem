import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, Heart, X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Failed, Loading, Screen } from '@/components/bits';
import { Confirm } from '@/components/confirm';
import { ProgressDots, QuestionBoard, TimerRing } from '@/components/question-board';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { api, ApiError } from '@/lib/api';
import { buzz } from '@/lib/feedback';
import { color, space } from '@/lib/theme';
import { toast } from '@/lib/toast';
import { MODE, num, type Game } from '@/lib/types';
import { useCountdown } from '@/lib/use-countdown';

export default function GamePage() {
  const { id } = useLocalSearchParams<{ id: string }>(), router = useRouter(), client = useQueryClient(), key = ['game', id];
  const { data: game, error, refetch } = useQuery({ queryKey: key, queryFn: () => api<Game>(`/games/${id}`), staleTime: Infinity, gcTime: 0, refetchOnWindowFocus: false });
  const [picked, setPicked] = useState<number | null>(null), [stopping, setStopping] = useState(false), [fetched, setFetched] = useState(0);
  const put = (g: Game) => { if (g.reveal) buzz(g.reveal.correct ? 'right' : 'wrong'); client.setQueryData(key, g); setPicked(null); };
  const act = useMutation({
    mutationFn: ({ path, body }: { path: string; body?: unknown }) => api<Game>(`/games/${id}/${path}`, { method: 'POST', body: body ?? {} }), onSuccess: put,
    // Trạng thái lệch với máy chủ (ví dụ đang mở cả trên web): lấy lại trạng thái thật.
    onError: e => { setPicked(null); if (e instanceof ApiError && e.status === 409) void refetch(); else toast.error(e.message); },
  });
  const { mutate, isPending } = act, index = game?.index ?? 0, asking = !!game?.question && !game.reveal && game.status === 'ACTIVE', over = !!game && game.status !== 'ACTIVE';
  const answer = useCallback((choice: number | null) => { if (choice !== null) buzz('tap'); setPicked(choice); mutate({ path: 'answer', body: { index, choice } }); }, [mutate, index]);
  const left = useCountdown(asking ? game!.question!.remainingMs : null, `${id}:${index}:${asking}:${fetched}`, () => { if (asking && picked === null && !isPending) answer(null); });
  const leave = useCallback(() => { for (const k of ['me', 'history', 'missions', 'notifications', 'unfinished', 'daily', 'profile']) void client.invalidateQueries({ queryKey: [k] }); }, [client]);
  const next = () => { if (over) { leave(); router.replace(`/results/${id}`); } else mutate({ path: 'next' }); };
  // App chạy nền thì đồng hồ trên máy dừng còn máy chủ vẫn đếm: quay lại phải hỏi giờ thật.
  const resync = useRef(() => {}); useEffect(() => { resync.current = () => { if (asking && !isPending) void refetch().then(() => setFetched(n => n + 1)); }; });
  useEffect(() => { const s = AppState.addEventListener('change', status => { if (status === 'active') resync.current(); }); return () => s.remove(); }, []);
  useEffect(() => { const s = BackHandler.addEventListener('hardwareBackPress', () => { if (error) return false; setStopping(true); return true; }); return () => s.remove(); }, [error]);
  useEffect(() => { if (game?.status === 'ABANDONED') { leave(); router.dismissTo('/play'); } else if (game?.status === 'FINISHED' && !game.reveal) { leave(); router.replace(`/results/${id}`); } }, [game, router, id, leave]);
  if (error || !game?.question) return <Screen back={!!error}>{error ? <Failed error={error} retry={refetch} /> : <Loading />}</Screen>;
  const { question, reveal } = game;
  return <View style={styles.fill}><Screen contentStyle={styles.page}>
      <View style={styles.row}><View style={[styles.edge, styles.row]}><Button small look="outline" icon={X} label="Dừng ván" onPress={() => setStopping(true)} /><View style={styles.edge}><Text variant="name">Câu {index + 1}{game.total ? `/${game.total}` : ''}</Text>{game.mode === 'ENDLESS' ? <View accessible accessibilityLabel={`Còn ${game.lives} mạng`} style={styles.lives}>{[0, 1, 2].map(i => <Heart key={i} size={17} color={i < game.lives ? color.bad : color.input} fill={i < game.lives ? color.bad : 'none'} />)}</View> : <Text variant="small" tone="muted" numberOfLines={1}>{MODE[game.mode]}</Text>}</View></View>
        <TimerRing left={left} limit={question.limitMs} paused={!asking} /><View style={[styles.edge, styles.right]}><Text accessibilityLabel={`Điểm ${num(game.score)}`} variant="title">{num(game.score)}</Text><Text variant="small" tone={game.combo > 1 ? 'gold' : 'muted'}>{game.combo > 1 ? `${game.combo} câu liền` : 'điểm'}</Text></View></View>
      {game.total && <ProgressDots index={index} total={game.total} last={reveal ? reveal.correct : null} />}
      <QuestionBoard key={index} question={question} choice={reveal ? reveal.choice : picked} reveal={reveal} disabled={isPending} onChoose={answer} /></Screen>
    {reveal && <SafeAreaView edges={['bottom']} style={styles.foot}><Card tone={reveal.correct ? 'good' : 'bad'} style={styles.sheet} accessibilityLiveRegion="polite"><Text variant="title" tone={reveal.correct ? 'good' : 'bad'}>{reveal.correct ? `Chính xác! +${num(reveal.points)}` : reveal.choice === null ? 'Hết giờ' : 'Chưa đúng'}</Text><Text>{reveal.explanation}</Text><Button icon={ArrowRight} busy={isPending} onPress={next}>{over ? 'Xem kết quả' : 'Câu tiếp theo'}</Button></Card></SafeAreaView>}
    <Confirm open={stopping} onClose={() => setStopping(false)} title="Dừng ván này?" text={game.mode === 'SOLO' ? 'Ván chơi đơn bỏ giữa chừng sẽ không được tính điểm.' : 'Ván sẽ kết thúc với số điểm bạn đang có.'} action="Dừng ván" onConfirm={() => mutate({ path: 'quit' })} /></View>;
}
const styles = StyleSheet.create({ fill: { flex: 1, backgroundColor: color.background }, page: { gap: space.md, paddingTop: space.sm }, row: { flexDirection: 'row', alignItems: 'center', gap: space.sm }, edge: { flex: 1, minWidth: 0 }, right: { alignItems: 'flex-end' }, lives: { flexDirection: 'row', gap: 3, marginTop: 2 }, foot: { backgroundColor: color.background, paddingHorizontal: space.lg, paddingBottom: space.md }, sheet: { width: '100%', maxWidth: 648, alignSelf: 'center' } });
