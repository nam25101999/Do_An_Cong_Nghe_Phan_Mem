'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Failed, Loading, Stat, UnlockedList } from '@/components/bits';
import { Confetti } from '@/components/confetti';
import { ReviewList } from '@/components/review-list';
import { useStartGame } from '@/components/start-game';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { MODE, num, percent, type GameResult } from '@/lib/types';

const praise = (r: GameResult) => { const p = r.total ? r.correctCount / r.total : 0; return r.mode === 'ENDLESS' ? `Bạn trụ được ${r.total} câu` : p === 1 ? 'Hoàn hảo!' : p >= 0.7 ? 'Rất tốt!' : p >= 0.4 ? 'Khá ổn' : 'Thử lại nhé, bạn sẽ khá hơn'; };
export default function ResultPage() {
  const { id } = useParams<{ id: string }>(), start = useStartGame(), { data: r, error } = useQuery({ queryKey: ['result', id], queryFn: () => api<GameResult>(`/games/${id}/result`) });
  if (error) return <Failed error={error} />;
  if (!r) return <Loading />;
  return <div className="mx-auto grid max-w-3xl gap-8">{r.total > 0 && r.correctCount === r.total && <Confetti />}<section className="text-center"><p className="text-muted-foreground">{MODE[r.mode]}</p><h1 className="mt-1 text-3xl font-bold">{praise(r)}</h1><p className="mt-4 animate-pop font-display text-7xl font-bold tabular-nums">{num(r.score)}</p><p className="mt-1 font-semibold text-violet-soft">+{num(r.xpEarned)} XP</p></section>
    <section className="grid grid-cols-3 gap-3"><Stat label="Đúng" value={`${r.correctCount}/${r.total}`} /><Stat label="Tỉ lệ" value={percent(r.correctCount, r.total)} /><Stat label="Chuỗi đúng" value={r.maxCombo} /></section>
    <UnlockedList items={r.unlocked} />
    <div className="flex flex-wrap justify-center gap-3">{r.mode === 'DAILY' ? <Button asChild size="lg"><Link href="/daily">Xem bảng điểm hôm nay</Link></Button> : <Button size="lg" disabled={start.isPending} onClick={() => (r.mode === 'ENDLESS' ? start.mutate({ mode: 'ENDLESS' }) : start.mutate({ mode: 'SOLO' }))}>Chơi ván nữa</Button>}<Button asChild size="lg" variant="outline"><Link href="/play">Đổi cách chơi</Link></Button></div>
    <ReviewList answers={r.answers} /></div>;
}
