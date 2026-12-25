'use client';
import { Check, X } from 'lucide-react';
import { useEffect } from 'react';
import { DifficultyTag, Figure } from './bits';
import { cn } from '@/lib/utils';
import type { Question, Reveal } from '@/lib/types';

interface Props { question: Question; choice: number | null; reveal: Reveal | null; rivalChoice?: number | null; rivalName?: string; disabled?: boolean; onChoose: (i: number) => void }
// Bảng câu hỏi dùng chung cho chơi đơn và đấu 1v1. Phím 1–6 hoặc A–F để chọn.
export function QuestionBoard({ question, choice, reveal, rivalChoice, rivalName, disabled, onChoose }: Props) {
  const locked = disabled || choice !== null || !!reveal;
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
  return <div key={question.text + (question.figure ?? '')} className="grid animate-rise gap-4">
    <div className={cn('panel grid gap-5 p-5 transition-colors duration-300 sm:p-7', reveal && choice !== null && (choice === reveal.correctChoice ? 'border-good/60' : 'border-bad/60'))}>
      <div className="flex items-center gap-2 text-sm text-muted-foreground"><DifficultyTag value={question.difficulty} />{question.category}</div>
      <h1 className="text-xl leading-snug font-semibold sm:text-2xl">{question.text}</h1>
      {question.figure && <Figure value={question.figure} />}</div>
    <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3">
      {question.options.map((option, i) => {
        const right = reveal?.correctChoice === i, picked = choice === i, wrong = !!reveal && picked && !right;
        return <button key={i} type="button" aria-disabled={locked} aria-pressed={picked} onClick={() => { if (!locked) onChoose(i); }}
          className={cn('group flex min-h-16 items-center gap-3 rounded-lg border-2 bg-card p-3 text-left font-semibold transition-[background-color,border-color,transform,opacity] duration-150', !locked && 'hover:border-electric hover:bg-raised active:scale-[.98]', locked && 'cursor-default',
            picked && !reveal && 'scale-[.99] border-primary bg-primary/25', right && 'border-good bg-good/15', right && picked && 'animate-pop', wrong && 'animate-shake border-bad bg-bad/15', reveal && !right && !wrong && 'opacity-50')}>
          <span className={cn('notch grid size-10 shrink-0 place-items-center bg-raised font-display text-lg text-violet-soft transition-colors [--n:8px]', !locked && 'group-hover:bg-electric group-hover:text-background', picked && !reveal && 'bg-primary text-white', right && 'bg-good text-background', wrong && 'bg-bad text-background')}>{right ? <Check aria-label="Đáp án đúng" className="size-5" /> : wrong ? <X aria-label="Bạn chọn sai" className="size-5" /> : 'ABCDEF'[i]}</span>
          <span className="min-w-0 flex-1 break-words">{option}</span>
          {reveal && rivalChoice === i && <span className="max-w-24 truncate rounded-sm bg-raised px-2 py-0.5 text-xs font-normal">{rivalName}</span>}
        </button>;
      })}
    </div>
  </div>;
}
// Đồng hồ: vòng tròn vơi dần kèm số giây; 5 giây cuối đổi màu và đập nhẹ.
export function TimerRing({ left, limit, paused }: { left: number; limit: number; paused?: boolean }) {
  const p = paused ? 0 : Math.min(1, left / limit), c = 2 * Math.PI * 25, seconds = Math.ceil(left / 1000), hot = !paused && left < 5000, color = hot ? 'var(--bad)' : left < 10_000 ? 'var(--gold)' : 'var(--electric)';
  return <div role="timer" aria-label={paused ? 'Đã dừng đồng hồ' : `Còn ${seconds} giây`} className={cn('relative grid size-14 shrink-0 place-items-center sm:size-16', hot && 'animate-urgent')}>
    <svg viewBox="0 0 56 56" aria-hidden className="absolute inset-0 -rotate-90"><circle cx="28" cy="28" r="25" fill="var(--card)" stroke="var(--raised)" strokeWidth="5" />{p > 0 && <circle cx="28" cy="28" r="25" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} />}</svg>
    <span aria-hidden className={cn('relative font-display text-xl font-bold tabular-nums', hot && 'text-bad', paused && 'text-muted-foreground')}>{paused ? '–' : seconds}</span></div>;
}
