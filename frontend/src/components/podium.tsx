import Link from 'next/link';
import { FramedAvatar } from './framed-avatar';
import { num, type Board } from '@/lib/types';
import { cn } from '@/lib/utils';

const STEP = [{ order: 'order-2', height: 'h-28', wide: 'sm:h-40', tone: 'var(--gold)', avatar: 'size-22', big: 'sm:size-32' }, { order: 'order-1', height: 'h-18', wide: 'sm:h-26', tone: '#d5ddfa', avatar: 'size-16', big: 'sm:size-24' }, { order: 'order-3', height: 'h-12', wide: 'sm:h-18', tone: '#e8ab7c', avatar: 'size-16', big: 'sm:size-24' }];
const Crown = () => <svg viewBox="0 0 64 44" aria-hidden className="mb-1 h-9 w-13 animate-float drop-shadow-[0_0_10px_rgb(255_200_87/.8)]"><defs><linearGradient id="pd-crown" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff3cf" /><stop offset=".45" stopColor="#ffc857" /><stop offset="1" stopColor="#b06a10" /></linearGradient></defs><path d="m4 8 14 12L32 2l14 18L60 8l-7 30H11z" fill="url(#pd-crown)" /><path d="M32 2 46 20 60 8l-7 30H32z" fill="#8a4f0c" fillOpacity=".3" /><path d="M11 38h42v5H11z" fill="#fff0c4" /><path d="m32 18 5 7-5 7-5-7z" fill="#8b45ff" /></svg>;
// Bục ba người đứng đầu, có đèn rọi vào người thứ nhất. Thứ tự đọc vẫn là 1, 2, 3; chỉ vị trí hiển thị được đổi.
export function Podium({ entries, me, wide }: { entries: Board['entries']; me: string; wide?: boolean }) {
  return <div className="relative isolate"><div aria-hidden className="absolute -top-10 bottom-0 left-1/2 -z-10 w-3/5 -translate-x-1/2 bg-linear-to-b from-gold/35 via-gold/10 to-transparent [clip-path:polygon(40%_0,60%_0,100%_100%,0_100%)]" />
    <ol className={cn('mx-auto grid grid-cols-3 items-end', wide ? 'max-w-3xl gap-2 sm:gap-4' : 'gap-2')}>{entries.slice(0, 3).map((e, i) => { const s = STEP[i]!; return <li key={e.username} className={cn('min-w-0', s.order, entries.length === 1 && 'col-start-2')} style={{ ['--tone' as string]: s.tone }}>
      <Link href={`/profile/${e.username}`} className="group grid justify-items-center text-center">
        {i === 0 && <Crown />}<FramedAvatar player={e} className={cn('mt-1 transition-transform duration-300 group-hover:-translate-y-1.5', s.avatar, wide && s.big)} />
        <span className={cn('mt-3.5 w-full truncate font-display text-lg leading-tight font-bold', wide && 'sm:text-2xl')}>{e.displayName}</span>{e.username === me && <span className="text-xs text-violet-soft">là bạn</span>}<span className={cn('mb-3 font-display text-lg leading-tight font-bold text-tone tabular-nums', wide && 'sm:text-2xl')}>{num(e.score)}</span>
        <span aria-hidden className="h-4 w-full bg-linear-to-r from-tone via-white to-tone opacity-90 [clip-path:polygon(9%_0,91%_0,100%_100%,0_100%)]" />
        <span className={cn('relative grid w-full place-items-start justify-center overflow-hidden bg-[linear-gradient(180deg,color-mix(in_srgb,var(--tone)_42%,var(--card)),color-mix(in_srgb,var(--tone)_8%,var(--deep)))] pt-1 font-display text-5xl font-extrabold text-tone shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--tone)_35%,transparent)]', s.height, wide && s.wide, wide && 'sm:text-7xl')}>{e.rank}</span></Link></li>; })}</ol></div>;
}
