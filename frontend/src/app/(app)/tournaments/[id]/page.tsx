'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Crown } from 'lucide-react';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import { Avatar, Empty, Failed, Loading, PageHead } from '@/components/bits';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { num, timeLeft, TOURNAMENT_STATUS, when, type Tournament } from '@/lib/types';
import { useMe } from '@/lib/use-me';
import { cn } from '@/lib/utils';

const roundName = (round: number, rounds: number) => (rounds - round === 1 ? 'Chung kết' : rounds - round === 2 ? 'Bán kết' : rounds - round === 3 ? 'Tứ kết' : `Vòng ${round + 1}`);
const PLACE: Record<number, string> = { 1: 'Vô địch', 2: 'Á quân', 3: 'Vào bán kết' };
function Slot({ t, username, win, lose }: { t: Tournament; username: string | null; win: boolean; lose: boolean }) {
  const p = t.players.find(x => x.username === username);
  return <div className={cn('flex h-11 items-center gap-2 px-2.5', win && 'font-semibold text-good', lose && 'text-muted-foreground line-through decoration-1')}>{p ? <><Avatar name={p.avatar} className="size-7 text-sm [--n:5px]" /><span className="truncate">{p.displayName}</span></> : <span className="text-sm text-muted-foreground">Chưa có</span>}</div>;
}
export default function TournamentPage() {
  const { id } = useParams<{ id: string }>(), me = useMe().data!, client = useQueryClient(), key = ['tournament', id];
  const { data: t, error, refetch } = useQuery({ queryKey: key, queryFn: () => api<Tournament>(`/tournaments/${id}`), staleTime: 0, refetchInterval: q => (['OPEN', 'RUNNING'].includes(q.state.data?.status ?? '') ? 4000 : false) });
  const act = useMutation({ mutationFn: (what: 'join' | 'leave') => api<Tournament>(`/tournaments/${id}/${what}`, { method: 'POST' }), onSuccess: r => { client.setQueryData(key, r); toast.success(r.joined ? 'Bạn đã có tên trong giải' : 'Đã rút tên khỏi giải'); }, onError: e => toast.error(e.message) });
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!t) return <Loading />;
  const rounds = 1 + Math.max(-1, ...t.matches.map(m => m.round)), champion = t.players.find(p => p.place === 1), status = TOURNAMENT_STATUS[t.status];
  return <div className="grid gap-8"><PageHead title={t.name} action={t.status === 'OPEN' && (t.joined ? <Button variant="outline" size="lg" disabled={act.isPending} onClick={() => act.mutate('leave')}>Rút tên</Button> : <Button size="lg" disabled={act.isPending || t.players.length >= t.size} onClick={() => act.mutate('join')}>{t.players.length >= t.size ? 'Đã đủ người' : 'Tham gia'}</Button>)}><span className={status.className}>{status.label}</span>, bắt đầu {when(t.startsAt)}{t.status === 'OPEN' && ` (còn ${timeLeft(t.startsAt)})`}</PageHead>
    {t.status === 'OPEN' && t.joined && <p role="status" className="rounded-lg border border-primary/50 bg-primary/15 p-4">Hãy mở trang này trước giờ bắt đầu. Trận của bạn sẽ tự mở; vắng mặt quá một phút là bị xử thua.</p>}
    {champion && <section className="notch grid justify-items-center gap-2 bg-linear-to-br from-primary via-[#5a35d8] to-[#1f4fc4] p-8 text-center [--n:22px]"><Crown aria-hidden className="size-9 text-warn" /><Avatar name={champion.avatar} className="size-20 text-5xl [--n:14px]" /><h2 className="text-2xl font-bold">{champion.displayName} vô địch</h2></section>}
    {rounds > 0 && <section><h2 className="mb-3 text-xl font-semibold">Nhánh đấu</h2><div className="flex gap-5 overflow-x-auto pb-3">{Array.from({ length: rounds }, (_, r) => <div key={r} className="flex min-w-56 flex-1 flex-col"><h3 className="mb-2 text-sm font-semibold text-muted-foreground">{roundName(r, rounds)}</h3><div className="flex flex-1 flex-col justify-around gap-3">{t.matches.filter(m => m.round === r).map(m => { const mine = [m.a, m.b].includes(me.username); return <div key={m.slot} className={cn('panel divide-y', mine && 'border-primary', m.live && 'border-warn')}>{r === 0 && !m.b ? <><Slot t={t} username={m.a} win lose={false} /><p className="px-2.5 py-2 text-sm text-muted-foreground">Đi thẳng vào vòng sau</p></> : <><Slot t={t} username={m.a} win={!!m.winner && m.winner === m.a} lose={!!m.winner && m.winner !== m.a} /><Slot t={t} username={m.b} win={!!m.winner && m.winner === m.b} lose={!!m.winner && m.winner !== m.b} /></>}{m.live && <p className="px-2.5 py-1 text-xs font-semibold text-warn">Đang đấu</p>}</div>; })}</div></div>)}</div></section>}
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]"><section><h2 className="mb-3 text-xl font-semibold">Người tham gia ({t.players.length}/{t.size})</h2>{t.players.length ? <ul className="panel divide-y">{t.players.map(p => <li key={p.username} className="flex items-center gap-3 p-3"><Avatar name={p.avatar} className="size-9" /><span className="min-w-0 flex-1 truncate font-semibold">{p.displayName}</span>{p.place && PLACE[p.place] && <span className="text-sm text-warn">{PLACE[p.place]}</span>}<span className="text-sm text-muted-foreground">{p.tier}, {num(p.rating)}</span></li>)}</ul> : <Empty title="Chưa có ai đăng ký, bạn vào đầu tiên nhé" />}</section>
      <section><h2 className="mb-3 text-xl font-semibold">Phần thưởng</h2><ul className="panel divide-y">{t.prizes.map(p => <li key={p.place} className="flex justify-between p-3"><span>{PLACE[p.place]}</span><span className="font-display font-bold text-violet-soft">{p.xp} XP</span></li>)}</ul><p className="mt-3 text-sm text-muted-foreground">Trận trong giải có tính XP, không ảnh hưởng điểm hạng. Bằng điểm thì ai trả lời nhanh hơn sẽ thắng.</p></section></div></div>;
}
