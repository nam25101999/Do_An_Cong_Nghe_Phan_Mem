'use client';
import { useQuery } from '@tanstack/react-query';
import { Bar, Failed, Medallion, SectionHead } from '../bits';
import { Skeleton } from '../ui/skeleton';
import { api } from '@/lib/api';
import { num, type Achievement } from '@/lib/types';

// Thành tựu mới mở và những thành tựu gần đạt nhất.
export function Showcase() {
  const { data, error, refetch } = useQuery({ queryKey: ['achievements'], queryFn: () => api<Achievement[]>('/achievements'), staleTime: 0 });
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return <Skeleton className="h-64" />;
  const won = data.filter(a => a.unlockedAt).sort((a, b) => b.unlockedAt!.localeCompare(a.unlockedAt!)), next = data.filter(a => !a.unlockedAt).sort((a, b) => b.progress / b.threshold - a.progress / a.threshold).slice(0, 3);
  return <section className="[--tone:var(--gold)]"><SectionHead title="Thành tựu" href="/achievements" link={`Đã mở ${won.length} trên ${data.length}`} /><div className="plate p-5 [--c:26px] sm:p-7">
    {!!won.length && <ul className="mb-7 grid grid-cols-3 gap-3 sm:grid-cols-4">{won.slice(0, 4).map((a, i) => <li key={a.code} className={`grid content-start justify-items-center gap-2.5 text-center ${i > 2 ? 'max-sm:hidden' : ''}`}><Medallion icon={a.icon} on className="h-24 w-21" /><span className="font-display text-lg leading-tight font-bold">{a.name}</span></li>)}</ul>}
    {!!next.length && <><h3 className="mb-3 text-sm font-semibold text-muted-foreground">Sắp mở được</h3><ul className="grid gap-4">{next.map(a => <li key={a.code} className="flex items-center gap-4"><Medallion icon={a.icon} className="h-13 w-11.5" /><div className="min-w-0 flex-1"><p className="mb-1.5 flex items-baseline justify-between gap-3 text-sm"><span className="font-semibold">{a.name}</span><span className="whitespace-nowrap text-muted-foreground tabular-nums">{num(a.progress)}/{num(a.threshold)}, +{a.xpReward} XP</span></p><Bar label={`Tiến độ ${a.name}`} value={a.progress} max={a.threshold} className="bg-gold" /></div></li>)}</ul></>}</div></section>;
}
