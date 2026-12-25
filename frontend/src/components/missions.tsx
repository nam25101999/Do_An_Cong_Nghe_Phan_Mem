'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { toast } from 'sonner';
import { Bar, Failed, Loading } from './bits';
import { Button } from './ui/button';
import { api } from '@/lib/api';
import { play } from '@/lib/sound';
import { num, timeLeft, type Me, type MissionGroup } from '@/lib/types';

export function Missions() {
  const client = useQueryClient(), { data, error, refetch } = useQuery({ queryKey: ['missions'], queryFn: () => api<MissionGroup[]>('/missions'), staleTime: 0 });
  const claim = useMutation({ mutationFn: (code: string) => api<{ xp: number; user: Me }>('/missions/claim', { body: { code } }), onSuccess: r => { client.setQueryData(['me'], r.user); play('win'); toast.success(`Bạn nhận được ${r.xp} XP`); }, onError: e => toast.error(e.message), onSettled: () => { void client.invalidateQueries({ queryKey: ['missions'] }); void client.invalidateQueries({ queryKey: ['profile'] }); void client.invalidateQueries({ queryKey: ['notifications'] }); } });
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return <Loading rows={2} />;
  return <div className="grid gap-4 lg:grid-cols-2">{data.map(g => <section key={g.scope} className="panel p-5"><div className="mb-4 flex items-baseline justify-between gap-3"><h2 className="text-xl font-semibold">{g.scope === 'DAILY' ? 'Nhiệm vụ hôm nay' : 'Nhiệm vụ tuần'}</h2><p className="shrink-0 text-sm text-muted-foreground">Còn {timeLeft(g.resetsAt)}</p></div>
    <ul className="grid gap-4">{g.missions.map(m => { const done = m.progress >= m.target; return <li key={m.code} className="flex items-center gap-4"><div className="min-w-0 flex-1"><p className={m.claimed ? 'text-muted-foreground' : ''}>{m.name}</p><div className="mt-1.5 flex items-center gap-3"><div className="flex-1"><Bar label={m.name} value={m.progress} max={m.target} className={done ? 'bg-good' : undefined} /></div><span className="text-xs text-muted-foreground tabular-nums">{num(m.progress)}/{num(m.target)}</span></div></div>
      {m.claimed ? <span className="flex w-24 items-center justify-end gap-1 text-sm text-good"><Check aria-hidden className="size-4" />Đã nhận</span> : done ? <Button size="sm" className="w-24" disabled={claim.isPending} onClick={() => claim.mutate(m.code)}>Nhận {m.xp} XP</Button> : <span className="w-24 text-right font-display text-sm font-semibold text-violet-soft">+{m.xp} XP</span>}</li>; })}</ul></section>)}</div>;
}
