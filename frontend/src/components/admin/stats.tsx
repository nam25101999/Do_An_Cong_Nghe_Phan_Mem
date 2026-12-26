'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Empty, Failed, Loading, Stat } from '../bits';
import { api } from '@/lib/api';
import { DIFFICULTY, num, percent, type Difficulty } from '@/lib/types';

interface Day { day: string; games: number; matches: number }
interface Stats { users: number; newUsers: number; questions: number; games: number; matches: number; answers: number; accuracy: number | null; daily: Day[]; hardest: { id: number; text: string; total: number; correct: number }[] }
const SERIES = [['games', 'Ván đơn', 'bg-[#438bff]'], ['matches', 'Trận 1v1', 'bg-[#a66bff]']] as const;

function ActivityChart({ days }: { days: Day[] }) {
  const [over, setOver] = useState<number | null>(null), max = Math.max(4, ...days.map(d => d.games + d.matches));
  return <figure><figcaption className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-xl font-bold">Số ván trong 7 ngày</h2><span className="flex gap-4 text-sm">{SERIES.map(([key, label, color]) => <span key={key} className="flex items-center gap-1.5"><span className={`size-3 rounded-sm ${color}`} />{label}</span>)}</span></figcaption>
    <div className="flex h-52 items-end gap-2 border-b" onMouseLeave={() => setOver(null)}>{days.map((d, i) => <div key={d.day} role="img" tabIndex={0} aria-label={`${d.day}: ${d.games} ván đơn, ${d.matches} trận 1v1`} onMouseEnter={() => setOver(i)} onFocus={() => setOver(i)} onBlur={() => setOver(null)} className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-0.5">
      <span className="mb-1 text-sm font-semibold tabular-nums">{d.games + d.matches || ''}</span>
      {d.matches > 0 && <div className="w-full max-w-9 rounded-t bg-[#a66bff]" style={{ height: `${(d.matches / max) * 82}%` }} />}{d.games > 0 && <div className={`w-full max-w-9 bg-[#438bff] ${d.matches ? '' : 'rounded-t'}`} style={{ height: `${(d.games / max) * 82}%` }} />}
      {over === i && <div className="pointer-events-none absolute top-0 z-10 rounded-md border bg-popover px-3 py-2 text-xs whitespace-nowrap shadow-lg"><p className="font-semibold">{d.day}</p><p>{d.games} ván đơn</p><p>{d.matches} trận 1v1</p></div>}</div>)}</div>
    <div className="mt-1.5 flex gap-2 text-center text-xs text-muted-foreground">{days.map(d => <span key={d.day} className="flex w-0 flex-1 justify-center whitespace-nowrap max-[380px]:even:invisible">{d.day}</span>)}</div>
    <details className="mt-4 text-sm"><summary className="cursor-pointer text-muted-foreground">Xem dạng bảng</summary><table className="mt-2 w-full text-left tabular-nums"><thead><tr><th className="py-1">Ngày</th><th>Ván đơn</th><th>Trận 1v1</th></tr></thead><tbody>{days.map(d => <tr key={d.day} className="border-t"><td className="py-1">{d.day}</td><td>{d.games}</td><td>{d.matches}</td></tr>)}</tbody></table></details></figure>;
}
export function StatsTab() {
  const { data: s, error, refetch } = useQuery({ queryKey: ['admin', 'stats'], queryFn: () => api<Stats>('/admin/stats'), staleTime: 0 });
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!s) return <Loading />;
  return <div className="grid grid-cols-[minmax(0,1fr)] gap-4"><div className="grid grid-cols-2 gap-3 lg:grid-cols-5"><Stat label="Người chơi" value={num(s.users)} hint={`${num(s.newUsers)} người mới trong 7 ngày`} /><Stat label="Câu hỏi đang dùng" value={num(s.questions)} /><Stat label="Ván đơn" value={num(s.games)} /><Stat label="Trận 1v1" value={num(s.matches)} /><Stat label="Tỉ lệ đúng" value={s.accuracy === null ? '–' : `${Math.round(s.accuracy * 100)}%`} hint={`${num(s.answers)} lượt trả lời`} /></div>
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]"><div className="panel p-5"><ActivityChart days={s.daily} /></div><div className="panel p-5"><h2 className="mb-3 font-display text-xl font-bold">Câu khó nhất với người chơi</h2>{s.hardest.length ? <ul className="grid gap-3">{s.hardest.map(q => <li key={q.id} className="flex justify-between gap-4 text-sm"><span>{q.text}</span><span className="whitespace-nowrap text-muted-foreground">đúng {percent(q.correct, q.total)}</span></li>)}</ul> : <Empty title="Cần thêm lượt trả lời để thống kê" />}</div></div><Misfits /></div>;
}
// Câu có tỉ lệ đúng thực tế lệch xa độ khó đang ghi.
function Misfits() {
  const { data, error } = useQuery({ queryKey: ['admin', 'misfit'], queryFn: () => api<{ id: number; text: string; difficulty: Difficulty; category: string; total: number; correct: number }[]>('/admin/questions/misfit') });
  return <div className="panel p-5"><h2 className="font-display text-xl font-bold">Độ khó cần xem lại</h2><p className="mb-3 text-sm text-muted-foreground">Câu có từ 10 lượt trả lời mà tỉ lệ đúng lệch hơn 30 điểm phần trăm so với mức chờ đợi của độ khó.</p>{error ? <p>{error.message}</p> : !data ? <Loading rows={1} /> : !data.length ? <Empty title="Chưa có câu nào lệch" /> : <ul className="grid gap-3">{data.map(q => <li key={q.id} className="flex justify-between gap-4 text-sm"><span>{q.text}</span><span className="text-right whitespace-nowrap text-muted-foreground">{DIFFICULTY[q.difficulty].label}, đúng {percent(q.correct, q.total)} của {num(q.total)}</span></li>)}</ul>}</div>;
}
