'use client';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Play as PlayIcon, RotateCcw, Shuffle, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Failed, Icon, Loading, PageHead } from '@/components/bits';
import { Modes } from '@/components/dashboard/modes';
import { useStartGame } from '@/components/start-game';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { useProfile, useUnfinished } from '@/lib/queries';
import { DIFFICULTY, MODE, num, type Category, type Difficulty } from '@/lib/types';
import { useMe } from '@/lib/use-me';
import { cn } from '@/lib/utils';

function Choice({ on, children, className, ...props }: { on: boolean } & React.ComponentProps<'button'>) {
  return <button type="button" aria-pressed={on} {...props} className={cn('rounded-lg border-2 bg-background/40 font-semibold transition-[background-color,border-color,transform] hover:border-input active:scale-[.98]', on && 'border-primary bg-primary/20 hover:border-primary', className)}>{children}</button>;
}
export default function Play() {
  const me = useMe().data!, [category, setCategory] = useState<string | null>(null), [difficulty, setDifficulty] = useState<Difficulty | null>(null), start = useStartGame(), game = useUnfinished().data?.game, profile = useProfile(me.username, true).data;
  const { data, error, refetch } = useQuery({ queryKey: ['categories'], queryFn: () => api<Category[]>('/categories') });
  return <><PageHead title="Chọn cách chơi">Mọi chế độ dưới đây đều cộng XP. Đúng liên tiếp và trả lời nhanh thì nhiều điểm hơn.</PageHead>
    {game && <section className="mb-5 flex flex-wrap items-center gap-4 rounded-lg border border-electric/50 bg-electric/10 p-4"><RotateCcw aria-hidden className="size-6 text-electric" /><div className="min-w-52 flex-1"><h2 className="font-semibold">Bạn còn một ván đang dở</h2><p className="text-sm text-muted-foreground">{MODE[game.mode]}, câu {game.index + 1}, {num(game.score)} điểm. {game.mode === 'SOLO' ? 'Bắt đầu ván khác thì ván này không được tính điểm.' : 'Bắt đầu ván khác thì ván này được chốt với số điểm hiện có.'}</p></div><Button asChild><Link href={`/game/${game.id}`}>Chơi tiếp</Link></Button></section>}
    <section className="panel mb-10 grid gap-7 p-5 sm:p-8"><div><h2 className="text-2xl font-bold">Chơi đơn</h2><p className="mt-1 text-muted-foreground">10 câu, có giải thích sau mỗi câu.</p></div>
      {error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <Loading rows={2} /> : <><fieldset><legend className="mb-3 font-semibold">Chủ đề</legend><div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 lg:grid-cols-7">
          <Choice on={!category} onClick={() => setCategory(null)} className="grid min-h-24 content-center justify-items-center gap-2 p-3"><Shuffle aria-hidden className="size-6 text-gold" />Trộn tất cả</Choice>{data.filter(c => c.questions >= 10).map(c => <Choice key={c.slug} on={category === c.slug} onClick={() => setCategory(c.slug)} className="grid min-h-24 content-center justify-items-center gap-2 p-3"><Icon name={c.icon} className="size-6 text-violet-soft" />{c.name}</Choice>)}</div></fieldset>
        <fieldset><legend className="mb-3 font-semibold">Độ khó</legend><div className="flex flex-wrap gap-2.5"><Choice on={!difficulty} onClick={() => setDifficulty(null)} className="flex min-h-11 items-center gap-2 px-4"><TrendingUp aria-hidden className="size-4 text-gold" />Tăng dần</Choice>{(Object.keys(DIFFICULTY) as Difficulty[]).map(d => <Choice key={d} on={difficulty === d} onClick={() => setDifficulty(d)} className={cn('min-h-11 px-4', DIFFICULTY[d].className.split(' ')[0])}>{DIFFICULTY[d].label}</Choice>)}</div></fieldset></>}
      <Button size="lg" className="h-13 justify-self-start px-9 text-base max-sm:w-full" disabled={start.isPending || !data} onClick={() => start.mutate({ mode: 'SOLO', category, difficulty })}>{start.isPending ? <Loader2 className="animate-spin" /> : <PlayIcon className="fill-current" />}Bắt đầu</Button></section>
    <Modes me={me} profile={profile} /></>;
}
