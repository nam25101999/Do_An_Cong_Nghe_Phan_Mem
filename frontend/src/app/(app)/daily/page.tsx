'use client';
import Link from 'next/link';
import { Avatar, Empty, Failed, Loading, PageHead, SectionHead } from '@/components/bits';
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
    <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_1fr]"><section className="plate flex min-h-130 flex-col justify-end p-6 text-center [--c:36px] sm:p-9"><span aria-hidden className="cut absolute inset-px overflow-hidden"><span className="absolute inset-0 bottom-52"><DailyArt /></span><span className="absolute inset-0 bg-linear-to-t from-deep via-deep/90 via-40% to-transparent to-56%" /></span>
      <div className="relative"><p className="font-display text-xl font-bold text-gold">Ngày {data.day.split('-').reverse().join('/')}</p>{done ? <><p className="font-display text-8xl leading-none font-extrabold"><CountUp value={data.mine!.score} from={0} ms={800} /></p><p className="mt-2 mb-5">điểm, đúng {data.mine!.correctCount} trên {data.total} câu</p><Button asChild variant="outline" size="lg"><Link href={`/results/${data.mine!.id}`}>Xem đáp án</Link></Button></> : <><p className="title mt-1 mb-5 text-4xl">{data.mine ? 'Bạn đang chơi dở.' : 'Bạn chỉ có một lượt.'}</p><Button variant="gold" size="xl" className="h-17 w-full max-w-sm text-3xl" disabled={start.isPending} onClick={() => start.mutate({ mode: 'DAILY' })}>{data.mine ? 'Chơi tiếp' : 'Bắt đầu'}</Button></>}</div></section>
      <section><SectionHead title="Điểm cao hôm nay" />{data.top.length ? <ol className="grid gap-2">{data.top.map(t => <li key={t.username}><Link href={`/profile/${t.username}`} className={cn('panel flex items-center gap-3 p-2.5 pr-4 transition-colors hover:border-tone', t.username === me.username && 'border-neon')}><span className={cn('hex grid h-11 w-9.5 shrink-0 place-items-center font-display text-xl font-bold', t.rank > 3 ? 'bg-raised text-muted-foreground' : 'text-background', t.rank === 1 && 'bg-gold', t.rank === 2 && 'bg-[#d5ddfa]', t.rank === 3 && 'bg-[#e8ab7c]')}>{t.rank}</span><Avatar name={t.avatar} className="size-11" /><span className="min-w-0 flex-1 truncate font-semibold">{t.displayName}</span><span className="text-sm text-muted-foreground">{t.correctCount}/{data.total}</span><span className="w-16 text-right font-display text-xl font-bold tabular-nums">{num(t.score)}</span></Link></li>)}</ol> : <Empty title="Chưa có ai hoàn thành đề hôm nay" />}</section></div><section className="mt-12"><SectionHead title="Cách chơi" /><ModeInfo mode="daily" tone="text-gold" className="md:grid-cols-[2fr_1fr_1.5fr]" /></section></>;
}
