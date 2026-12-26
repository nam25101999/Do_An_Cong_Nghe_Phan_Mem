'use client';
import { Heart, Loader2, Play, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { DifficultyTag, PageHead, SectionHead } from '@/components/bits';
import { EndlessArt } from '@/components/mode-art';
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
    <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <section className="plate grid min-h-110 content-center gap-6 p-7 [--c:38px] sm:p-11"><span aria-hidden className="cut absolute inset-px overflow-hidden"><span className="absolute inset-y-0 right-0 w-3/5 max-sm:-right-1/4 max-sm:w-full max-sm:opacity-40"><EndlessArt /></span><span className="absolute inset-0 bg-linear-to-r from-deep from-22% via-deep/65 via-50% to-transparent" /></span>
        <div role="img" aria-label="Ba mạng" className="relative flex gap-3">{[0, 1, 2].map(i => <m.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: i * 0.1 }}><Heart className={cn('size-10 text-[#ff8fa5] sm:size-12', !open || i < open.lives ? 'fill-bad drop-shadow-[0_0_10px_var(--bad)]' : 'opacity-50')} /></m.span>)}</div>
        <div className="relative"><p>Kỷ lục của bạn</p><p className="font-display text-8xl leading-none font-extrabold sm:text-9xl">{best === null ? '–' : <CountUp value={best} from={0} ms={700} />}</p><p className="mt-1 text-muted-foreground">câu đúng trong một ván</p></div>
        {open ? <div className="relative flex flex-wrap items-center gap-4"><Button asChild variant="cta" size="xl"><Link href={`/game/${open.id}`}><RotateCcw />Chơi tiếp</Link></Button><p>Đang ở câu {open.index + 1}, {num(open.score)} điểm.</p></div>
          : <Button variant="cta" size="xl" disabled={start.isPending} onClick={() => start.mutate({ mode: 'ENDLESS' })} className="justify-self-start max-sm:w-full sm:text-2xl">{start.isPending ? <Loader2 className="animate-spin" /> : <Play className="fill-current" />}Bắt đầu sinh tồn</Button>}
        {run?.mode === 'SOLO' && <p className="relative max-w-xs text-sm text-muted-foreground">Bạn đang dở một ván chơi đơn. Bắt đầu sinh tồn thì ván đó không được tính điểm.</p>}</section>
      <section className="panel p-6 sm:p-7"><h2 className="title mb-6 text-3xl">Càng xa càng khó</h2><ol className="grid gap-0">{ENDLESS_STEPS.map((s, i) => { const reached = best !== null && best >= s.from; return <li key={s.from} className="relative flex items-center gap-4 pb-8 last:pb-0">{i < ENDLESS_STEPS.length - 1 && <span aria-hidden className={cn('absolute top-10 left-5.5 h-full w-1 -translate-x-1/2', reached ? 'bg-bad/60' : 'bg-raised')} />}<span aria-hidden className={cn('hex relative grid h-13 w-11 shrink-0 place-items-center font-display text-2xl font-bold', reached ? 'bg-linear-to-b from-[#e23a5e] to-[#8a1233] text-white' : 'bg-raised text-muted-foreground')}>{i + 1}</span><span className="flex-1 font-semibold">{s.to ? `Câu ${s.from} đến ${s.to}` : `Từ câu ${s.from}`}</span><DifficultyTag value={s.level} /></li>; })}</ol></section>
      <section className="mt-6 lg:col-span-2"><SectionHead title="Cách chơi" /><ModeInfo mode="endless" tone="text-bad" className="md:grid-cols-[2fr_1fr_1.5fr]" /></section></div></>;
}
