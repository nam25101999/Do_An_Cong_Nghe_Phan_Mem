'use client';
import { useQuery } from '@tanstack/react-query';
import { Bar, Failed, Icon, Loading, PageHead } from '@/components/bits';
import { api } from '@/lib/api';
import { num, type Achievement } from '@/lib/types';
import { cn } from '@/lib/utils';

export default function Achievements() {
  const { data, error, refetch } = useQuery({ queryKey: ['achievements'], queryFn: () => api<Achievement[]>('/achievements'), staleTime: 0 });
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return <Loading rows={5} />;
  const open = data.filter(a => a.unlockedAt).length, sorted = [...data].sort((a, b) => Number(!!b.unlockedAt) - Number(!!a.unlockedAt) || b.progress / b.threshold - a.progress / a.threshold);
  return <><PageHead title="Thành tựu">Bạn đã mở {open} trên {data.length} thành tựu. Mỗi thành tựu có thưởng XP.</PageHead><div className="mb-6 max-w-md"><Bar label="Thành tựu đã mở" value={open} max={data.length} className="bg-gold" /></div><ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{sorted.map(a => <li key={a.code} className={cn('panel flex gap-4 p-5', a.unlockedAt && 'border-gold/40')}><span className={cn('notch grid size-14 shrink-0 place-items-center bg-raised text-muted-foreground [--n:10px]', a.unlockedAt && 'bg-linear-to-br from-gold to-[#d98f1c] text-background')}><Icon name={a.icon} className="size-7" /></span><div className="min-w-0 flex-1"><h2 className="font-semibold">{a.name}</h2><p className="mb-2.5 text-sm text-muted-foreground">{a.description}</p>{a.unlockedAt ? <p className="text-sm text-warn">Mở ngày {new Date(a.unlockedAt).toLocaleDateString('vi-VN')}, +{a.xpReward} XP</p> : <><Bar label={`Tiến độ ${a.name}`} value={a.progress} max={a.threshold} /><p className="mt-1.5 flex justify-between text-xs text-muted-foreground"><span>{num(a.progress)}/{num(a.threshold)}</span><span>+{a.xpReward} XP</span></p></>}</div></li>)}</ul></>;
}
