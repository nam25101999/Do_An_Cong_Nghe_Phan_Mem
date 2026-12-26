'use client';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Icon, Loading, SectionHead } from '@/components/bits';
import { BrainStage, Glow } from '@/components/dashboard/hero';
import { DailyArt, DuelArt, EndlessArt, PracticeArt, RoomArt, TrophyArt } from '@/components/mode-art';
import { Logo } from '@/components/logo';
import { Backdrop } from '@/components/particles';
import { QuestionBoard } from '@/components/question-board';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { num, type Category, type Question, type Reveal } from '@/lib/types';
import { useMe } from '@/lib/use-me';
import { cn } from '@/lib/utils';

const MODES = [
  [DuelArt, 'var(--electric)', 'Đấu hạng 1v1', 'Hai người cùng một bộ câu hỏi. Ai đúng và nhanh hơn thì thắng, điểm hạng thay đổi ngay sau trận.'],
  [DailyArt, 'var(--gold)', 'Thử thách ngày', 'Mỗi ngày một đề chung cho tất cả mọi người, mỗi người một lượt.'],
  [EndlessArt, 'var(--bad)', 'Sinh tồn', 'Ba mạng, câu hỏi khó dần. Xem bạn trụ được bao lâu.'],
  [PracticeArt, 'var(--good)', 'Luyện tập', 'Chơi một mình theo chủ đề và độ khó bạn chọn, có giải thích sau mỗi câu.'],
  [RoomArt, 'var(--neon)', 'Phòng riêng', 'Tạo phòng, gửi mã sáu ký tự và đấu với người bạn chọn.'],
  [TrophyArt, 'var(--cyan)', 'Giải đấu', 'Đấu loại trực tiếp, thua một trận là dừng. Người cuối cùng trụ lại nâng cúp.'],
] as const;
export default function Landing() {
  const { data: me } = useMe(), [choice, setChoice] = useState<number | null>(null);
  const sample = useQuery({ queryKey: ['sample'], queryFn: () => api<{ question: Question; stats: { questions: number; players: number; games: number } }>('/sample') });
  const categories = useQuery({ queryKey: ['categories'], queryFn: () => api<Category[]>('/categories') });
  const check = useMutation({ mutationFn: (c: number) => api<Reveal & { correct: boolean }>('/sample', { body: { choice: c } }), onError: () => setChoice(null) });
  return <><Backdrop tone="var(--primary)" />
    <header className="mx-auto flex h-18 max-w-[84rem] items-center justify-between gap-3 px-4 lg:px-6"><Logo /><nav className="flex gap-2">{me ? <Button asChild><Link href="/dashboard">Vào đấu trường</Link></Button> : <><Button asChild variant="ghost"><Link href="/login">Đăng nhập</Link></Button><Button asChild className="max-sm:hidden"><Link href="/register">Tạo tài khoản</Link></Button></>}</nav></header>
    <main className="mx-auto grid max-w-[84rem] gap-20 px-4 pb-24 lg:gap-28 lg:px-6">
      <section className="grid items-center max-lg:-mx-4 max-lg:overflow-x-clip max-lg:px-4 lg:min-h-[38rem] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]"><BrainStage className="mx-auto aspect-square w-full max-w-80 sm:max-w-md lg:order-2 lg:max-w-[38rem]" />
        <div className="relative max-lg:text-center"><h1 className="title text-[clamp(3rem,7vw,6.3rem)] leading-[1.02]">Đấu trí,<br /><Glow>không đấu may.</Glow></h1>
          <p className="mt-5 max-w-lg text-lg text-muted-foreground max-lg:mx-auto">Giải đố IQ, logic, toán, thị giác, trí nhớ và kiến thức. Chơi một mình để luyện, hoặc đấu 1v1 với người khác theo thời gian thực.</p>
          <Button asChild variant="cta" size="xl" className="mt-8 h-17 min-w-64 text-3xl"><Link href={me ? '/play' : '/register'}>Chơi ngay<ArrowRight className="size-6!" /></Link></Button>
          {sample.data && <p className="mt-5 text-sm text-muted-foreground">Miễn phí. Hiện có {num(sample.data.stats.questions)} câu hỏi, câu nào cũng có giải thích.</p>}</div></section>
      <section className="mx-auto w-full max-w-4xl [--tone:var(--cyan)]"><SectionHead title="Thử một câu" />
        {sample.data ? <><QuestionBoard question={sample.data.question} choice={choice} reveal={check.data ?? null} onChoose={i => { setChoice(i); check.mutate(i); }} />
          <div aria-live="polite">{check.data && <div className={cn('plate mt-5 animate-rise p-5', check.data.correct ? '[--tone:var(--good)]' : '[--tone:var(--bad)]')}><p className="title text-2xl text-tone">{check.data.correct ? 'Chính xác!' : 'Chưa đúng rồi.'}</p><p className="mt-1">{check.data.explanation}</p></div>}{check.error && <p className="mt-4 text-bad">{check.error.message}</p>}</div></>
          : sample.error ? <p role="alert">{sample.error.message}</p> : <Loading />}</section>
      <section><SectionHead title="Sáu cách chơi" /><ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{MODES.map(([Art, tone, name, text]) => <li key={name} style={{ ['--tone' as string]: tone }} className="plate flex min-h-96 flex-col justify-end p-6 [--c:28px]"><span aria-hidden className="cut absolute inset-px overflow-hidden"><span className="absolute inset-0 bottom-28"><Art /></span><span className="absolute inset-0 bg-linear-to-t from-deep via-deep/88 via-34% to-transparent to-52%" /></span><h3 className="title relative text-4xl">{name}</h3><p className="relative mt-1.5 text-sm text-muted-foreground">{text}</p></li>)}</ul></section>
      {!!categories.data?.length && <section><SectionHead title="Chủ đề" /><ul className="grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">{categories.data.map(c => <li key={c.slug} className="flex items-center gap-4"><span aria-hidden className="hex grid h-17 w-15 shrink-0 place-items-center bg-linear-to-b from-neon to-[#3a1a94]"><Icon name={c.icon} className="size-7" /></span><div><p className="font-display text-2xl leading-tight font-bold">{c.name}</p><p className="text-sm text-muted-foreground">{c.description}</p></div></li>)}</ul></section>}
    </main>
  </>;
}
