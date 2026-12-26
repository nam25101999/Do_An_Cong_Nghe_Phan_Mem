'use client';
import { useQuery } from '@tanstack/react-query';
import { Bar, Failed, Loading, Medallion, PageHead } from '@/components/bits';
import { MedalArt } from '@/components/mode-art';
import { api } from '@/lib/api';
import { num, type Achievement } from '@/lib/types';
import { cn } from '@/lib/utils';

export default function Achievements() {
  const { data, error, refetch } = useQuery({ queryKey: ['achievements'], queryFn: () => api<Achievement[]>('/achievements'), staleTime: 0 });
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return <Loading rows={5} />;
  const open = data.filter(a => a.unlockedAt).length, sorted = [...data].sort((a, b) => Number(!!b.unlockedAt) - Number(!!a.unlockedAt) || b.progress / b.threshold - a.progress / a.threshold);
  return <><PageHead title="Thành tựu" art={<MedalArt />}>Bạn đã mở {open} trên {data.length} thành tựu. Mỗi thành tựu có thưởng XP.</PageHead><div className="mb-8 max-w-xl"><Bar label="Thành tựu đã mở" value={open} max={data.length} className="bg-gold" /></div>
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{sorted.map(a => <li key={a.code} className={cn('grid content-start justify-items-center gap-2 px-3 pt-5 pb-4 sm:px-5 sm:pt-7 sm:pb-5 text-center', a.unlockedAt ? 'plate' : 'panel')}><Medallion icon={a.icon} on={!!a.unlockedAt} className="mb-1 h-22 w-19 sm:mb-2 sm:h-29 sm:w-25" /><h2 className="font-display text-xl leading-tight font-bold sm:text-2xl">{a.name}</h2><p className="text-sm text-muted-foreground">{a.description}</p>
      <div className="mt-auto w-full pt-3">{a.unlockedAt ? <p className="text-sm text-gold">Mở ngày {new Date(a.unlockedAt).toLocaleDateString('vi-VN')}, +{a.xpReward} XP</p> : <><Bar label={`Tiến độ ${a.name}`} value={a.progress} max={a.threshold} /><p className="mt-1.5 flex justify-between text-xs text-muted-foreground tabular-nums"><span>{num(a.progress)}/{num(a.threshold)}</span><span>+{a.xpReward} XP</span></p></>}</div></li>)}</ul></>;
}
