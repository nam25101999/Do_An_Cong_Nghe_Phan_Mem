'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { FramedAvatar } from '@/components/framed-avatar';
import { Failed, Loading, UnlockedList } from '@/components/bits';
import { CountUp } from '@/components/count-up';
import { RankProgress, Rays, Vignette } from '@/components/stage-fx';
import { XpProgress } from '@/components/xp-progress';
import { Confetti } from '@/components/confetti';
import { ReviewList } from '@/components/review-list';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { lastLevel, useArena } from '@/lib/arena';
import { play } from '@/lib/sound';
import { MODE, num, type MatchResult, type Side } from '@/lib/types';
import { useMe } from '@/lib/use-me';
import { cn } from '@/lib/utils';

const TITLE = { WIN: ['Chiến thắng!', 'text-good', 'var(--good)'], LOSE: ['Thua trận', 'text-bad', 'var(--bad)'], DRAW: ['Hòa', 'text-gold', 'var(--gold)'] } as const;
function Column({ s, total, bot }: { s: Side; total: number; bot?: boolean }) {
  const body = <><FramedAvatar player={s.player} className="size-22 sm:size-36" /><p className="mt-3 max-w-full truncate font-display text-xl font-bold sm:text-2xl">{s.player.displayName}</p><p className="font-display text-5xl leading-none font-extrabold tabular-nums sm:text-7xl"><CountUp value={s.score} from={0} ms={900} /></p><p className="text-sm text-muted-foreground">{s.forfeited ? 'Đã bỏ cuộc' : `Đúng ${s.correctCount} trên ${total} câu`}</p></>;
  const className = 'grid min-w-0 justify-items-center gap-1.5 rounded-lg p-3 text-center sm:p-4';
  return bot ? <div className={className}>{body}</div> : <Link href={`/profile/${s.player.username}`} className={cn(className, 'transition-colors hover:bg-raised')}>{body}</Link>;
}
// Phòng riêng thì mời đối thủ đấu lại; trận với máy thì vào ngay ván mới cùng trình độ.
function Rematch({ id, rival, bot }: { id: string; rival: string; bot: boolean }) {
  const { send, offer, online } = useArena(), [asked, setAsked] = useState(false), invited = offer === id;
  useEffect(() => { if (!asked) return; const t = setTimeout(() => setAsked(false), 30_000); return () => clearTimeout(t); }, [asked]);
  const go = async () => { setAsked(true); if (!await (bot ? send('practice:start', { level: lastLevel() }) : send('match:rematch', { matchId: id }))) setAsked(false); };
  return <Button variant="cta" size="xl" disabled={!online || (asked && !invited)} onClick={() => void go()}><RotateCcw />{asked && !invited ? (bot ? 'Đang vào trận' : `Đang chờ ${rival}`) : bot ? 'Đấu lại với máy' : invited ? `${rival} mời đấu lại, vào luôn` : 'Đấu lại'}</Button>;
}
export default function MatchResultPage() {
  const { id } = useParams<{ id: string }>(), me = useMe().data!, { data: r, error } = useQuery({ queryKey: ['match', id], queryFn: () => api<MatchResult>(`/matches/${id}/result`) });
  const router = useRouter(), { send } = useArena(), outcome = r?.me.result;
  useEffect(() => { if (outcome) play(outcome === 'LOSE' ? 'lose' : 'win'); }, [outcome]);
  const again = async () => { if (await send('queue:join')) router.push('/arena'); };
  if (error) return <Failed error={error} />;
  if (!r) return <Loading />;
  const [title, color, glow] = TITLE[r.me.result], bot = r.type === 'PRACTICE', won = r.me.result === 'WIN';
  return <div className="mx-auto grid max-w-4xl gap-10">{won && <Confetti />}<Vignette tone={glow} />
    <section className="plate px-3 py-8 text-center [--c:36px] sm:p-12" style={{ ['--tone' as string]: glow }}>{won && <div aria-hidden className="cut absolute inset-px isolate -z-1 overflow-hidden"><Rays tone="var(--gold)" /></div>}
      <p className="text-muted-foreground">{MODE[r.type]}</p><h1 className={cn('title mt-1 animate-pop text-6xl sm:text-8xl', color)} style={{ filter: `drop-shadow(0 0 26px color-mix(in srgb, ${glow} 55%, transparent))` }}>{title}</h1><p className="mt-2">{r.rival.forfeited ? `${r.rival.player.displayName} đã rời trận.` : r.me.forfeited ? 'Bạn đã rời trận nên bị xử thua.' : r.me.result === 'DRAW' ? 'Hai bên ngang tài ngang sức.' : Math.abs(r.me.score - r.rival.score) < 200 ? 'Sát nút! Chênh lệch chỉ bằng một câu trả lời nhanh.' : won ? `Bạn hơn ${num(r.me.score - r.rival.score)} điểm.` : 'Xem lại đáp án bên dưới rồi gỡ nhé.'}</p>
      <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-1 sm:gap-4"><Column s={r.me} total={r.total} /><span className="hex grid h-15 w-13 place-items-center bg-input font-display text-xl font-extrabold">VS</span><Column s={r.rival} total={r.total} bot={bot} /></div>
      <div className={cn('mx-auto mt-8 grid gap-3', r.type === 'RANKED' ? 'sm:grid-cols-2' : 'max-w-md')}>{r.type === 'RANKED' && <div className="well rounded-lg p-4"><RankProgress before={r.me.ratingBefore} after={r.me.ratingAfter} /></div>}<div className="well grid content-center rounded-lg p-4 text-left"><p className="mb-2 font-display text-2xl leading-none font-bold text-violet-soft">+{num(r.me.xpEarned)} XP</p><XpProgress me={me} /></div></div>
      {bot && <p className="mt-4 text-sm text-muted-foreground">Trận với máy không đổi điểm hạng và không tính vào bảng xếp hạng.</p>}</section>
    <UnlockedList items={r.unlocked} /><div className="flex flex-wrap justify-center gap-3">{r.type === 'TOURNAMENT' ? <Button asChild variant="cta" size="xl"><Link href="/tournaments">Về giải đấu</Link></Button> : r.type === 'RANKED' ? <Button variant="cta" size="xl" onClick={() => void again()}>Tìm trận mới</Button> : <Rematch id={id} rival={r.rival.player.displayName} bot={bot} />}<Button asChild size="xl" variant="outline"><Link href={bot || r.type === 'PRIVATE' ? '/arena' : '/dashboard'}>{bot || r.type === 'PRIVATE' ? 'Về đấu trường' : 'Về tổng quan'}</Link></Button></div>{!!r.answers.length && <ReviewList answers={r.answers} />}</div>;
}
