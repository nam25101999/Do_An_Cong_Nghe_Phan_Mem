'use client';
import { ChevronsDown, ChevronsUp, Flame } from 'lucide-react';
import { RankBadge } from './rank-badge';
import { m } from './motion';
import { TIERS } from '@/lib/rank';
import { num } from '@/lib/types';
import { cn } from '@/lib/utils';

// Ánh sáng viền màn hình theo diễn biến: xanh khi đúng, đỏ khi sai hoặc sắp hết giờ. Không che nội dung, không chặn bấm.
export const Vignette = ({ tone, pulse }: { tone: string | null; pulse?: boolean }) => <div aria-hidden className={cn('pointer-events-none fixed inset-0 -z-10 transition-opacity duration-300', tone ? 'opacity-100' : 'opacity-0', pulse && 'animate-breathe')} style={{ background: tone ? `radial-gradient(80% 75% at 50% 50%, transparent 45%, color-mix(in srgb, ${tone} 30%, transparent))` : undefined }} />;
// Chữ "N câu liền" bật lên rồi tan khi giữ được chuỗi đúng.
export const ComboBurst = ({ combo }: { combo: number }) => <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/3 z-20 grid justify-items-center"><p className="title flex animate-[burst_1.1s_ease-out_both] items-center gap-3 text-6xl text-gold drop-shadow-[0_4px_0_rgb(120_50_0/.9)] sm:text-8xl"><Flame className="size-14 fill-gold/40 sm:size-20" />{combo} câu liền</p></div>;
// Chùm tia xoay chậm phía sau kết quả thắng.
export const Rays = ({ tone }: { tone: string }) => <div aria-hidden className="pointer-events-none absolute top-24 left-1/2 -z-10 size-[64rem] -translate-1/2"><div className="size-full animate-spin-slow opacity-25 [animation-duration:60s]" style={{ background: `repeating-conic-gradient(${tone} 0 7deg, transparent 7deg 20deg)`, maskImage: 'radial-gradient(closest-side, #000, transparent 90%)' }} /></div>;

const tierOf = (rating: number) => TIERS.findLastIndex(t => rating >= t.min);
// Điểm hạng trước và sau trận: thanh chạy từ mốc cũ sang mốc mới trong bậc hiện tại.
export function RankProgress({ before, after }: { before: number; after: number }) {
  const from = Math.max(0, tierOf(before)), to = Math.max(0, tierOf(after)), t = TIERS[to]!, next = TIERS[to + 1], delta = after - before, at = (v: number) => next ? Math.min(100, Math.max(0, ((v - t.min) / (next.min - t.min)) * 100)) : 100, moved = to - from, I = moved > 0 ? ChevronsUp : ChevronsDown;
  return <div className="flex items-center gap-4 text-left"><m.div key={to} initial={{ scale: moved ? 0.3 : 0.9, rotate: moved ? -25 : 0 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 13, delay: 0.5 }}><RankBadge fx tier={t.name} className="size-18" /></m.div><div className="min-w-0 flex-1">
    <div className="flex flex-wrap items-baseline justify-between gap-x-3"><p className="font-display text-xl font-bold">Hạng {t.name}{!!moved && <span className={cn('ml-2 inline-flex items-center gap-0.5 text-base', moved > 0 ? 'text-good' : 'text-bad')}><I aria-hidden className="size-4" />{moved > 0 ? 'Lên hạng' : 'Xuống hạng'}</span>}</p><p className={cn('font-display text-2xl font-extrabold tabular-nums', delta > 0 ? 'text-good' : delta < 0 ? 'text-bad' : 'text-muted-foreground')}>{delta > 0 ? `+${delta}` : delta} điểm hạng</p></div>
    <div aria-hidden className="well my-2 h-3.5 -skew-x-18 overflow-hidden rounded-[3px] p-0.5"><m.div className="h-full origin-left rounded-[2px] shadow-[inset_0_1px_0_rgb(255_255_255/.5)]" style={{ background: `linear-gradient(90deg, ${t.dark}, ${t.light})` }} initial={{ scaleX: (moved > 0 ? 0 : moved < 0 ? 100 : at(before)) / 100 }} animate={{ scaleX: at(after) / 100 }} transition={{ duration: 0.9, delay: 0.5, ease: 'easeOut' }} /></div>
    <p className="flex justify-between gap-3 text-sm text-muted-foreground tabular-nums"><span>{num(before)} → <strong className="text-foreground">{num(after)}</strong></span><span>{next ? `Còn ${num(next.min - after)} điểm lên ${next.name}` : 'Hạng cao nhất'}</span></p></div></div>;
}
