'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import { TrophyArt } from '@/components/mode-art';
import { FramedAvatar } from '@/components/framed-avatar';
import { RankBadge } from '@/components/rank-badge';
import { Confetti } from '@/components/confetti';
import { Rays } from '@/components/stage-fx';
import { Avatar, Empty, Failed, Loading, PageHead, SectionHead } from '@/components/bits';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { num, timeLeft, TOURNAMENT_STATUS, when, type Tournament } from '@/lib/types';
import { useMe } from '@/lib/use-me';
import { cn } from '@/lib/utils';

const roundName = (round: number, rounds: number) => (rounds - round === 1 ? 'Chung kết' : rounds - round === 2 ? 'Bán kết' : rounds - round === 3 ? 'Tứ kết' : `Vòng ${round + 1}`);
const PLACE: Record<number, string> = { 1: 'Vô địch', 2: 'Á quân', 3: 'Vào bán kết' };
function Slot({ t, username, win, lose }: { t: Tournament; username: string | null; win: boolean; lose: boolean }) {
  const p = t.players.find(x => x.username === username);
  return <div className={cn('flex h-13 items-center gap-2.5 px-3', win && 'bg-good/12 font-semibold text-good', lose && 'text-muted-foreground line-through decoration-1')}>{p ? <><Avatar name={p.avatar} className="size-8" /><span className="truncate">{p.displayName}</span></> : <span className="text-sm text-muted-foreground">Chưa có</span>}</div>;
}
export default function TournamentPage() {
  const { id } = useParams<{ id: string }>(), me = useMe().data!, client = useQueryClient(), key = ['tournament', id];
  const { data: t, error, refetch } = useQuery({ queryKey: key, queryFn: () => api<Tournament>(`/tournaments/${id}`), staleTime: 0, refetchInterval: q => (['OPEN', 'RUNNING'].includes(q.state.data?.status ?? '') ? 4000 : false) });
  const act = useMutation({ mutationFn: (what: 'join' | 'leave') => api<Tournament>(`/tournaments/${id}/${what}`, { method: 'POST' }), onSuccess: r => { client.setQueryData(key, r); toast.success(r.joined ? 'Bạn đã có tên trong giải' : 'Đã rút tên khỏi giải'); }, onError: e => toast.error(e.message) });
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!t) return <Loading />;
  const rounds = 1 + Math.max(-1, ...t.matches.map(m => m.round)), champion = t.players.find(p => p.place === 1), status = TOURNAMENT_STATUS[t.status];
  return <div className="grid gap-10"><PageHead title={t.name} art={<TrophyArt />} action={t.status === 'OPEN' && (t.joined ? <Button variant="outline" size="xl" disabled={act.isPending} onClick={() => act.mutate('leave')}>Rút tên</Button> : <Button variant="cta" size="xl" disabled={act.isPending || t.players.length >= t.size} onClick={() => act.mutate('join')}>{t.players.length >= t.size ? 'Đã đủ người' : 'Tham gia'}</Button>)}><span className={status.className}>{status.label}</span>, bắt đầu {when(t.startsAt)}{t.status === 'OPEN' && ` (còn ${timeLeft(t.startsAt)})`}</PageHead>
    {t.status === 'OPEN' && t.joined && <p role="status" className="rounded-lg border border-primary/50 bg-primary/15 p-4">Hãy mở trang này trước giờ bắt đầu. Trận của bạn sẽ tự mở; vắng mặt quá một phút là bị xử thua.</p>}
    {champion && <section className="plate grid justify-items-center gap-1 px-6 py-10 text-center [--c:36px] [--tone:var(--gold)]"><div aria-hidden className="cut absolute inset-px isolate -z-1 overflow-hidden"><Rays tone="var(--gold)" /></div>{champion.username === me.username && <Confetti />}<FramedAvatar player={champion} className="mb-5 size-36" /><h2 className="title text-4xl sm:text-6xl">{champion.displayName} <span className="text-gold">vô địch</span></h2></section>}
    {rounds > 0 && <section><SectionHead title="Nhánh đấu" /><div tabIndex={0} role="group" aria-label="Nhánh đấu, cuộn ngang để xem hết" className="flex overflow-x-auto pb-3">{Array.from({ length: rounds }, (_, r) => <div key={r} className="flex min-w-64 flex-1 flex-col"><h3 className={cn('mx-4 mb-3 border-b-2 border-tone/50 pb-1.5 text-center font-display text-xl font-bold', r === rounds - 1 && 'border-gold text-gold')}>{roundName(r, rounds)}</h3><div className="flex flex-1 flex-col">{t.matches.filter(m => m.round === r).map(m => { const mine = [m.a, m.b].includes(me.username); return <div key={m.slot} className="relative flex flex-1 items-center px-4 py-2">
      {/* Đường nối sang trận kế tiếp */}{r > 0 && <span aria-hidden className="absolute top-1/2 left-0 h-0.5 w-4 bg-input" />}{r < rounds - 1 && <><span aria-hidden className="absolute top-1/2 right-0 h-0.5 w-4 bg-input" /><span aria-hidden className={cn('absolute right-0 h-1/2 w-0.5 bg-input', m.slot % 2 ? 'top-0' : 'top-1/2')} /></>}
      <div className={cn('panel w-full divide-y overflow-hidden', mine && 'border-neon', m.live && 'border-gold shadow-[0_0_24px_-6px_var(--gold)]')}>{r === 0 && !m.b ? <><Slot t={t} username={m.a} win lose={false} /><p className="px-2.5 py-2 text-sm text-muted-foreground">Đi thẳng vào vòng sau</p></> : <><Slot t={t} username={m.a} win={!!m.winner && m.winner === m.a} lose={!!m.winner && m.winner !== m.a} /><Slot t={t} username={m.b} win={!!m.winner && m.winner === m.b} lose={!!m.winner && m.winner !== m.b} /></>}{m.live && <p className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-gold"><span aria-hidden className="size-2 animate-breathe rounded-full bg-gold" />Đang đấu</p>}</div></div>; })}</div></div>)}</div></section>}
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]"><section><SectionHead title={`Người tham gia (${t.players.length}/${t.size})`} />{t.players.length ? <ul className="panel divide-y">{t.players.map(p => <li key={p.username} className="flex items-center gap-3 p-3"><Avatar name={p.avatar} className="size-11" /><span className="min-w-0 flex-1 truncate font-semibold">{p.displayName}</span>{p.place && PLACE[p.place] && <span className="text-sm text-warn">{PLACE[p.place]}</span>}<span className="flex items-center gap-1.5 text-sm text-muted-foreground tabular-nums"><RankBadge tier={p.tier} className="size-7" />{num(p.rating)}</span></li>)}</ul> : <Empty title="Chưa có ai đăng ký, bạn vào đầu tiên nhé" />}</section>
      <section><SectionHead title="Phần thưởng" /><ul className="panel divide-y">{t.prizes.map(p => <li key={p.place} className="flex items-center justify-between px-4 py-3.5"><span className="font-semibold">{PLACE[p.place]}</span><span className="font-display text-2xl font-bold text-gold">{p.xp} XP</span></li>)}</ul><p className="mt-3 text-sm text-muted-foreground">Trận trong giải có tính XP, không ảnh hưởng điểm hạng. Bằng điểm thì ai trả lời nhanh hơn sẽ thắng.</p></section></div></div>;
}
