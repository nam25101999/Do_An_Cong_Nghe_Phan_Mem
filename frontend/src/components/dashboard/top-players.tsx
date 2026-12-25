'use client';
import Link from 'next/link';
import { Avatar, Empty, Failed } from '../bits';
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
  return <section className="panel flex flex-col p-6"><div className="mb-5 flex items-baseline justify-between gap-3"><div><h2 className="text-xl font-bold">Dẫn đầu tuần này</h2><p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground"><span aria-hidden className="size-2 animate-breathe rounded-full bg-good" />Tự cập nhật mỗi 15 giây</p></div><Link href="/leaderboard" className="text-sm font-semibold text-violet-soft underline-offset-4 hover:underline">Xem tất cả</Link></div>
    {!data.entries.length ? <Empty title="Tuần mới, bảng còn trống"><Button asChild size="sm"><Link href="/play">Ghi tên đầu tiên</Link></Button></Empty> : <><Podium entries={data.entries} me={me} />
      <ol start={4} className="mt-3 grid gap-1">{data.entries.slice(3, 5).map(e => <li key={e.username}><Link href={`/profile/${e.username}`} className={cn('flex items-center gap-3 rounded-md p-2 transition-colors hover:bg-raised', e.username === me && 'bg-primary/20')}><span className="w-5 text-center font-display font-bold text-muted-foreground">{e.rank}</span><Avatar name={e.avatar} className="size-8 text-base" /><span className="min-w-0 flex-1 truncate text-sm font-semibold">{e.displayName}</span><span className="font-display font-bold tabular-nums">{num(e.score)}</span></Link></li>)}</ol>
      <p className="mt-auto border-t pt-4 text-sm text-muted-foreground">{data.me ? <>Bạn đứng thứ <strong className="text-foreground">{num(data.me.rank)}</strong> với <strong className="text-foreground">{num(data.me.score)}</strong> điểm.</> : 'Bạn chưa có điểm tuần này.'}</p></>}</section>;
}
