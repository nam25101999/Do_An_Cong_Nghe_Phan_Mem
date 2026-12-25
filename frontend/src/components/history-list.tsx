'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Empty, Failed, Icon, Loading } from './bits';
import { Button } from './ui/button';
import { api } from '@/lib/api';
import { MODE, num, RESULT, when, type HistoryItem } from '@/lib/types';

const MODE_ICON: Record<string, string> = { SOLO: 'brain', DAILY: 'calendar', ENDLESS: 'heart', RANKED: 'swords', PRIVATE: 'gamepad', TOURNAMENT: 'crown', PRACTICE: 'zap' };
export function HistoryList({ limit = 20 }: { limit?: number }) {
  const { data, error, refetch } = useQuery({ queryKey: ['history'], queryFn: () => api<HistoryItem[]>('/history'), staleTime: 0 });
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return <Loading />;
  if (!data.length) return <Empty title="Bạn chưa chơi ván nào"><Button asChild><Link href="/play">Chơi ván đầu tiên</Link></Button></Empty>;
  return <ul className="panel divide-y overflow-hidden">{data.slice(0, limit).map(h => <li key={h.id}><Link href={h.kind === 'match' ? `/arena/results/${h.id}` : `/results/${h.id}`} className="flex items-center gap-4 p-3.5 transition-colors hover:bg-raised sm:px-5"><span aria-hidden className="notch grid size-10 shrink-0 place-items-center bg-raised text-violet-soft [--n:8px]"><Icon name={MODE_ICON[h.mode] ?? 'star'} /></span>
    <div className="min-w-0 flex-1"><p className="truncate font-semibold">{MODE[h.mode]}{h.rival && <span className="font-normal text-muted-foreground"> với {h.rival}</span>}</p><p className="text-sm text-muted-foreground">{when(h.at)}, đúng {h.correctCount} câu</p></div>
    {h.result && <span className={`font-semibold ${RESULT[h.result].className}`}>{RESULT[h.result].label}</span>}<span className="w-16 text-right font-display font-bold tabular-nums">{num(h.score)}<span className="block font-sans text-xs font-normal text-violet-soft">+{num(h.xpEarned)} XP</span></span></Link></li>)}</ul>;
}
