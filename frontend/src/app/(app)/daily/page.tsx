'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Avatar, Empty, Failed, Loading, PageHead } from '@/components/bits';
import { useStartGame } from '@/components/start-game';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { num, type Daily } from '@/lib/types';
import { useMe } from '@/lib/use-me';
import { cn } from '@/lib/utils';

function NextIn({ at, onEnd }: { at: string; onEnd: () => void }) {
  const [now, setNow] = useState(() => Date.now()), left = Math.max(0, Date.parse(at) - now), minutes = Math.ceil(left / 60_000);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 10_000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!left) onEnd(); }, [left, onEnd]);
  return <>Đề mới sau {Math.floor(minutes / 60)} giờ {minutes % 60} phút</>;
}
export default function DailyPage() {
  const me = useMe().data!, start = useStartGame(), { data, error, refetch } = useQuery({ queryKey: ['daily'], queryFn: () => api<Daily>('/daily'), staleTime: 0 });
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return <Loading />;
  const done = data.mine?.status === 'FINISHED';
  return <><PageHead title="Thử thách hôm nay" action={<p className="text-sm text-muted-foreground"><NextIn at={data.nextAt} onEnd={refetch} /></p>}>{data.total} câu từ dễ đến khó, giống nhau cho mọi người. Đồng hồ vẫn chạy khi bạn rời trang.</PageHead>
    <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]"><section className="panel h-fit p-6"><p className="text-muted-foreground">Ngày {data.day.split('-').reverse().join('/')}</p>{done ? <><p className="mt-3 font-display text-5xl font-bold">{num(data.mine!.score)}</p><p className="mt-1 mb-5">Đúng {data.mine!.correctCount} trên {data.total} câu</p><Button asChild variant="outline"><Link href={`/results/${data.mine!.id}`}>Xem đáp án</Link></Button></> : <><p className="mt-3 mb-5 text-lg">{data.mine ? 'Bạn đang chơi dở.' : 'Bạn chỉ có một lượt.'}</p><Button size="lg" disabled={start.isPending} onClick={() => start.mutate({ mode: 'DAILY' })}>{data.mine ? 'Chơi tiếp' : 'Bắt đầu'}</Button></>}</section>
      <section><h2 className="mb-3 text-xl font-semibold">Điểm cao hôm nay</h2>{data.top.length ? <ol className="panel divide-y">{data.top.map(t => <li key={t.username}><Link href={`/profile/${t.username}`} className={cn('flex items-center gap-3 p-3 hover:bg-raised', t.username === me.username && 'bg-primary/15')}><span className="w-6 text-center font-display font-bold text-muted-foreground">{t.rank}</span><Avatar name={t.avatar} className="size-9" /><span className="min-w-0 flex-1 truncate font-semibold">{t.displayName}</span><span className="text-sm text-muted-foreground">{t.correctCount}/{data.total}</span><span className="w-16 text-right font-display font-bold tabular-nums">{num(t.score)}</span></Link></li>)}</ol> : <Empty title="Chưa có ai hoàn thành đề hôm nay" />}</section></div></>;
}
