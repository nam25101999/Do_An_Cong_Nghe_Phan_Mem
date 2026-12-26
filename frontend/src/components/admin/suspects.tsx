'use client';
import { useQuery } from '@tanstack/react-query';
import { ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { Failed } from '../bits';
import { api } from '@/lib/api';
import { num, percent } from '@/lib/types';

interface Suspects { fast: { username: string; displayName: string; answers: number; correct: number; medianMs: number }[]; pairs: { winner: string; loser: string; matches: number; wins: number; forfeits: number }[] }
const Who = ({ name }: { name: string }) => <Link href={`/profile/${name}`} className="font-semibold underline underline-offset-4">@{name}</Link>;
// Chỉ gợi ý để quản trị viên xem lại; hệ thống không tự khóa ai.
export function SuspectsPanel() {
  const { data, error, refetch } = useQuery({ queryKey: ['admin', 'suspects'], queryFn: () => api<Suspects>('/admin/suspects'), staleTime: 30_000 });
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return null;
  if (!data.fast.length && !data.pairs.length) return <p className="mb-4 flex items-center gap-2 text-sm text-muted-foreground"><ShieldAlert aria-hidden className="size-4 text-good" />Chưa thấy dấu hiệu gian lận nào.</p>;
  return <section className="panel mb-5 border-warn/50 p-5"><h2 className="flex items-center gap-2 font-display text-xl font-bold"><ShieldAlert aria-hidden className="size-5 text-warn" />Cần xem lại</h2><p className="mt-1 text-sm text-muted-foreground">Dấu hiệu bất thường, chưa phải kết luận. Hãy xem hồ sơ trước khi khóa ai.</p><ul className="mt-4 grid gap-2.5 text-sm">
    {data.fast.map(f => <li key={f.username}><Who name={f.username} /> trả lời đúng {percent(f.correct, f.answers)} của {num(f.answers)} câu, thường chỉ mất {(f.medianMs / 1000).toFixed(1).replace('.', ',')} giây.</li>)}
    {data.pairs.map(p => <li key={`${p.winner}-${p.loser}`}><Who name={p.winner} /> thắng <Who name={p.loser} /> {p.wins} trên {p.matches} trận hạng trong 7 ngày{p.forfeits > 0 && `, ${p.forfeits} trận do bỏ cuộc`}.</li>)}</ul></section>;
}
