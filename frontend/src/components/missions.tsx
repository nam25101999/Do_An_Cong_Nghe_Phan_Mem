'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Hourglass, ScrollText, Swords } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Bar, Failed, Loading, SectionHead } from './bits';
import { m } from './motion';
import { Button } from './ui/button';
import { api } from '@/lib/api';
import { play } from '@/lib/sound';
import { num, timeLeft, type Me, type MissionGroup } from '@/lib/types';
import { cn } from '@/lib/utils';

export function Missions() {
  const client = useQueryClient(), { data, error, refetch } = useQuery({ queryKey: ['missions'], queryFn: () => api<MissionGroup[]>('/missions'), staleTime: 0 }), [burst, setBurst] = useState<{ code: string; xp: number } | null>(null);
  const claim = useMutation({ mutationFn: (code: string) => api<{ xp: number; user: Me }>('/missions/claim', { body: { code } }), onSuccess: (r, code) => { client.setQueryData(['me'], r.user); play('win'); setBurst({ code, xp: r.xp }); toast.success(`Bạn nhận được ${r.xp} XP`); }, onError: e => toast.error(e.message), onSettled: () => { void client.invalidateQueries({ queryKey: ['missions'] }); void client.invalidateQueries({ queryKey: ['profile'] }); void client.invalidateQueries({ queryKey: ['notifications'] }); } });
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return <Loading rows={2} />;
  return <section><SectionHead title="Nhiệm vụ" /><div className="grid gap-4 lg:grid-cols-2">{data.map(g => { const daily = g.scope === 'DAILY', ready = g.missions.filter(q => q.progress >= q.target).length; return <section key={g.scope} className={cn('plate p-5 [--c:26px] sm:p-6', daily ? '[--tone:var(--cyan)]' : '[--tone:var(--neon)]')}>
    <div className="mb-5 flex items-center gap-4"><span aria-hidden className="hex grid h-15 w-13 shrink-0 place-items-center bg-linear-to-b from-tone to-[color-mix(in_srgb,var(--tone)_30%,var(--deep))]"><span className="hex grid h-13 w-11 place-items-center bg-deep text-tone">{daily ? <ScrollText className="size-6" /> : <Swords className="size-6" />}</span></span>
      <div className="min-w-0 flex-1"><h3 className="title text-2xl">{daily ? 'Nhiệm vụ ngày' : 'Nhiệm vụ tuần'}</h3><p className="flex items-center gap-1.5 text-sm text-muted-foreground"><Hourglass aria-hidden className="size-3.5" />Còn {timeLeft(g.resetsAt)}</p></div>
      <p className="text-right"><span className="font-display text-3xl leading-none font-bold">{ready}<span className="text-muted-foreground">/{g.missions.length}</span></span><span className="block text-xs text-muted-foreground">xong</span></p></div>
    <ul className="grid gap-2.5">{g.missions.map(q => { const done = q.progress >= q.target, ripe = done && !q.claimed; return <li key={q.code} className={cn('well relative flex items-center gap-4 rounded-lg p-3.5', ripe && 'shadow-[inset_0_0_0_1.5px_var(--gold),0_0_24px_-8px_var(--gold)]')}>
      <span aria-hidden className={cn('grid size-9 shrink-0 rotate-45 place-items-center rounded-[7px] border-2', q.claimed ? 'border-good bg-good text-background' : ripe ? 'border-gold bg-gold/20 text-gold' : 'border-input text-muted-foreground')}><span className="-rotate-45 font-display font-bold">{q.claimed ? <Check className="size-5" strokeWidth={3} /> : ripe ? '!' : `${Math.floor((q.progress / q.target) * 100)}%`.replace('100%', '99%')}</span></span>
      <div className="min-w-0 flex-1"><p className={cn('text-[15px] font-semibold', q.claimed && 'font-normal text-muted-foreground')}>{q.name}</p>{!q.claimed && <div className="mt-2 flex items-center gap-3"><div className="flex-1"><Bar label={q.name} value={q.progress} max={q.target} className={done ? 'bg-gold' : 'bg-tone'} /></div><span className="text-xs text-muted-foreground tabular-nums">{num(q.progress)}/{num(q.target)}</span></div>}</div>
      {q.claimed ? <span className="text-sm font-semibold whitespace-nowrap text-good">Đã nhận</span> : ripe ? <Button variant="gold" size="lg" className="h-11 px-4 text-lg [--c:8px]" disabled={claim.isPending} onClick={() => claim.mutate(q.code)}>Nhận {q.xp} XP</Button> : <span className="font-display text-xl font-bold whitespace-nowrap text-violet-soft">+{q.xp} XP</span>}
      {burst?.code === q.code && <m.span aria-hidden initial={{ opacity: 1, y: 0, scale: 0.7 }} animate={{ opacity: 0, y: -56, scale: 1.5 }} transition={{ duration: 1.1, ease: 'easeOut' }} onAnimationComplete={() => setBurst(null)} className="pointer-events-none absolute right-8 font-display text-3xl font-extrabold text-gold drop-shadow-[0_0_12px_var(--gold)]">+{burst.xp} XP</m.span>}</li>; })}</ul></section>; })}</div></section>;
}
