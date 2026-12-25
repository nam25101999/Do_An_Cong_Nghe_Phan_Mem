'use client';
import { useQuery } from '@tanstack/react-query';
import { Trophy } from 'lucide-react';
import Link from 'next/link';
import { Empty, Failed, Loading, PageHead } from '@/components/bits';
import { api } from '@/lib/api';
import { TOURNAMENT_STATUS, when, type TournamentRow } from '@/lib/types';

export default function Tournaments() {
  const { data, error, refetch } = useQuery({ queryKey: ['tournaments'], queryFn: () => api<TournamentRow[]>('/tournaments'), staleTime: 0, refetchInterval: 15_000 });
  return <><PageHead title="Giải đấu">Đấu loại trực tiếp 1v1. Thua một trận là dừng, vô địch nhận 500 XP.</PageHead>{error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <Loading /> : !data.length ? <Empty title="Chưa có giải đấu nào"><p className="text-muted-foreground">Quản trị viên sẽ mở giải tại đây.</p></Empty> : <ul className="grid gap-4 md:grid-cols-2">{data.map(t => { const s = TOURNAMENT_STATUS[t.status]; return <li key={t.id}><Link href={`/tournaments/${t.id}`} className="panel lift flex h-full flex-wrap items-center gap-4 p-5"><span className="notch grid size-14 place-items-center bg-gold/15 text-gold [--n:10px]"><Trophy aria-hidden className="size-7" /></span><div className="min-w-48 flex-1"><p className="text-lg font-semibold">{t.name}</p><p className="text-sm text-muted-foreground">{when(t.startsAt)}, {t.players} trên {t.size} người{t.winner && `, vô địch: ${t.winner}`}</p></div>{t.joined && <span className="rounded-sm bg-primary/25 px-2 py-1 text-xs font-semibold">Bạn đã tham gia</span>}<span className={`font-semibold ${s.className}`}>{s.label}</span></Link></li>; })}</ul>}</>;
}
