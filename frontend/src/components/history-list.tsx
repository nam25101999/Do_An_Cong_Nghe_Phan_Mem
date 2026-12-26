'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Empty, Failed, Icon, Loading } from './bits';
import { Button } from './ui/button';
import { api } from '@/lib/api';
import { MODE, num, RESULT, when, type HistoryItem } from '@/lib/types';

const MODE_ICON: Record<string, string> = { SOLO: 'brain', DAILY: 'calendar', ENDLESS: 'heart', RANKED: 'swords', PRIVATE: 'gamepad', TOURNAMENT: 'crown', PRACTICE: 'zap' };
const TONE: Record<string, string> = { SOLO: 'var(--good)', DAILY: 'var(--gold)', ENDLESS: 'var(--bad)', RANKED: 'var(--electric)', PRIVATE: 'var(--neon)', TOURNAMENT: 'var(--cyan)', PRACTICE: 'var(--good)' };
export function HistoryList({ limit = 20 }: { limit?: number }) {
  const { data, error, refetch } = useQuery({ queryKey: ['history'], queryFn: () => api<HistoryItem[]>('/history'), staleTime: 0 });
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return <Loading />;
  if (!data.length) return <Empty title="Bạn chưa chơi ván nào"><Button asChild><Link href="/play">Chơi ván đầu tiên</Link></Button></Empty>;
  return <ul className="grid gap-2">{data.slice(0, limit).map(h => <li key={h.id}><Link href={h.kind === 'match' ? `/arena/results/${h.id}` : `/results/${h.id}`} style={{ ['--tone' as string]: TONE[h.mode] }} className="group panel relative flex items-center gap-4 overflow-hidden py-2.5 pr-4 pl-3 transition-colors hover:border-tone"><span aria-hidden className="absolute inset-y-0 left-0 w-28 bg-linear-to-r from-tone/25 to-transparent" /><span aria-hidden className="hex relative grid h-13 w-11.5 shrink-0 place-items-center bg-[color-mix(in_srgb,var(--tone)_26%,var(--deep))] text-tone"><Icon name={MODE_ICON[h.mode] ?? 'star'} /></span>
    <div className="relative min-w-0 flex-1"><p className="truncate font-semibold">{MODE[h.mode]}{h.rival && <span className="font-normal text-muted-foreground"> với {h.rival}</span>}</p><p className="text-sm text-muted-foreground">{when(h.at)}, đúng {h.correctCount} câu</p></div>
    {h.result && <span className={`title text-xl ${RESULT[h.result].className}`}>{RESULT[h.result].label}</span>}<span className="w-16 text-right font-display text-xl leading-tight font-bold tabular-nums">{num(h.score)}<span className="block font-sans text-xs font-normal text-violet-soft">+{num(h.xpEarned)} XP</span></span></Link></li>)}</ul>;
}
