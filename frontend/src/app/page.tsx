'use client';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Icon, Loading } from '@/components/bits';
import { DailyArt, DuelArt, EndlessArt, RoomArt } from '@/components/mode-art';
import { Logo } from '@/components/logo';
import { QuestionBoard } from '@/components/question-board';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { num, type Category, type Question, type Reveal } from '@/lib/types';
import { useMe } from '@/lib/use-me';

const MODES = [
  [DuelArt, 'Đấu 1v1', 'Hai người cùng một bộ câu hỏi. Ai đúng và nhanh hơn thì thắng, điểm hạng thay đổi ngay sau trận.'],
  [DailyArt, 'Thử thách ngày', 'Mỗi ngày một đề chung cho tất cả mọi người, mỗi người một lượt.'],
  [EndlessArt, 'Sinh tồn', 'Ba mạng, câu hỏi khó dần. Xem bạn trụ được bao lâu.'],
  [RoomArt, 'Phòng bạn bè', 'Tạo phòng, gửi mã sáu ký tự và đấu với người bạn chọn.'],
] as const;
export default function Landing() {
  const { data: me } = useMe(), [choice, setChoice] = useState<number | null>(null);
  const sample = useQuery({ queryKey: ['sample'], queryFn: () => api<{ question: Question; stats: { questions: number; players: number; games: number } }>('/sample') });
  const categories = useQuery({ queryKey: ['categories'], queryFn: () => api<Category[]>('/categories') });
  const check = useMutation({ mutationFn: (c: number) => api<Reveal & { correct: boolean }>('/sample', { body: { choice: c } }), onError: () => setChoice(null) });
  return <>
    <header className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4"><Logo /><nav className="flex gap-2">{me ? <Button asChild><Link href="/dashboard">Vào đấu trường</Link></Button> : <><Button asChild variant="ghost"><Link href="/login">Đăng nhập</Link></Button><Button asChild className="max-sm:hidden"><Link href="/register">Tạo tài khoản</Link></Button></>}</nav></header>
    <main className="mx-auto max-w-7xl px-4 pb-20">
      <section className="grid items-center gap-10 py-10 lg:grid-cols-[1fr_1.05fr] lg:py-16">
        <div><h1 className="text-5xl leading-[1.05] font-bold sm:text-6xl lg:text-7xl">Đấu trí,<br /><span className="text-violet-soft">không đấu may.</span></h1>
          <p className="mt-5 max-w-md text-lg text-muted-foreground">Giải đố IQ, logic, toán, thị giác, trí nhớ và kiến thức. Chơi một mình để luyện, hoặc đấu 1v1 với người khác theo thời gian thực.</p>
          <div className="mt-7 flex flex-wrap gap-3"><Button asChild size="lg" className="h-12 px-6 text-base"><Link href={me ? '/play' : '/register'}>Chơi ngay<ArrowRight /></Link></Button></div>
          {sample.data && <p className="mt-6 text-sm text-muted-foreground">Miễn phí. Hiện có {num(sample.data.stats.questions)} câu hỏi, câu nào cũng có giải thích.</p>}</div>
        <div className="relative"><div aria-hidden className="notch absolute -inset-px bg-gradient-to-br from-primary via-border to-electric [--n:22px]" />
          <div className="notch relative min-h-80 bg-card p-5 [--n:22px] sm:p-8"><p className="mb-4 font-display font-semibold text-electric">Thử một câu</p>
            {sample.data ? <><QuestionBoard question={sample.data.question} choice={choice} reveal={check.data ?? null} onChoose={i => { setChoice(i); check.mutate(i); }} />
              <div aria-live="polite">{check.data && <div className="mt-5 animate-rise"><p className={check.data.correct ? 'font-semibold text-good' : 'font-semibold text-bad'}>{check.data.correct ? 'Chính xác!' : 'Chưa đúng rồi.'}</p><p className="mt-1 text-muted-foreground">{check.data.explanation}</p></div>}{check.error && <p className="mt-4 text-bad">{check.error.message}</p>}</div></>
              : sample.error ? <p role="alert">{sample.error.message}</p> : <Loading />}</div></div>
      </section>
      <section className="py-10"><h2 className="text-3xl font-bold">Bốn cách chơi</h2><p className="mt-2 text-muted-foreground">Ngoài ra còn chơi đơn theo chủ đề và độ khó bạn chọn, và giải đấu loại trực tiếp.</p><div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{MODES.map(([Art, name, text]) => <div key={name} className="panel p-5"><div className="mb-4 rounded-lg bg-background/45 py-3"><Art /></div><h3 className="text-xl font-semibold">{name}</h3><p className="mt-1 text-sm text-muted-foreground">{text}</p></div>)}</div></section>
      {!!categories.data?.length && <section className="py-10"><h2 className="text-3xl font-bold">Chủ đề</h2><ul className="mt-6 flex flex-wrap gap-3">{categories.data.map(c => <li key={c.slug} className="panel flex items-center gap-3 px-4 py-3"><Icon name={c.icon} className="text-violet-soft" /><div><p className="font-semibold">{c.name}</p><p className="text-sm text-muted-foreground">{c.description}</p></div></li>)}</ul></section>}
    </main>
  </>;
}
