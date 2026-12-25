'use client';
import { useState } from 'react';
import { Failed } from '../bits';
import { Skeleton } from '../ui/skeleton';
import { useAnalytics } from '@/lib/queries';
import { num, percent, type DayStat, type Profile } from '@/lib/types';
import { cn } from '@/lib/utils';

const short = (day: string) => day.slice(5).split('-').reverse().map(Number).join('/');
const nice = (n: number) => { const p = 10 ** Math.floor(Math.log10(Math.max(1, n))); return [1, 2, 5, 10].map(k => k * p).find(v => v >= n)!; };

function XpChart({ days }: { days: DayStat[] }) {
  const [over, setOver] = useState<number | null>(null), top = Math.max(100, nice(Math.max(...days.map(d => d.xp)))), total = days.reduce((s, d) => s + d.xp, 0), at = over === null ? null : days[over]!;
  return <figure className="min-w-0"><figcaption className="mb-4 flex flex-wrap items-baseline justify-between gap-2"><h3 className="text-lg font-semibold">XP từ các ván, 14 ngày qua</h3><p className="text-sm text-muted-foreground tabular-nums">{at ? <><strong className="text-foreground">{short(at.day)}</strong>: {num(at.xp)} XP, {at.games} ván</> : <>Tổng <strong className="text-foreground">{num(total)} XP</strong></>}</p></figcaption>
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5"><div aria-hidden className="flex h-44 flex-col justify-between text-right text-xs text-muted-foreground tabular-nums"><span className="-mt-2">{num(top)}</span><span>{num(top / 2)}</span><span className="-mb-2">0</span></div>
      <div className="relative flex h-44 items-end border-b border-input bg-[linear-gradient(var(--border)_1px,transparent_1px)] bg-size-[100%_50%]" onMouseLeave={() => setOver(null)}>{days.map((d, i) => <div key={d.day} role="img" tabIndex={0} aria-label={`${short(d.day)}: ${d.xp} XP trong ${d.games} ván`} onMouseEnter={() => setOver(i)} onFocus={() => setOver(i)} onBlur={() => setOver(null)} onClick={() => setOver(i)} className={cn('flex h-full flex-1 items-end justify-center rounded-t-sm px-px', over === i && 'bg-white/5')}><div className={cn('w-full max-w-6 rounded-t-[4px] bg-primary transition-[height,filter] duration-500', over === i && 'brightness-125')} style={{ height: `${(d.xp / top) * 100}%`, minHeight: d.xp ? 3 : 0 }} /></div>)}</div>
      <span /><div aria-hidden className="mt-1.5 flex text-center text-xs text-muted-foreground tabular-nums">{days.map((d, i) => <span key={d.day} className={cn('flex w-0 flex-1 justify-center whitespace-nowrap', (days.length - 1 - i) % 2 && 'max-xl:invisible')}>{short(d.day)}</span>)}</div></div>
    <details className="mt-4 text-sm"><summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">Xem dạng bảng</summary><div className="mt-2 max-h-56 overflow-y-auto"><table className="w-full text-left tabular-nums"><thead><tr><th className="py-1">Ngày</th><th>XP</th><th>Số ván</th><th>Tỉ lệ đúng</th></tr></thead><tbody>{days.toReversed().map(d => <tr key={d.day} className="border-t"><td className="py-1">{short(d.day)}</td><td>{num(d.xp)}</td><td>{d.games}</td><td>{percent(d.correct, d.answers)}</td></tr>)}</tbody></table></div></details></figure>;
}
function Ring({ label, part, whole, hint, color }: { label: string; part: number; whole: number; hint: string; color: string }) {
  const p = whole ? part / whole : 0, c = 2 * Math.PI * 34;
  return <div className="flex items-center gap-4"><svg viewBox="0 0 80 80" role="img" aria-label={`${label}: ${percent(part, whole)}`} className="size-20 shrink-0"><circle cx="40" cy="40" r="34" fill="none" stroke="var(--raised)" strokeWidth="7" />{p > 0 && <circle cx="40" cy="40" r="34" fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} transform="rotate(-90 40 40)" />}<text x="40" y="46" textAnchor="middle" fontSize="17" fontWeight="700" fontFamily="Chakra Petch" fill="var(--foreground)">{percent(part, whole)}</text></svg><div><p className="font-semibold">{label}</p><p className="text-sm text-muted-foreground">{hint}</p></div></div>;
}
export function Analytics({ profile: p }: { profile?: Profile }) {
  const { data, error, refetch } = useAnalytics();
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data || !p) return <Skeleton className="h-80" />;
  const s = p.stats, matches = s.wins + s.losses + s.draws, recent = data.days.reduce((t, d) => ({ correct: t.correct + d.correct, answers: t.answers + d.answers }), { correct: 0, answers: 0 });
  return <section className="panel grid grid-cols-[minmax(0,1fr)] gap-8 p-5 sm:p-6 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]"><XpChart days={data.days} /><div className="grid content-center gap-6 border-t pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8"><Ring label="Độ chính xác" color="var(--electric)" part={s.correctAnswers} whole={s.totalAnswers} hint={recent.answers ? `14 ngày qua: ${percent(recent.correct, recent.answers)}` : `${num(s.totalAnswers)} câu đã trả lời`} /><Ring label="Tỉ lệ thắng hạng" color="var(--good)" part={s.wins} whole={matches} hint={matches ? `${s.wins} thắng, ${s.losses} thua, ${s.draws} hòa` : 'Chưa đấu trận hạng nào'} /></div></section>;
}
