'use client';
import { useQuery } from '@tanstack/react-query';
import { Trophy } from 'lucide-react';
import Link from 'next/link';
import { TrophyArt } from '@/components/mode-art';
import { Bar, Empty, Failed, Loading, PageHead } from '@/components/bits';
import { api } from '@/lib/api';
import { TOURNAMENT_STATUS, when, type TournamentRow } from '@/lib/types';
import { cn } from '@/lib/utils';

export default function Tournaments() {
  const { data, error, refetch } = useQuery({ queryKey: ['tournaments'], queryFn: () => api<TournamentRow[]>('/tournaments'), staleTime: 0, refetchInterval: 15_000 });
  return <><PageHead title="Giải đấu" art={<TrophyArt />}>Đấu loại trực tiếp 1v1. Thua một trận là dừng, vô địch nhận 500 XP.</PageHead>{error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <Loading /> : !data.length ? <Empty title="Chưa có giải đấu nào"><p className="text-muted-foreground">Quản trị viên sẽ mở giải tại đây.</p></Empty> : <ul className="grid gap-5 lg:grid-cols-2">{data.map(t => { const s = TOURNAMENT_STATUS[t.status]; return <li key={t.id}><Link href={`/tournaments/${t.id}`} className={cn('plate lift flex h-full flex-wrap items-center gap-x-5 gap-y-3 p-6 [--c:26px]', t.status === 'CANCELLED' && '[--tone:var(--input)]', t.status === 'RUNNING' && '[--tone:var(--gold)]')}><span aria-hidden className={cn('hex grid h-20 w-17.5 shrink-0 place-items-center bg-linear-to-br from-[#ffe9b0] to-[#c97f1a] text-[#3d1f08]', t.status === 'CANCELLED' && 'from-input to-raised text-muted-foreground')}><Trophy className="size-9" /></span><div className="min-w-48 flex-1"><p className="font-display text-2xl leading-tight font-bold">{t.name}</p><p className="mb-2.5 text-sm text-muted-foreground">{when(t.startsAt)}, {t.players} trên {t.size} người{t.winner && `, vô địch: ${t.winner}`}</p><Bar label={`Số người đã vào ${t.name}`} value={t.players} max={t.size} className="bg-tone" /></div>{t.joined && <span className="rounded-sm bg-primary/25 px-2 py-1 text-xs font-semibold">Bạn đã tham gia</span>}<span className={`font-semibold ${s.className}`}>{s.label}</span></Link></li>; })}</ul>}</>;
}
