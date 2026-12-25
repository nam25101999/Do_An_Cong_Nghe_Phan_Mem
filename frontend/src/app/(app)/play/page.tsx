'use client';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, Heart, Loader2, Swords } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Failed, Icon, Loading, PageHead } from '@/components/bits';
import { useStartGame } from '@/components/start-game';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { DIFFICULTY, type Category, type Difficulty } from '@/lib/types';
import { cn } from '@/lib/utils';

function Choice({ on, children, ...props }: { on: boolean } & React.ComponentProps<'button'>) {
  return <button type="button" aria-pressed={on} {...props} className={cn('flex min-h-11 items-center gap-2.5 rounded-lg border-2 px-4 py-2 font-semibold transition-colors hover:border-input', on && 'border-primary bg-primary/20 hover:border-primary')}>{children}</button>;
}
export default function Play() {
  const [category, setCategory] = useState<string | null>(null), [difficulty, setDifficulty] = useState<Difficulty | null>(null), start = useStartGame();
  const { data, error, refetch } = useQuery({ queryKey: ['categories'], queryFn: () => api<Category[]>('/categories') });
  return <><PageHead title="Chọn cách chơi">Mọi chế độ đều cộng XP và điểm vào bảng xếp hạng.</PageHead>
    <section className="panel grid gap-6 p-5 sm:p-7"><div><h2 className="text-2xl font-bold">Chơi đơn</h2><p className="mt-1 text-muted-foreground">10 câu, có giải thích sau mỗi câu.</p></div>
      {error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <Loading rows={2} /> : <><fieldset><legend className="mb-2.5 text-sm text-muted-foreground">Chủ đề</legend><div className="flex flex-wrap gap-2"><Choice on={!category} onClick={() => setCategory(null)}>Tất cả</Choice>{data.filter(c => c.questions >= 10).map(c => <Choice key={c.slug} on={category === c.slug} onClick={() => setCategory(c.slug)}><Icon name={c.icon} className="size-4.5 text-violet-soft" />{c.name}</Choice>)}</div></fieldset>
        <fieldset><legend className="mb-2.5 text-sm text-muted-foreground">Độ khó</legend><div className="flex flex-wrap gap-2"><Choice on={!difficulty} onClick={() => setDifficulty(null)}>Tăng dần</Choice>{(Object.keys(DIFFICULTY) as Difficulty[]).map(d => <Choice key={d} on={difficulty === d} onClick={() => setDifficulty(d)}>{DIFFICULTY[d].label}</Choice>)}</div></fieldset></>}
      <Button size="lg" className="h-12 justify-self-start px-8 text-base" disabled={start.isPending || !data} onClick={() => start.mutate({ mode: 'SOLO', category, difficulty })}>{start.isPending && <Loader2 className="animate-spin" />}Bắt đầu</Button></section>
    <div className="mt-4 grid gap-4 md:grid-cols-3">
      <section className="panel flex flex-col gap-3 p-5"><Heart aria-hidden className="size-7 text-bad" /><h2 className="text-xl font-semibold">Sinh tồn</h2><p className="flex-1 text-muted-foreground">Ba mạng. Mỗi câu sai mất một mạng, câu hỏi khó dần.</p><Button variant="outline" className="self-start" disabled={start.isPending} onClick={() => start.mutate({ mode: 'ENDLESS' })}>Chơi sinh tồn</Button></section>
      <section className="panel flex flex-col gap-3 p-5"><CalendarDays aria-hidden className="size-7 text-warn" /><h2 className="text-xl font-semibold">Thử thách ngày</h2><p className="flex-1 text-muted-foreground">Một đề chung cho tất cả, mỗi người một lượt mỗi ngày.</p><Button asChild variant="outline" className="self-start"><Link href="/daily">Xem đề hôm nay</Link></Button></section>
      <section className="panel flex flex-col gap-3 p-5"><Swords aria-hidden className="size-7 text-electric" /><h2 className="text-xl font-semibold">Đấu 1v1</h2><p className="flex-1 text-muted-foreground">Đấu hạng với người ngang sức hoặc mời bạn bằng mã phòng.</p><Button asChild variant="outline" className="self-start"><Link href="/arena">Vào đấu trường</Link></Button></section>
    </div></>;
}
