'use client';
import { Heart, Loader2, Play, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { DifficultyTag, PageHead } from '@/components/bits';
import { CountUp } from '@/components/count-up';
import { ModeInfo } from '@/components/mode-info';
import { m } from '@/components/motion';
import { useStartGame } from '@/components/start-game';
import { Button } from '@/components/ui/button';
import { ENDLESS_STEPS } from '@/lib/modes';
import { useProfile, useUnfinished } from '@/lib/queries';
import { num } from '@/lib/types';
import { useMe } from '@/lib/use-me';
import { cn } from '@/lib/utils';

export default function EndlessPage() {
  const me = useMe().data!, best = useProfile(me.username, true).data?.stats.bestEndless ?? null, run = useUnfinished().data?.game, start = useStartGame(), open = run?.mode === 'ENDLESS' ? run : null;
  return <><PageHead title="Sinh tồn">Trụ được bao nhiêu câu với ba mạng?</PageHead>
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <section className="notch relative grid content-center gap-6 overflow-hidden bg-linear-to-br from-[#7c1742] via-[#3f1650] to-card p-7 [--n:22px] sm:p-10">
        <div role="img" aria-label="Ba mạng" className="flex gap-3">{[0, 1, 2].map(i => <m.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: i * 0.1 }}><Heart className={cn('size-12 text-[#ff8fa5] sm:size-14', !open || i < open.lives ? 'fill-bad' : 'opacity-50')} /></m.span>)}</div>
        <div><p className="text-white/85">Kỷ lục của bạn</p><p className="font-display text-6xl font-bold sm:text-7xl">{best === null ? '–' : <CountUp value={best} from={0} ms={700} />}</p><p className="text-white/85">câu đúng trong một ván</p></div>
        {open ? <div className="flex flex-wrap items-center gap-4"><Button asChild size="lg" className="h-13 bg-none bg-white px-8 text-base text-[#5a1236]"><Link href={`/game/${open.id}`}><RotateCcw />Chơi tiếp</Link></Button><p>Đang ở câu {open.index + 1}, {num(open.score)} điểm.</p></div>
          : <Button size="lg" disabled={start.isPending} onClick={() => start.mutate({ mode: 'ENDLESS' })} className="h-13 justify-self-start bg-none bg-white px-9 text-base text-[#5a1236]">{start.isPending ? <Loader2 className="animate-spin" /> : <Play className="fill-current" />}Bắt đầu sinh tồn</Button>}
        {run?.mode === 'SOLO' && <p className="text-sm text-white/85">Bạn đang dở một ván chơi đơn. Bắt đầu sinh tồn thì ván đó không được tính điểm.</p>}</section>
      <section className="panel p-6"><h2 className="mb-5 text-xl font-bold">Càng xa càng khó</h2><ol className="grid gap-0">{ENDLESS_STEPS.map((s, i) => { const reached = best !== null && best >= s.from; return <li key={s.from} className="relative flex items-center gap-4 pb-6 last:pb-0">{i < ENDLESS_STEPS.length - 1 && <span aria-hidden className={cn('absolute top-8 left-4 h-full w-0.5 -translate-x-1/2', reached ? 'bg-bad/60' : 'bg-border')} />}<span aria-hidden className={cn('relative grid size-8 shrink-0 place-items-center rounded-full border-2 bg-card font-display text-sm font-bold', reached ? 'border-bad text-bad' : 'border-input text-muted-foreground')}>{i + 1}</span><span className="flex-1">{s.to ? `Câu ${s.from} đến ${s.to}` : `Từ câu ${s.from}`}</span><DifficultyTag value={s.level} /></li>; })}</ol></section>
      <section className="panel p-6 lg:col-span-2"><ModeInfo mode="endless" tone="text-bad" className="md:grid-cols-[2fr_1fr_1.5fr]" /></section></div></>;
}
