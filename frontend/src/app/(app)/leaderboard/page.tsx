'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Crown } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Avatar, Empty, Failed, Loading, PageHead } from '@/components/bits';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/lib/api';
import { num, seasonName, timeLeft, type Board, type Season } from '@/lib/types';
import { useMe } from '@/lib/use-me';
import { cn } from '@/lib/utils';

const MEDAL = ['text-warn', 'text-[#cdd5f5]', 'text-[#e0965f]'];
export default function Leaderboard() {
  const me = useMe().data!, [period, setPeriod] = useState('week'), { data, error, refetch } = useQuery({ queryKey: ['board', period], queryFn: () => api<Board>(`/leaderboard?period=${period}`), placeholderData: keepPreviousData, staleTime: 5000 });
  const season = useQuery({ queryKey: ['season'], queryFn: () => api<Season>('/season') }).data, seasonal = period === 'season' || period === 'rating';
  return <><PageHead title="Bảng xếp hạng" action={<Tabs value={period} onValueChange={setPeriod}><TabsList><TabsTrigger value="week">Tuần này</TabsTrigger><TabsTrigger value="season">Mùa này</TabsTrigger><TabsTrigger value="all">Toàn cầu</TabsTrigger><TabsTrigger value="rating">Điểm hạng</TabsTrigger></TabsList></Tabs>}>{period === 'rating' ? 'Điểm hạng thay đổi theo kết quả đấu 1v1.' : period === 'season' ? 'Tổng điểm trong mùa, mỗi tháng là một mùa mới.' : period === 'week' ? 'Tổng điểm từ thứ Hai, đặt lại mỗi tuần.' : 'Tổng điểm của mọi ván từ trước đến nay.'}</PageHead>
    {seasonal && season && <details className="panel mb-4 p-4"><summary className="cursor-pointer"><strong>{seasonName(season.key)}</strong><span className="text-muted-foreground"> còn {timeLeft(season.endsAt)}. Xem phần thưởng</span></summary><p className="mt-3 text-sm text-muted-foreground">Ai đấu hạng ít nhất một trận trong mùa đều có thưởng theo hạng lúc kết thúc. Sang mùa mới, điểm hạng co một nửa về mốc 1.000.</p><ul className="mt-3 flex flex-wrap gap-2">{season.rewards.map(r => <li key={r.tier} className="rounded-md bg-raised px-3 py-1.5 text-sm">{r.tier} <strong className="text-violet-soft">{r.xp} XP</strong></li>)}</ul>{season.past.length > 0 && <ul className="mt-4 grid gap-1 border-t pt-3 text-sm">{season.past.map(p => <li key={p.key}>{seasonName(p.key)}: thứ {num(p.rank)}, hạng {p.tier} với {num(p.rating)} điểm</li>)}</ul>}</details>}
    {data?.me && <p className="mb-4 rounded-lg border border-primary/50 bg-primary/15 p-4">Bạn đang đứng thứ <strong className="font-display text-xl">{num(data.me.rank)}</strong> với <strong className="font-display text-xl">{num(data.me.score)}</strong> điểm.</p>}
    {error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <Loading rows={6} /> : !data.entries.length ? <Empty title="Chưa có ai trên bảng này"><Button asChild><Link href={period === 'rating' ? '/arena' : '/play'}>Chơi để ghi tên đầu tiên</Link></Button></Empty>
      : <ol className="panel divide-y">{data.entries.map(e => <li key={e.username}><Link href={`/profile/${e.username}`} className={cn('flex items-center gap-3 p-3 hover:bg-raised sm:px-5', e.username === me.username && 'bg-primary/15')}><span className={cn('grid w-8 place-items-center font-display text-lg font-bold text-muted-foreground', MEDAL[e.rank - 1])}>{e.rank === 1 ? <><Crown aria-hidden className="size-6" /><span className="sr-only">1</span></> : e.rank}</span><Avatar name={e.avatar} /><div className="min-w-0 flex-1"><p className="truncate font-semibold">{e.displayName}</p><p className="text-sm text-muted-foreground">Cấp {e.level}, hạng {e.tier}</p></div><span className="font-display text-lg font-bold tabular-nums">{num(e.score)}</span></Link></li>)}</ol>}</>;
}
