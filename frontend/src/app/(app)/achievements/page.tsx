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
  return <><PageHead title="Thành tựu">Bạn đã mở {data.filter(a => a.unlockedAt).length} trên {data.length} thành tựu.</PageHead><ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{data.map(a => <li key={a.code} className={cn('panel flex gap-4 p-4', a.unlockedAt && 'border-warn/50 bg-warn/5')}><span className={cn('notch grid size-12 shrink-0 place-items-center bg-raised text-muted-foreground [--n:9px]', a.unlockedAt && 'bg-warn text-background')}><Icon name={a.icon} className="size-6" /></span><div className="min-w-0 flex-1"><h2 className="font-semibold">{a.name}</h2><p className="mb-2.5 text-sm text-muted-foreground">{a.description}</p>{a.unlockedAt ? <p className="text-sm text-warn">Mở ngày {new Date(a.unlockedAt).toLocaleDateString('vi-VN')}, +{a.xpReward} XP</p> : <><Bar label={`Tiến độ ${a.name}`} value={a.progress} max={a.threshold} /><p className="mt-1.5 flex justify-between text-xs text-muted-foreground"><span>{num(a.progress)}/{num(a.threshold)}</span><span>+{a.xpReward} XP</span></p></>}</div></li>)}</ul></>;
}
