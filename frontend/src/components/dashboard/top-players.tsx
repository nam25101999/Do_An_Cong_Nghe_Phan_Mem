'use client';
import Link from 'next/link';
import { Avatar, Empty, Failed, SectionHead } from '../bits';
import { Podium } from '../podium';
import { Button } from '../ui/button';
import { Skeleton } from '../ui/skeleton';
import { useBoard } from '@/lib/queries';
import { num } from '@/lib/types';
import { cn } from '@/lib/utils';

export function TopPlayers({ me }: { me: string }) {
  const { data, error, refetch } = useBoard('week', 15_000);
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return <Skeleton className="min-h-96" />;
  return <section className="[--tone:var(--gold)]"><SectionHead title="Dẫn đầu tuần" href="/leaderboard" link="Bảng đầy đủ" /><div className="plate px-5 pt-8 pb-5 [--c:28px] sm:px-7">
    {!data.entries.length ? <Empty title="Tuần mới, bảng còn trống"><Button asChild size="sm"><Link href="/play">Ghi tên đầu tiên</Link></Button></Empty> : <><Podium entries={data.entries} me={me} />
      <ol start={4} className="mt-3 grid gap-1">{data.entries.slice(3, 6).map(e => <li key={e.username}><Link href={`/profile/${e.username}`} className={cn('flex items-center gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-raised', e.username === me && 'bg-primary/20')}><span className="w-6 text-center font-display text-lg font-bold text-muted-foreground">{e.rank}</span><Avatar name={e.avatar} className="size-9" /><span className="min-w-0 flex-1 truncate text-sm font-semibold">{e.displayName}</span><span className="font-display text-lg font-bold tabular-nums">{num(e.score)}</span></Link></li>)}</ol>
      <p className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-sm text-muted-foreground"><span>{data.me ? <>Bạn đứng thứ <strong className="text-foreground">{num(data.me.rank)}</strong> với <strong className="text-foreground">{num(data.me.score)}</strong> điểm.</> : 'Bạn chưa có điểm tuần này.'}</span><span className="flex items-center gap-1.5 text-xs"><span aria-hidden className="size-2 animate-breathe rounded-full bg-good" />Cập nhật mỗi 15 giây</span></p></>}</div></section>;
}
