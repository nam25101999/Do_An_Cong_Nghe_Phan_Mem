'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Crown } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Avatar, Empty, Failed, Loading, PageHead } from '@/components/bits';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/lib/api';
import { num, type Board } from '@/lib/types';
import { useMe } from '@/lib/use-me';
import { cn } from '@/lib/utils';

const MEDAL = ['text-warn', 'text-[#cdd5f5]', 'text-[#e0965f]'];
export default function Leaderboard() {
  const me = useMe().data!, [period, setPeriod] = useState('week'), { data, error, refetch } = useQuery({ queryKey: ['board', period], queryFn: () => api<Board>(`/leaderboard?period=${period}`), placeholderData: keepPreviousData, staleTime: 5000 });
  return <><PageHead title="Bảng xếp hạng" action={<Tabs value={period} onValueChange={setPeriod}><TabsList><TabsTrigger value="week">Tuần này</TabsTrigger><TabsTrigger value="all">Toàn cầu</TabsTrigger><TabsTrigger value="rating">Điểm hạng</TabsTrigger></TabsList></Tabs>}>{period === 'rating' ? 'Điểm hạng thay đổi theo kết quả đấu 1v1.' : period === 'week' ? 'Tổng điểm từ thứ Hai, đặt lại mỗi tuần.' : 'Tổng điểm của mọi ván từ trước đến nay.'}</PageHead>
    {data?.me && <p className="mb-4 rounded-lg border border-primary/50 bg-primary/15 p-4">Bạn đang đứng thứ <strong className="font-display text-xl">{num(data.me.rank)}</strong> với <strong className="font-display text-xl">{num(data.me.score)}</strong> điểm.</p>}
    {error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <Loading rows={6} /> : !data.entries.length ? <Empty title="Chưa có ai trên bảng này"><Button asChild><Link href={period === 'rating' ? '/arena' : '/play'}>Chơi để ghi tên đầu tiên</Link></Button></Empty>
      : <ol className="panel divide-y">{data.entries.map(e => <li key={e.username}><Link href={`/profile/${e.username}`} className={cn('flex items-center gap-3 p-3 hover:bg-raised sm:px-5', e.username === me.username && 'bg-primary/15')}><span className={cn('grid w-8 place-items-center font-display text-lg font-bold text-muted-foreground', MEDAL[e.rank - 1])}>{e.rank === 1 ? <><Crown aria-hidden className="size-6" /><span className="sr-only">1</span></> : e.rank}</span><Avatar name={e.avatar} /><div className="min-w-0 flex-1"><p className="truncate font-semibold">{e.displayName}</p><p className="text-sm text-muted-foreground">Cấp {e.level}, hạng {e.tier}</p></div><span className="font-display text-lg font-bold tabular-nums">{num(e.score)}</span></Link></li>)}</ol>}</>;
}
