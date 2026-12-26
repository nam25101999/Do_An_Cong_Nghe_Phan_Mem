'use client';
import { ArrowRight, Loader2, Play, RotateCcw } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { PracticeArt, Puzzles } from '../mode-art';
import { useStartGame } from '../start-game';
import { Button } from '../ui/button';
import { useUnfinished } from '@/lib/queries';
import { MODE, num } from '@/lib/types';
import { cn } from '@/lib/utils';

const BrainCore = dynamic(() => import('../brain-core'), { ssr: false });
// Vòng nét đứt nằm nghiêng: xoay cả hình tròn đã bóp dẹt nên trình duyệt chỉ dịch chuyển lớp có sẵn, không vẽ lại từng khung hình.
const Ring = ({ className, squash, tilt = 0, color, width, dash, time }: { className: string; squash: number; tilt?: number; color: string; width: number; dash: string; time: number }) => <div className={cn('absolute -z-10 aspect-square -translate-1/2', className)}><div className="size-full overflow-clip" style={{ transform: `rotate(${tilt}deg) scaleY(${squash})` }}><svg viewBox="0 0 200 200" className="size-full animate-spin-slow will-change-transform" style={{ animationDuration: `${time}s` }}><circle cx="100" cy="100" r="98.5" fill="none" stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" /></svg></div></div>;
// Bộ não trên bệ hologram, dùng ở trang chủ và trang giới thiệu.
export function BrainStage({ className }: { className?: string }) {
  return <div aria-hidden className={cn('relative isolate', className)}>
    <div className="absolute top-[42%] left-1/2 -z-10 size-[118%] -translate-1/2 bg-radial from-primary/55 via-electric/14 via-45% to-transparent to-68%" />
    <svg viewBox="0 0 600 600" className="absolute inset-0 -z-10 size-full overflow-visible"><defs><linearGradient id="bs-beam" x1="0" y1="1" x2="0" y2="0"><stop stopColor="#8b45ff" stopOpacity=".7" /><stop offset="1" stopColor="#42d9ff" stopOpacity="0" /></linearGradient><radialGradient id="bs-floor"><stop stopColor="#dcc4ff" /><stop offset=".45" stopColor="#8b45ff" /><stop offset="1" stopColor="#1a1040" /></radialGradient></defs>
      <path d="M170 520 60 140h480L430 520z" fill="url(#bs-beam)" opacity=".5" />
      <g fill="none"><ellipse cx="300" cy="520" rx="286" ry="62" stroke="#438bff" strokeOpacity=".28" strokeWidth="2" /></g>
      <path d="M100 514v24c0 24 90 44 200 44s200-20 200-44v-24z" fill="#150d36" /><path d="M100 530c0 24 90 44 200 44s200-20 200-44" fill="none" stroke="#42d9ff" strokeWidth="3" strokeOpacity=".75" /><ellipse cx="300" cy="514" rx="200" ry="41" fill="#1d1450" stroke="#a66bff" strokeWidth="3" /><ellipse cx="300" cy="514" rx="148" ry="28" fill="url(#bs-floor)" />
      <g fill="none" stroke="#42d9ff" strokeOpacity=".4"><ellipse cx="300" cy="270" rx="292" ry="84" transform="rotate(-16 300 270)" strokeWidth="1.500" /></g></svg>
    <Ring className="top-[86.67%] left-1/2 w-[82%]" squash={0.211} color="rgb(166 107 255 / .7)" width={2} dash="17 8.13" time={26} />
    <Ring className="top-[45%] left-1/2 w-[97.3%]" squash={0.288} tilt={-16} color="var(--cyan)" width={3} dash="1 25.18" time={34} />
    <BrainCore className="absolute inset-x-0 top-0 h-[88%]" fallback={<PracticeArt />} /><Puzzles /></div>;
}
export function Hero() {
  const start = useStartGame(), game = useUnfinished().data?.game;
  return <section className="relative grid items-center max-lg:-mx-4 max-lg:overflow-x-clip max-lg:px-4 lg:min-h-[35rem] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
    <BrainStage className="mx-auto aspect-square w-full max-w-80 sm:max-w-md lg:order-2 lg:-my-8 lg:max-w-[37rem]" />
    <div className="relative max-lg:-mt-2 max-lg:text-center"><h1 className="title text-[clamp(3.1rem,8.6vw,7rem)] leading-[1.02]">{game ? <>Ván đấu<br /><Glow>còn dang dở</Glow></> : <>Đấu trường<br /><Glow>trí tuệ</Glow></>}</h1>
      <p className="mt-4 max-w-md text-base text-muted-foreground max-lg:mx-auto sm:text-lg">{game ? `${MODE[game.mode]}, câu ${game.index + 1}${game.total ? ` trên ${game.total}` : ''}, ${num(game.score)} điểm đang chờ bạn.` : '10 câu từ dễ đến khó, trộn đủ sáu chủ đề. Đúng liên tiếp và trả lời nhanh để nhân điểm.'}</p>
      <div className="mt-7 flex flex-wrap items-center gap-3 max-lg:justify-center">{game ? <Button asChild variant="cta" size="xl" className="min-w-56 text-2xl"><Link href={`/game/${game.id}`}><RotateCcw />Chơi tiếp</Link></Button>
        : <Button variant="cta" size="xl" className="min-w-56 text-2xl" disabled={start.isPending} onClick={() => start.mutate({ mode: 'SOLO' })}>{start.isPending ? <Loader2 className="animate-spin" /> : <Play className="fill-current" />}Chơi ngay</Button>}
        <Button asChild size="lg" variant="ghost" className="h-15 px-5 text-base"><Link href="/play">Chọn chủ đề<ArrowRight /></Link></Button></div></div></section>;
}
export const Glow = ({ children }: { children: React.ReactNode }) => <span className="bg-linear-to-r from-[#d9c2ff] via-neon to-cyan bg-clip-text text-transparent drop-shadow-[0_0_26px_rgb(139_69_255/.55)]">{children}</span>;
