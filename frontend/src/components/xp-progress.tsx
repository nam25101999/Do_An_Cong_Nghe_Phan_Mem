'use client';
import { useEffect, useState } from 'react';
import { m } from './motion';
import { num, type Me } from '@/lib/types';

const seen = new Map<string, { level: number; xp: number }>(); // XP ở lần xem trước, để thanh chạy từ chỗ cũ
export function XpProgress({ me }: { me: Me }) {
  const now = me.xp - me.levelXp, need = me.nextLevelXp - me.levelXp, [before] = useState(() => seen.get(me.id)), gained = before ? me.xp - before.xp : 0;
  useEffect(() => { seen.set(me.id, { level: me.level, xp: me.xp }); }, [me.id, me.level, me.xp]);
  const start = before?.level === me.level ? Math.max(0, before.xp - me.levelXp) / need : 0, p = Math.min(1, now / need);
  return <div><div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm"><span className="font-display text-lg leading-none font-bold">Cấp {me.level}{gained > 0 && <m.span initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="ml-2 text-gold">+{num(gained)} XP</m.span>}</span><span className="text-muted-foreground tabular-nums">{num(now)} / {num(need)} XP</span></div>
    <div role="progressbar" aria-label="Tiến độ lên cấp" aria-valuenow={Math.round(p * 100)} aria-valuemin={0} aria-valuemax={100} className="well relative h-4.5 -skew-x-18 overflow-hidden rounded-[4px] p-0.75"><div className="h-full overflow-hidden rounded-[2px]"><m.div className="sheen-loop relative h-full w-full overflow-hidden rounded-[2px] bg-linear-to-r from-primary via-neon to-cyan shadow-[inset_0_2px_0_rgb(255_255_255/.35)]" initial={{ x: `${start * 100 - 100}%` }} animate={{ x: `${p * 100 - 100}%` }} transition={{ type: 'spring', stiffness: 45, damping: 15, delay: 0.15 }} /></div>
      {/* Vạch chia mười nấc */}<span aria-hidden className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_calc(10%-2px),var(--deep)_calc(10%-2px)_10%)] opacity-70" /></div></div>;
}
