'use client';
import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { Bar, Empty, Failed } from '../bits';
import { Skeleton } from '../ui/skeleton';
import { useAnalytics } from '@/lib/queries';
import { num, percent, type DayStat, type Profile } from '@/lib/types';
import { cn } from '@/lib/utils';

const short = (day: string) => day.slice(5).split('-').reverse().map(Number).join('/');
const nice = (n: number) => { const p = 10 ** Math.floor(Math.log10(Math.max(1, n))); return [1, 2, 5, 10].map(k => k * p).find(v => v >= n)!; };

function XpChart({ days }: { days: DayStat[] }) {
  const [over, setOver] = useState<number | null>(null), top = Math.max(100, nice(Math.max(...days.map(d => d.xp)))), total = days.reduce((s, d) => s + d.xp, 0), at = over === null ? null : days[over]!;
  return <figure className="plate min-w-0 p-5 [--c:26px] sm:p-7"><figcaption className="mb-5 flex flex-wrap items-end justify-between gap-2"><div><h3 className="font-display text-2xl leading-tight font-bold">XP từ các ván</h3><p className="text-sm text-muted-foreground">14 ngày qua</p></div><p className="text-right tabular-nums"><strong className="block font-display text-3xl leading-none">{num(at ? at.xp : total)} XP</strong><span className="text-sm text-muted-foreground">{at ? `${short(at.day)}, ${at.games} ván` : 'tổng cộng'}</span></p></figcaption>
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5"><div aria-hidden className="flex h-48 flex-col justify-between text-right text-xs text-muted-foreground tabular-nums"><span className="-mt-2">{num(top)}</span><span>{num(top / 2)}</span><span className="-mb-2">0</span></div>
      <div className="relative flex h-48 items-end border-b border-input bg-[linear-gradient(var(--border)_1px,transparent_1px)] bg-size-[100%_50%]" onMouseLeave={() => setOver(null)}>{days.map((d, i) => <div key={d.day} role="img" tabIndex={0} aria-label={`${short(d.day)}: ${d.xp} XP trong ${d.games} ván`} onMouseEnter={() => setOver(i)} onFocus={() => setOver(i)} onBlur={() => setOver(null)} onClick={() => setOver(i)} className={cn('flex h-full flex-1 items-end justify-center rounded-t-sm px-0.5', over === i && 'bg-white/6')}><div className={cn('w-full max-w-7 rounded-t-[4px] bg-linear-to-t from-[#5a22c4] to-neon transition-[height,filter] duration-500', over === i && 'brightness-125')} style={{ height: `${(d.xp / top) * 100}%`, minHeight: d.xp ? 3 : 0 }} /></div>)}</div>
      <span /><div aria-hidden className="mt-1.5 flex text-center text-xs text-muted-foreground tabular-nums">{days.map((d, i) => <span key={d.day} className={cn('flex w-0 flex-1 justify-center whitespace-nowrap', (days.length - 1 - i) % 2 && 'max-xl:invisible')}>{short(d.day)}</span>)}</div></div>
    <details className="mt-4 text-sm"><summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">Xem dạng bảng</summary><div className="mt-2 max-h-56 overflow-y-auto"><table className="w-full text-left tabular-nums"><thead><tr><th className="py-1">Ngày</th><th>XP</th><th>Số ván</th><th>Tỉ lệ đúng</th></tr></thead><tbody>{days.toReversed().map(d => <tr key={d.day} className="border-t"><td className="py-1">{short(d.day)}</td><td>{num(d.xp)}</td><td>{d.games}</td><td>{percent(d.correct, d.answers)}</td></tr>)}</tbody></table></div></details></figure>;
}
function Ring({ label, part, whole, hint, color }: { label: string; part: number; whole: number; hint: string; color: string }) {
  const p = whole ? part / whole : 0, c = 2 * Math.PI * 34;
  return <div className="grid justify-items-center gap-2 text-center"><svg viewBox="0 0 80 80" role="img" aria-label={`${label}: ${percent(part, whole)}`} className="size-28"><circle cx="40" cy="40" r="34" fill="none" stroke="var(--raised)" strokeWidth="7" /><circle cx="40" cy="40" r="27.500" fill="none" stroke="var(--border)" strokeDasharray="1.500 4" />{p > 0 && <circle cx="40" cy="40" r="34" fill="none" stroke={color} strokeWidth="7" strokeDasharray={`${c * p} ${c}`} transform="rotate(-90 40 40)" style={{ filter: `drop-shadow(0 0 4px ${color})` }} />}<text x="40" y="47" textAnchor="middle" fontSize="21" fontWeight="700" fontFamily="Saira Condensed" fill="var(--foreground)">{percent(part, whole)}</text></svg><div><p className="font-semibold">{label}</p><p className="text-xs text-muted-foreground">{hint}</p></div></div>;
}
// Bảy ngày gần nhất, mỗi ngày một lục giác; sáng lên khi có chơi.
function Week({ days }: { days: DayStat[] }) {
  const sum = (from: number, to: number) => days.slice(from, to).reduce((s, d) => s + d.games, 0), now = sum(-7, days.length), change = now - sum(-14, -7), I = change > 0 ? ArrowUpRight : ArrowDownRight;
  return <div className="panel p-5"><div className="mb-4 flex items-baseline justify-between gap-2"><h3 className="font-display text-xl font-bold">Nhịp chơi bảy ngày</h3><p className="text-sm">{num(now)} ván{!!change && <span className={cn('ml-2 inline-flex items-center', change > 0 ? 'text-good' : 'text-bad')}><I aria-hidden className="size-4" />{change > 0 ? 'hơn' : 'kém'} tuần trước {Math.abs(change)}</span>}</p></div>
    <ol className="grid grid-cols-7 gap-1.5">{days.slice(-7).map(d => <li key={d.day} className="grid justify-items-center gap-1.5"><span className={cn('hex grid aspect-[.88] w-full max-w-12 place-items-center font-display text-lg font-bold', d.games ? 'bg-linear-to-b from-neon to-[#5a22c4]' : 'bg-raised text-muted-foreground')}><span aria-hidden>{d.games}</span><span className="sr-only">{d.games} ván</span></span><span className="text-xs text-muted-foreground tabular-nums">{short(d.day)}</span></li>)}</ol></div>;
}
export function CategoryBars({ profile: p }: { profile: Profile }) {
  return <div className="panel p-5"><h3 className="mb-4 font-display text-xl font-bold">Tỉ lệ đúng theo chủ đề</h3>{p.byCategory.length ? <ul className="grid gap-x-8 gap-y-3.5 sm:grid-cols-2">{p.byCategory.map(c => <li key={c.name}><p className="mb-1.5 flex items-baseline justify-between gap-3 text-sm"><span className="font-semibold">{c.name}</span><span className="text-muted-foreground"><strong className="font-display text-lg text-foreground">{percent(c.correct, c.total)}</strong> của {num(c.total)} câu</span></p><Bar label={`Tỉ lệ đúng ${c.name}`} value={c.correct} max={c.total} className="bg-electric" /></li>)}</ul> : <Empty title="Chưa có dữ liệu" />}</div>;
}
export function Analytics({ profile: p }: { profile?: Profile }) {
  const { data, error, refetch } = useAnalytics();
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data || !p) return <Skeleton className="h-80" />;
  const s = p.stats, matches = s.wins + s.losses + s.draws, recent = data.days.reduce((t, d) => ({ correct: t.correct + d.correct, answers: t.answers + d.answers }), { correct: 0, answers: 0 });
  return <div className="grid gap-4 [--tone:var(--neon)] lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"><XpChart days={data.days} />
    <div className="grid content-between gap-4"><div className="panel grid grid-cols-2 items-center gap-3 p-5"><Ring label="Độ chính xác" color="var(--electric)" part={s.correctAnswers} whole={s.totalAnswers} hint={recent.answers ? `14 ngày qua: ${percent(recent.correct, recent.answers)}` : `${num(s.totalAnswers)} câu đã trả lời`} /><Ring label="Thắng đấu hạng" color="var(--good)" part={s.wins} whole={matches} hint={matches ? `${num(matches)} trận` : 'Chưa đấu trận nào'} /></div><Week days={data.days} /></div>
    <div className="lg:col-span-2"><CategoryBars profile={p} /></div></div>;
}
