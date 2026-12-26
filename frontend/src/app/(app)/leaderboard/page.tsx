'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { Avatar, Empty, Failed, Loading, PageHead } from '@/components/bits';
import { Podium } from '@/components/podium';
import { RankBadge } from '@/components/rank-badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '@/lib/api';
import { num, seasonName, timeLeft, type Board, type Season } from '@/lib/types';
import { useMe } from '@/lib/use-me';
import { cn } from '@/lib/utils';

const PERIODS = ['week', 'season', 'all', 'rating'];
function Boards() {
  const me = useMe().data!, params = useSearchParams(), asked = params.get('tab') ?? '', [friends, setFriends] = useState(params.get('ban-be') === '1'), [period, setPeriod] = useState(PERIODS.includes(asked) ? asked : 'week'), { data, error, refetch } = useQuery({ queryKey: ['board', period, friends], queryFn: () => api<Board>(`/leaderboard?period=${period}${friends ? '&friends=1' : ''}`), placeholderData: keepPreviousData, staleTime: 5000 });
  const season = useQuery({ queryKey: ['season'], queryFn: () => api<Season>('/season') }).data, seasonal = period === 'season' || period === 'rating';
  return <Tabs value={period} onValueChange={setPeriod} className="gap-0"><PageHead title="Bảng xếp hạng" action={<div className="max-w-full overflow-x-auto overflow-y-hidden"><TabsList><TabsTrigger value="week">Tuần này</TabsTrigger><TabsTrigger value="season">Mùa này</TabsTrigger><TabsTrigger value="all">Toàn cầu</TabsTrigger><TabsTrigger value="rating">Điểm hạng</TabsTrigger></TabsList></div>}>{period === 'rating' ? 'Điểm hạng thay đổi theo kết quả đấu 1v1.' : period === 'season' ? 'Tổng điểm trong mùa, mỗi tháng là một mùa mới.' : period === 'week' ? 'Tổng điểm từ thứ Hai, đặt lại mỗi tuần.' : 'Tổng điểm của mọi ván từ trước đến nay.'}</PageHead>
    <div role="group" aria-label="Phạm vi xếp hạng" className="mb-5 flex gap-2">{([[false, 'Mọi người'], [true, 'Bạn bè']] as const).map(([v, label]) => <Button key={label} size="sm" variant={friends === v ? 'default' : 'outline'} aria-pressed={friends === v} onClick={() => setFriends(v)}>{label}</Button>)}</div>
    <TabsContent value={period}>
    {seasonal && season && <details className="panel mb-4 p-4"><summary className="cursor-pointer"><strong>{seasonName(season.key)}</strong><span className="text-muted-foreground"> còn {timeLeft(season.endsAt)}. Xem phần thưởng</span></summary><p className="mt-3 text-sm text-muted-foreground">Ai đấu hạng ít nhất một trận trong mùa đều có thưởng theo hạng lúc kết thúc. Sang mùa mới, điểm hạng co một nửa về mốc 1.000.</p><ul className="mt-3 flex flex-wrap gap-2">{season.rewards.map(r => <li key={r.tier} className="flex items-center gap-2 rounded-md bg-raised px-3 py-1.5 text-sm"><RankBadge tier={r.tier} className="size-6" />{r.tier} <strong className="text-violet-soft">{r.xp} XP</strong></li>)}</ul>{season.past.length > 0 && <ul className="mt-4 grid gap-1 border-t pt-3 text-sm">{season.past.map(p => <li key={p.key}>{seasonName(p.key)}: thứ {num(p.rank)}, hạng {p.tier} với {num(p.rating)} điểm</li>)}</ul>}</details>}
    {data?.me && <p className="plate mb-5 px-5 py-3.5 [--c:12px] [--tone:var(--neon)]">Bạn đang đứng thứ <strong className="font-display text-2xl">{num(data.me.rank)}</strong> với <strong className="font-display text-2xl">{num(data.me.score)}</strong> điểm.</p>}
    {error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <Loading rows={6} /> : !data.entries.length ? <Empty title={friends ? 'Bạn và bạn bè chưa có điểm trên bảng này' : 'Chưa có ai trên bảng này'}><Button asChild><Link href={period === 'rating' ? '/arena' : '/play'}>Chơi để ghi tên đầu tiên</Link></Button></Empty>
      : <div className="grid gap-5"><section aria-label="Ba người dẫn đầu" className="plate px-3 pt-8 pb-1 [--c:40px] sm:px-10 sm:pt-12"><Podium wide entries={data.entries} me={me.username} /></section>{data.entries.length > 3 && <ol start={4} className="grid gap-2">{data.entries.slice(3).map(e => <li key={e.username}><Link href={`/profile/${e.username}`} className={cn('panel flex items-center gap-3 p-2.5 transition-colors hover:border-tone sm:gap-5 sm:px-5', e.username === me.username && 'border-neon')}><span className="w-8 text-center font-display text-2xl font-bold text-muted-foreground">{e.rank}</span><Avatar name={e.avatar} className="size-12" /><div className="min-w-0 flex-1"><p className="truncate font-semibold">{e.displayName}</p><p className="text-sm text-muted-foreground">Cấp {e.level}, hạng {e.tier}</p></div><RankBadge tier={e.tier} className="size-10 max-sm:hidden" /><span className="font-display text-2xl font-bold tabular-nums">{num(e.score)}</span></Link></li>)}</ol>}</div>}</TabsContent></Tabs>;
}
export default function Leaderboard() { return <Suspense fallback={<Loading rows={6} />}><Boards /></Suspense>; }
