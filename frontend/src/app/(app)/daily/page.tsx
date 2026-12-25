'use client';
import Link from 'next/link';
import { Avatar, Empty, Failed, Loading, PageHead } from '@/components/bits';
import { ModeInfo } from '@/components/mode-info';
import { Countdown } from '@/components/countdown';
import { DailyArt } from '@/components/mode-art';
import { CountUp } from '@/components/count-up';
import { useStartGame } from '@/components/start-game';
import { Button } from '@/components/ui/button';
import { useDaily } from '@/lib/queries';
import { num } from '@/lib/types';
import { useMe } from '@/lib/use-me';
import { cn } from '@/lib/utils';

export default function DailyPage() {
  const me = useMe().data!, start = useStartGame(), { data, error, refetch } = useDaily();
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return <Loading />;
  const done = data.mine?.status === 'FINISHED';
  return <><PageHead title="Thử thách hôm nay" action={<Countdown at={data.nextAt} label="Đề mới sau" onEnd={refetch} />}>{data.total} câu từ dễ đến khó, giống nhau cho mọi người. Đồng hồ vẫn chạy khi bạn rời trang.</PageHead>
    <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]"><section className="panel h-fit border-gold/35 p-6 sm:p-8"><div className="mb-5 rounded-lg bg-background/45 py-4"><DailyArt /></div><p className="text-muted-foreground">Ngày {data.day.split('-').reverse().join('/')}</p>{done ? <><p className="mt-2 font-display text-6xl font-bold text-gold"><CountUp value={data.mine!.score} from={0} ms={800} /></p><p className="mt-1 mb-5">Đúng {data.mine!.correctCount} trên {data.total} câu</p><Button asChild variant="outline"><Link href={`/results/${data.mine!.id}`}>Xem đáp án</Link></Button></> : <><p className="mt-3 mb-5 text-lg">{data.mine ? 'Bạn đang chơi dở.' : 'Bạn chỉ có một lượt.'}</p><Button size="lg" className="w-full bg-none bg-gold text-background shadow-none" disabled={start.isPending} onClick={() => start.mutate({ mode: 'DAILY' })}>{data.mine ? 'Chơi tiếp' : 'Bắt đầu'}</Button></>}</section>
      <section><h2 className="mb-3 text-xl font-semibold">Điểm cao hôm nay</h2>{data.top.length ? <ol className="panel divide-y">{data.top.map(t => <li key={t.username}><Link href={`/profile/${t.username}`} className={cn('flex items-center gap-3 p-3 hover:bg-raised', t.username === me.username && 'bg-primary/15')}><span className="w-6 text-center font-display font-bold text-muted-foreground">{t.rank}</span><Avatar name={t.avatar} className="size-9" /><span className="min-w-0 flex-1 truncate font-semibold">{t.displayName}</span><span className="text-sm text-muted-foreground">{t.correctCount}/{data.total}</span><span className="w-16 text-right font-display font-bold tabular-nums">{num(t.score)}</span></Link></li>)}</ol> : <Empty title="Chưa có ai hoàn thành đề hôm nay" />}</section></div><section className="panel mt-6 p-6"><ModeInfo mode="daily" tone="text-gold" className="md:grid-cols-[2fr_1fr_1.5fr]" /></section></>;
}
