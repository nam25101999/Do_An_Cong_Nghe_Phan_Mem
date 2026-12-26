'use client';
import { Check, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DifficultyTag, Figure } from './bits';
import { cn } from '@/lib/utils';
import type { Question, Reveal } from '@/lib/types';

interface Props { question: Question; choice: number | null; reveal: Reveal | null; rivalChoice?: number | null; rivalName?: string; disabled?: boolean; onChoose: (i: number) => void }
// Thời gian ghi nhớ còn lại của câu trí nhớ, đếm từ số máy chủ báo lúc mới nhận câu.
function useMemorize(ms: number) {
  const [end] = useState(() => performance.now() + ms), [left, setLeft] = useState(ms);
  useEffect(() => { if (left <= 0) return; const t = setInterval(() => setLeft(Math.max(0, end - performance.now())), 100); return () => clearInterval(t); }, [end, left]);
  return left;
}
// Bảng câu hỏi dùng chung cho chơi đơn và đấu 1v1. Phím 1–6 hoặc A–F để chọn.
// Nơi dùng phải đặt key theo từng câu: nhiều câu trùng lời đề, mà thời gian ghi nhớ phải tính lại từ đầu ở mỗi câu.
export function QuestionBoard({ question, choice, reveal, rivalChoice, rivalName, disabled, onChoose }: Props) {
  const [total] = useState(question.memorizeMs), left = useMemorize(total), memorizing = left > 0 && !reveal;
  const locked = memorizing || disabled || choice !== null || !!reveal;
  useEffect(() => {
    if (locked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.key.length !== 1 || document.querySelector('[role=alertdialog]')) return;
      const i = '123456'.includes(e.key) ? Number(e.key) - 1 : 'abcdef'.indexOf(e.key.toLowerCase());
      if (i >= 0 && i < question.options.length) onChoose(i);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [locked, question, onChoose]);
  if (memorizing) return <div className="plate grid animate-rise justify-items-center gap-7 px-4 py-9 text-center [--c:30px] [--tone:var(--cyan)] sm:py-12"><div><h1 className="title text-4xl sm:text-5xl">Ghi nhớ hình này</h1><p className="mt-1 text-muted-foreground">Hình biến mất rồi câu hỏi mới hiện ra.</p></div>{question.figure && <Figure value={question.figure} />}
    <div role="timer" aria-label={`Còn ${Math.ceil(left / 1000)} giây để ghi nhớ`} className="w-full max-w-md"><div className="well h-4 -skew-x-18 overflow-hidden rounded-[3px] p-0.75"><div className="h-full origin-left rounded-[2px] bg-linear-to-r from-electric to-cyan transition-transform duration-100 ease-linear" style={{ transform: `scaleX(${left / total})` }} /></div><p aria-hidden className="mt-2 font-display text-4xl font-bold tabular-nums">{Math.ceil(left / 1000)}</p></div></div>;
  const mood = !reveal || choice === null ? 'var(--neon)' : choice === reveal.correctChoice ? 'var(--good)' : 'var(--bad)';
  return <div className="grid animate-rise gap-4 sm:gap-5">
    <div className="plate grid gap-5 px-5 pt-5 pb-7 text-center [--c:30px] sm:px-10 sm:pt-6 sm:pb-10" style={{ ['--tone' as string]: mood }}>
      <div className="flex flex-wrap items-center justify-center gap-2.5 font-display text-lg leading-none font-bold"><span aria-hidden className="h-px w-8 bg-linear-to-r from-transparent to-tone sm:w-16" />{question.category}<DifficultyTag value={question.difficulty} /><span aria-hidden className="h-px w-8 bg-linear-to-l from-transparent to-tone sm:w-16" /></div>
      <h1 className="mx-auto max-w-3xl font-sans text-xl leading-snug font-semibold sm:text-[1.7rem]">{question.text}</h1>
      {question.figure && (!question.memory || reveal) && <div className="grid justify-items-center"><Figure value={question.figure} /></div>}</div>
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
      {question.options.map((option, i) => {
        const right = reveal?.correctChoice === i, picked = choice === i, wrong = !!reveal && picked && !right;
        return <button key={i} type="button" aria-disabled={locked} aria-pressed={picked} onClick={() => { if (!locked) onChoose(i); }}
          className={cn('plate group flex min-h-17 items-center gap-4 py-2.5 pr-5 pl-3 text-left text-lg font-semibold transition-[transform,opacity,filter] duration-150 [--c:14px] [--tone:var(--input)] sm:min-h-20', !locked && 'hover:-translate-y-0.5 hover:brightness-115 hover:[--tone:var(--cyan)] active:translate-y-0 active:scale-[.985]', locked && 'cursor-default',
            picked && !reveal && 'scale-[.99] brightness-120 [--tone:var(--neon)]', right && 'brightness-115 [--tone:var(--good)]', right && picked && 'animate-pop', wrong && 'animate-shake [--tone:var(--bad)]', (picked || right) && '[--wash-to:130%] [--wash:48%]', reveal && !right && !wrong && (rivalChoice === i ? 'opacity-75' : 'opacity-45'))}>
          <span className={cn('hex grid h-13 w-11.5 shrink-0 place-items-center bg-input font-display text-2xl leading-none font-bold transition-colors', !locked && 'group-hover:bg-cyan group-hover:text-background', picked && !reveal && 'bg-primary text-white', right && 'bg-good text-background', wrong && 'bg-bad text-background')}>{right ? <Check aria-label="Đáp án đúng" className="size-6" strokeWidth={3} /> : wrong ? <X aria-label="Bạn chọn sai" className="size-6" strokeWidth={3} /> : 'ABCDEF'[i]}</span>
          <span className="min-w-0 flex-1 break-words">{option}</span>
          {reveal && rivalChoice === i && <span className="max-w-36 truncate rounded-sm bg-bad/25 px-2 py-0.5 text-sm font-normal ring-1 ring-bad/50">{rivalName}</span>}
        </button>;
      })}
    </div>
  </div>;
}
// Đồng hồ: vòng tròn vơi dần kèm số giây; 5 giây cuối đổi màu và đập nhẹ.
export function TimerRing({ left, limit, paused }: { left: number; limit: number; paused?: boolean }) {
  const p = paused ? 0 : Math.min(1, left / limit), c = 2 * Math.PI * 43, seconds = Math.ceil(Math.min(left, limit) / 1000), hot = !paused && left < 5000, color = hot ? 'var(--bad)' : left < 10_000 ? 'var(--gold)' : 'var(--cyan)';
  return <div role="timer" aria-label={paused ? 'Đã dừng đồng hồ' : `Còn ${seconds} giây`} className={cn('relative grid size-20 shrink-0 place-items-center sm:size-28', hot && 'animate-urgent')}>
    {!paused && <span aria-hidden className="absolute inset-1.5 rounded-full" style={{ boxShadow: `0 0 18px color-mix(in srgb, ${color} 50%, transparent)` }} />}
    <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 -rotate-90"><circle cx="50" cy="50" r="49" fill="var(--deep)" stroke="var(--border)" /><circle cx="50" cy="50" r="43" fill="none" stroke="var(--raised)" strokeWidth="7" />{p > 0 && <circle cx="50" cy="50" r="43" fill="none" stroke={color} strokeWidth="7" strokeDasharray={`${c * p} ${c}`} />}<circle cx="50" cy="50" r="36" fill="none" stroke="var(--input)" strokeWidth="2.500" strokeDasharray="1.200 6.340" /></svg>
    <span aria-hidden className={cn('relative font-display text-4xl leading-none font-extrabold tabular-nums sm:text-5xl', hot && 'text-bad', paused && 'text-muted-foreground')}>{paused ? '–' : seconds}</span></div>;
}
