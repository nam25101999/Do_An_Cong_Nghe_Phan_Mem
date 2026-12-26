'use client';
import { useEffect, useRef, useState } from 'react';
import { Confetti } from './confetti';
import { RankBadge } from './rank-badge';
import { Button } from './ui/button';
import { TIERS, tierIndex } from '@/lib/rank';
import { play } from '@/lib/sound';
import type { Me } from '@/lib/types';

// Chúc mừng khi cấp hoặc bậc hạng thật sự tăng so với lần đọc trước. Không hiện giữa ván đang chơi.
export function Celebrate({ me, hold }: { me: Me; hold: boolean }) {
  const last = useRef({ level: me.level, tier: tierIndex(me.tier) }), [show, setShow] = useState<{ level: number; tier: string | null } | null>(null);
  useEffect(() => {
    if (hold) return;
    const tier = tierIndex(me.tier), before = last.current; last.current = { level: me.level, tier };
    if (me.level > before.level || tier > before.tier) { setShow({ level: me.level, tier: tier > before.tier ? me.tier : null }); play('win'); }
  }, [me.level, me.tier, hold]);
  useEffect(() => { if (!show) return; const close = () => setShow(null), t = setTimeout(close, 4500), key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); }; addEventListener('keydown', key); return () => { clearTimeout(t); removeEventListener('keydown', key); }; }, [show]);
  if (!show) return null;
  const up = show.tier && TIERS[tierIndex(show.tier)]!;
  return <><Confetti /><div role="status" className="fixed inset-x-4 bottom-24 z-40 mx-auto flex max-w-md animate-pop items-center gap-4 plate fixed! p-5 drop-shadow-2xl [--tone:var(--gold)] lg:bottom-8">
    {up ? <RankBadge fx tier={up.name} className="size-16" /> : <span className="hex grid h-17 w-15 shrink-0 place-items-center bg-linear-to-b from-[#ffe9b0] to-gold font-display text-2xl font-bold text-background">{show.level}</span>}
    <div className="min-w-0 flex-1"><p className="title text-3xl text-gold">{up ? `Lên hạng ${up.name}!` : `Lên cấp ${show.level}!`}</p><p className="text-sm text-muted-foreground">{up ? 'Bạn vừa vượt mốc điểm hạng mới.' : 'Tiếp tục chơi để mở thêm thành tựu.'}</p></div><Button size="sm" variant="ghost" onClick={() => setShow(null)}>Đóng</Button></div></>;
}
