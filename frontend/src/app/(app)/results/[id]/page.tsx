'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Failed, Loading, UnlockedList } from '@/components/bits';
import { CountUp } from '@/components/count-up';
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
  const share = r.total ? r.correctCount / r.total : 0, c = 2 * Math.PI * 88, color = share >= 0.7 ? 'var(--good)' : share >= 0.4 ? 'var(--gold)' : 'var(--bad)';
  return <div className="mx-auto grid max-w-3xl gap-8">{r.total > 0 && r.correctCount === r.total && <Confetti />}
    <section className="panel relative overflow-hidden px-5 py-8 text-center sm:p-10"><p className="text-muted-foreground">{MODE[r.mode]}</p><h1 className="mt-1 text-3xl font-bold sm:text-4xl">{praise(r)}</h1>
      <div className="relative mx-auto mt-6 grid size-56 place-items-center"><svg viewBox="0 0 200 200" aria-hidden className="absolute inset-0 -rotate-90"><circle cx="100" cy="100" r="88" fill="none" stroke="var(--raised)" strokeWidth="11" />{share > 0 && <circle cx="100" cy="100" r="88" fill="none" stroke={color} strokeWidth="11" strokeLinecap="round" strokeDasharray={`${c * share} ${c}`} className="ring-draw" style={{ ['--len' as string]: c }} />}</svg>
        <div><p className="font-display text-5xl font-bold tabular-nums"><CountUp value={r.score} from={0} ms={900} /></p><p className="text-sm text-muted-foreground">điểm</p><p className="mt-1.5 font-display text-lg font-bold text-violet-soft">+{num(r.xpEarned)} XP</p></div></div>
      <dl className="mx-auto mt-7 grid max-w-md grid-cols-3 divide-x">{[['Đúng', `${r.correctCount}/${r.total}`], ['Tỉ lệ', percent(r.correctCount, r.total)], ['Chuỗi đúng', r.maxCombo]].map(([label, value]) => <div key={label} className="flex flex-col-reverse px-2"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="font-display text-2xl font-bold tabular-nums">{value}</dd></div>)}</dl></section>
    <UnlockedList items={r.unlocked} />
    <div className="flex flex-wrap justify-center gap-3">{r.mode === 'DAILY' ? <Button asChild size="lg"><Link href="/daily">Xem bảng điểm hôm nay</Link></Button> : <Button size="lg" disabled={start.isPending} onClick={() => (r.mode === 'ENDLESS' ? start.mutate({ mode: 'ENDLESS' }) : start.mutate({ mode: 'SOLO' }))}>Chơi ván nữa</Button>}<Button asChild size="lg" variant="outline"><Link href="/play">Đổi cách chơi</Link></Button></div>
    <ReviewList answers={r.answers} /></div>;
}
