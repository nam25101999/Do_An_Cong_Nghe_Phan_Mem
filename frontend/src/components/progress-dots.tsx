import { cn } from '@/lib/utils';

// Tiến độ ván: mỗi vạch là một câu. now đổi màu theo kết quả câu vừa trả lời.
export function ProgressDots({ index, total, last }: { index: number; total: number; last: boolean | null }) {
  return <div role="progressbar" aria-label="Tiến độ ván" aria-valuenow={index + 1} aria-valuemin={1} aria-valuemax={total} className="flex gap-1.5">{Array.from({ length: total }, (_, i) => <span key={i} className={cn('h-2 flex-1 -skew-x-24 rounded-[2px] bg-raised shadow-[inset_0_0_0_1px_var(--border)] transition-colors duration-300', i < index && 'bg-neon/70 shadow-none', i === index && (last === null ? 'bg-cyan shadow-[0_0_12px_var(--cyan)]' : last ? 'bg-good shadow-[0_0_12px_var(--good)]' : 'bg-bad shadow-[0_0_12px_var(--bad)]'))} />)}</div>;
}
