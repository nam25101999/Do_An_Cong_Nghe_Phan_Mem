'use client';
import { ArrowRight, Loader2, Play, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { PuzzleArt } from '../mode-art';
import { useStartGame } from '../start-game';
import { Button } from '../ui/button';
import { useUnfinished } from '@/lib/queries';
import { MODE, num } from '@/lib/types';

export function Hero() {
  const start = useStartGame(), game = useUnfinished().data?.game;
  return <section className="notch relative h-full flex min-h-72 flex-col justify-center overflow-hidden bg-linear-to-br from-primary via-[#5a35d8] to-[#1f4fc4] p-6 [--n:22px] sm:p-10">
    <PuzzleArt className="absolute top-1/2 right-8 -translate-y-1/2 max-sm:hidden lg:right-6 xl:right-14" />
    <div className="relative max-w-sm"><h2 className="text-4xl leading-tight font-bold sm:text-5xl">{game ? 'Bạn còn một ván đang dở' : 'Sẵn sàng đấu trí?'}</h2>
      <p className="mt-3 text-white/90">{game ? `${MODE[game.mode]}, câu ${game.index + 1}${game.total ? ` trên ${game.total}` : ''}, ${num(game.score)} điểm.` : '10 câu từ dễ đến khó, trộn đủ sáu chủ đề. Đúng liên tiếp và trả lời nhanh để nhân điểm.'}</p>
      <div className="mt-6 flex flex-wrap gap-3">{game ? <Button asChild size="lg" className="h-13 bg-none bg-white px-7 text-base text-[#3b1590] shadow-lift"><Link href={`/game/${game.id}`}><RotateCcw />Chơi tiếp</Link></Button>
        : <Button size="lg" className="h-13 bg-none bg-white px-7 text-base text-[#3b1590] shadow-lift" disabled={start.isPending} onClick={() => start.mutate({ mode: 'SOLO' })}>{start.isPending ? <Loader2 className="animate-spin" /> : <Play className="fill-current" />}Chơi ngay</Button>}
        <Button asChild size="lg" variant="ghost" className="h-13 border border-white/35 px-6 text-base hover:bg-white/15!"><Link href="/play">Chọn chủ đề<ArrowRight /></Link></Button></div></div></section>;
}
