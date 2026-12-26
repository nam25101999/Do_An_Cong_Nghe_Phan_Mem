'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Failed, Loading, UnlockedList } from '@/components/bits';
import { CountUp } from '@/components/count-up';
import { Confetti } from '@/components/confetti';
import { ReviewList } from '@/components/review-list';
import { useStartGame } from '@/components/start-game';
import { Rays } from '@/components/stage-fx';
import { XpProgress } from '@/components/xp-progress';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { MODE, num, percent, type GameResult } from '@/lib/types';
import { useMe } from '@/lib/use-me';

const praise = (r: GameResult) => { const p = r.total ? r.correctCount / r.total : 0; return r.mode === 'ENDLESS' ? `Bạn trụ được ${r.total} câu` : p === 1 ? 'Hoàn hảo!' : p >= 0.7 ? 'Rất tốt!' : p >= 0.4 ? 'Khá ổn' : 'Thử lại nhé, bạn sẽ khá hơn'; };
export default function ResultPage() {
  const { id } = useParams<{ id: string }>(), me = useMe().data!, start = useStartGame(), { data: r, error } = useQuery({ queryKey: ['result', id], queryFn: () => api<GameResult>(`/games/${id}/result`) });
  if (error) return <Failed error={error} />;
  if (!r) return <Loading />;
  const share = r.total ? r.correctCount / r.total : 0, c = 2 * Math.PI * 88, tone = share >= 0.7 ? 'var(--good)' : share >= 0.4 ? 'var(--gold)' : 'var(--bad)', perfect = r.total > 0 && r.correctCount === r.total;
  return <div className="mx-auto grid max-w-4xl gap-10">{perfect && <Confetti />}
    <section className="plate px-5 py-8 [--c:36px] sm:p-12" style={{ ['--tone' as string]: tone }}>{share >= 0.7 && <div aria-hidden className="cut absolute inset-px isolate -z-1 overflow-hidden"><Rays tone={tone} /></div>}
      <div className="text-center"><p className="text-muted-foreground">{MODE[r.mode]}</p><h1 className="title mt-1 animate-pop text-4xl sm:text-6xl">{praise(r)}</h1></div>
      <div className="mt-8 grid items-center gap-8 sm:grid-cols-[auto_1fr] sm:gap-12"><div className="relative mx-auto grid size-60 place-items-center text-center"><svg viewBox="0 0 200 200" aria-hidden className="absolute inset-0 -rotate-90 overflow-visible"><circle cx="100" cy="100" r="98" fill="var(--deep)" /><circle cx="100" cy="100" r="88" fill="none" stroke="var(--raised)" strokeWidth="12" /><circle cx="100" cy="100" r="76" fill="none" stroke="var(--input)" strokeWidth="3" strokeDasharray="1.500 6.460" />{share > 0 && <circle cx="100" cy="100" r="88" fill="none" stroke={tone} strokeWidth="12" strokeDasharray={`${c * share} ${c}`} className="ring-draw" style={{ ['--len' as string]: c, filter: `drop-shadow(0 0 7px ${tone})` }} />}</svg>
        <div className="relative"><p className="font-display text-6xl leading-none font-extrabold tabular-nums"><CountUp value={r.score} from={0} ms={900} /></p><p className="mt-1 text-sm text-muted-foreground">điểm</p></div></div>
        <div className="grid gap-5"><dl className="grid grid-cols-3 gap-2 sm:gap-3">{[['Đúng', `${r.correctCount}/${r.total}`], ['Tỉ lệ', percent(r.correctCount, r.total)], ['Chuỗi đúng', r.maxCombo]].map(([label, value]) => <div key={label} className="well flex flex-col-reverse rounded-lg px-2 py-3 text-center"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="font-display text-3xl leading-tight font-bold tabular-nums sm:text-4xl">{value}</dd></div>)}</dl>
          <div className="well rounded-lg p-4"><p className="mb-2 font-display text-2xl leading-none font-bold text-violet-soft">+{num(r.xpEarned)} XP</p><XpProgress me={me} /></div></div></div></section>
    <UnlockedList items={r.unlocked} />
    <div className="flex flex-wrap justify-center gap-3">{r.mode === 'DAILY' ? <Button asChild variant="cta" size="xl"><Link href="/daily">Xem bảng điểm hôm nay</Link></Button> : <Button variant="cta" size="xl" disabled={start.isPending} onClick={() => (r.mode === 'ENDLESS' ? start.mutate({ mode: 'ENDLESS' }) : start.mutate({ mode: 'SOLO' }))}>Chơi ván nữa</Button>}<Button asChild size="xl" variant="outline"><Link href="/play">Đổi cách chơi</Link></Button></div>
    <ReviewList answers={r.answers} /></div>;
}
