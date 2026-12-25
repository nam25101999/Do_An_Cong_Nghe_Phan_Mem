'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Bar, Failed, Icon } from '../bits';
import { Skeleton } from '../ui/skeleton';
import { api } from '@/lib/api';
import { num, type Achievement } from '@/lib/types';

// Thành tựu mới mở và những thành tựu gần đạt nhất.
export function Showcase() {
  const { data, error, refetch } = useQuery({ queryKey: ['achievements'], queryFn: () => api<Achievement[]>('/achievements'), staleTime: 0 });
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return <Skeleton className="h-64" />;
  const won = data.filter(a => a.unlockedAt).sort((a, b) => b.unlockedAt!.localeCompare(a.unlockedAt!)), next = data.filter(a => !a.unlockedAt).sort((a, b) => b.progress / b.threshold - a.progress / a.threshold).slice(0, 3);
  return <section className="panel p-6"><div className="mb-5 flex items-baseline justify-between gap-3"><h2 className="text-xl font-bold">Thành tựu <span className="font-sans text-sm font-normal text-muted-foreground">đã mở {won.length} trên {data.length}</span></h2><Link href="/achievements" className="text-sm font-semibold whitespace-nowrap text-violet-soft underline-offset-4 hover:underline">Xem tất cả</Link></div>
    {!!won.length && <ul className="mb-6 grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-5">{won.slice(0, 5).map((a, i) => <li key={a.code} className={`grid content-start justify-items-center gap-2 text-center ${i > 3 ? 'max-xl:hidden' : i > 2 ? 'max-sm:hidden' : ''}`}><span className="notch sheen-loop relative grid size-16 place-items-center overflow-hidden bg-linear-to-br from-gold to-[#d98f1c] text-background [--n:12px]"><Icon name={a.icon} className="size-8" /></span><span className="text-sm leading-tight font-semibold">{a.name}</span></li>)}</ul>}
    {!!next.length && <><h3 className="mb-3 text-sm font-semibold text-muted-foreground">Sắp mở được</h3><ul className="grid gap-3.5">{next.map(a => <li key={a.code} className="flex items-center gap-3.5"><span className="notch grid size-10 shrink-0 place-items-center bg-raised text-violet-soft [--n:8px]"><Icon name={a.icon} /></span><div className="min-w-0 flex-1"><p className="mb-1.5 flex justify-between gap-3 text-sm"><span className="font-semibold">{a.name}</span><span className="whitespace-nowrap text-muted-foreground tabular-nums">{num(a.progress)}/{num(a.threshold)}, +{a.xpReward} XP</span></p><Bar label={`Tiến độ ${a.name}`} value={a.progress} max={a.threshold} className="bg-gold" /></div></li>)}</ul></>}</section>;
}
