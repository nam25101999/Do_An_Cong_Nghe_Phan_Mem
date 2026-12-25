'use client';
import { Check, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { Failed } from '../bits';
import { Countdown } from '../countdown';
import { DailyArt } from '../mode-art';
import { useStartGame } from '../start-game';
import { Button } from '../ui/button';
import { Skeleton } from '../ui/skeleton';
import { useDaily } from '@/lib/queries';
import { num } from '@/lib/types';

export function DailyCard() {
  const { data: d, error, refetch } = useDaily(), start = useStartGame(), done = d?.mine?.status === 'FINISHED';
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!d) return <Skeleton className="min-h-72" />;
  return <section className="panel relative flex flex-col gap-4 border-gold/35 p-6"><div className="flex items-start justify-between gap-3"><div><h2 className="text-2xl font-bold">Thử thách hôm nay</h2><p className="mt-1 text-sm text-muted-foreground">Ngày {d.day.split('-').reverse().join('/')}</p></div><div className="-mt-1 w-28 shrink-0"><DailyArt /></div></div>
    {done ? <p className="flex items-center gap-3"><span className="grid size-10 shrink-0 animate-pop place-items-center rounded-full bg-good text-background"><Check aria-hidden /></span><span><strong className="font-display text-2xl">{num(d.mine!.score)} điểm</strong><span className="block text-sm text-muted-foreground">Đã xong, đúng {d.mine!.correctCount} trên {d.total} câu</span></span></p>
      : <p>{d.total} câu chung cho mọi người, mỗi người một lượt. {d.mine ? <strong className="text-gold">Bạn đang chơi dở.</strong> : d.players ? `${num(d.players)} người đã xong.` : 'Hãy là người đầu tiên hoàn thành.'}</p>}
    <p className="text-sm text-muted-foreground">Điểm được cộng vào bảng xếp hạng, XP bằng một phần mười số điểm cộng thêm 20.</p>
    <div className="mt-auto flex flex-wrap items-center justify-between gap-3">{done ? <Button asChild variant="outline"><Link href="/daily">Xem bảng điểm</Link></Button> : <Button className="bg-none bg-gold text-background shadow-none" disabled={start.isPending} onClick={() => start.mutate({ mode: 'DAILY' })}>{start.isPending && <Loader2 className="animate-spin" />}{d.mine ? 'Chơi tiếp' : 'Nhận thử thách'}</Button>}<Countdown at={d.nextAt} label="Đề mới sau" onEnd={refetch} /></div></section>;
}
