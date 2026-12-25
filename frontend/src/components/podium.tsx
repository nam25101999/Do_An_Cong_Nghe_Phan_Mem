import { Crown } from 'lucide-react';
import Link from 'next/link';
import { FramedAvatar } from './framed-avatar';
import { num, type Board } from '@/lib/types';
import { cn } from '@/lib/utils';

const STEP = [{ order: 'order-2', height: 'h-20', color: 'text-gold', top: 'border-gold', avatar: 'size-16 text-4xl' }, { order: 'order-1', height: 'h-14', color: 'text-[#d5ddfa]', top: 'border-[#d5ddfa]', avatar: 'size-13 text-3xl' }, { order: 'order-3', height: 'h-10', color: 'text-[#e8ab7c]', top: 'border-[#e8ab7c]', avatar: 'size-13 text-3xl' }];
// Bục ba người đứng đầu. Thứ tự đọc vẫn là 1, 2, 3; chỉ vị trí hiển thị được đổi.
export function Podium({ entries, me }: { entries: Board['entries']; me: string }) {
  return <ol className="grid grid-cols-3 items-end gap-2">{entries.slice(0, 3).map((e, i) => { const s = STEP[i]!; return <li key={e.username} className={cn('min-w-0', s.order, entries.length === 1 && 'col-start-2')}>
    <Link href={`/profile/${e.username}`} className="group grid justify-items-center gap-1.5 text-center">
      {i === 0 ? <Crown aria-hidden className="-mb-1 size-6 text-gold" /> : null}<FramedAvatar player={e} className={cn('transition-transform group-hover:-translate-y-1', s.avatar)} />
      <span className="w-full truncate text-sm font-semibold">{e.displayName}{e.username === me && <span className="text-violet-soft"> (bạn)</span>}</span><span className="font-display font-bold tabular-nums">{num(e.score)}</span>
      <span className={cn('grid w-full place-items-center rounded-t-md border-t-2 bg-gradient-to-b from-raised to-transparent font-display text-2xl font-bold', s.height, s.top, s.color)}>{e.rank}</span></Link></li>; })}</ol>;
}
