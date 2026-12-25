'use client';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { useAnalytics } from '@/lib/queries';
import { num, percent } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Failed } from '../bits';
import { CountUp } from '../count-up';
import { Skeleton } from '../ui/skeleton';

function Change({ now, before, unit = '' }: { now: number; before: number; unit?: string }) {
  const d = now - before;
  if (!d) return <span className="text-muted-foreground">Bằng tuần trước</span>;
  const I = d > 0 ? ArrowUpRight : ArrowDownRight;
  return <span className={cn('inline-flex items-center gap-0.5', d > 0 ? 'text-good' : 'text-bad')}><I aria-hidden className="size-4" />{d > 0 ? 'Hơn' : 'Kém'} {num(Math.abs(d))}{unit}<span className="text-muted-foreground max-sm:sr-only">&nbsp;so với tuần trước</span></span>;
}
// Bảy ngày gần nhất so với bảy ngày liền trước, tính từ dữ liệu thật của người chơi.
export function WeekStats() {
  const { data, error, refetch } = useAnalytics();
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return <Skeleton className="h-28" />;
  const sum = (from: number, to: number) => data.days.slice(from, to).reduce((s, d) => ({ xp: s.xp + d.xp, games: s.games + d.games, answers: s.answers + d.answers, correct: s.correct + d.correct, days: s.days + Number(d.games > 0) }), { xp: 0, games: 0, answers: 0, correct: 0, days: 0 });
  const a = sum(-7, data.days.length), b = sum(-14, -7), rate = (x: typeof a) => (x.answers ? Math.round((x.correct / x.answers) * 100) : 0);
  return <dl className="panel grid grid-cols-2 lg:grid-cols-4">{[
    ['XP từ các ván', <CountUp key="x" value={a.xp} from={0} />, <Change key="c" now={a.xp} before={b.xp} />], ['Số ván', <CountUp key="g" value={a.games} from={0} />, <Change key="c" now={a.games} before={b.games} />],
    ['Tỉ lệ đúng', percent(a.correct, a.answers), a.answers && b.answers ? <Change key="c" now={rate(a)} before={rate(b)} unit=" điểm %" /> : <span key="n" className="text-muted-foreground">{a.answers ? `${num(a.answers)} câu đã trả lời` : 'Chưa trả lời câu nào'}</span>], ['Ngày có chơi', `${a.days}/7`, <Change key="c" now={a.days} before={b.days} unit=" ngày" />],
  ].map(([label, value, change], i) => <div key={i} className="flex flex-col gap-1 border-border p-5 max-lg:odd:border-r max-lg:nth-[-n+2]:border-b lg:not-last:border-r"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="font-display text-3xl font-bold tabular-nums">{value}</dd><dd className="text-sm">{change}</dd></div>)}</dl>;
}
