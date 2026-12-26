'use client';
import { Check, Swords, Trophy, UserPlus, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Empty, Failed, Loading, PageHead, SectionHead } from '@/components/bits';
import { AllyArt } from '@/components/mode-art';
import { FramedAvatar } from '@/components/framed-avatar';
import { FriendActivity, useFriendAction, useFriends } from '@/components/friends';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useArena } from '@/lib/arena';
import type { Friends, Player } from '@/lib/types';
import { useMe } from '@/lib/use-me';

function Row({ p, note, children }: { p: Player; note: React.ReactNode; children: React.ReactNode }) {
  return <li className="panel flex flex-wrap items-center gap-3 p-3 sm:px-4"><Link href={`/profile/${p.username}`} className="flex min-w-44 flex-1 items-center gap-3 hover:underline"><FramedAvatar player={p} fx={false} className="size-14" /><span className="min-w-0"><span className="block truncate font-display text-xl leading-tight font-bold">{p.displayName}</span><span className="block truncate text-sm text-muted-foreground">{note}</span></span></Link><span className="flex gap-2">{children}</span></li>;
}
export default function FriendsPage() {
  const { data, error, refetch } = useFriends(), { mutate, isPending } = useFriendAction(), { state, send, online } = useArena(), me = useMe().data!, router = useRouter(), [name, setName] = useState(''), [busy, setBusy] = useState(false);
  const code = state?.match?.phase === 'waiting' ? state.match.code : null;
  // Mời đấu: chưa có phòng thì tạo phòng trước rồi mời vào.
  const duel = async (f: Friends['friends'][number]) => { setBusy(true); if ((code || await send('room:create')) && await send('room:invite', { username: f.username })) router.push('/arena'); setBusy(false); };
  return <><PageHead title="Bạn bè" art={<AllyArt />} action={<Button asChild variant="outline"><Link href="/leaderboard?ban-be=1"><Trophy />Xếp hạng bạn bè</Link></Button>}>Thấy bạn bè đang chơi gì, ai đang trực tuyến và mời họ đấu.</PageHead>
    <div className="grid items-start gap-x-8 gap-y-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"><div className="grid gap-9">
      <form className="plate grid gap-2 p-5 sm:p-6" onSubmit={e => { e.preventDefault(); mutate({ action: 'add', username: name }, { onSuccess: () => setName('') }); }}><Label htmlFor="friend">Thêm bạn bằng tên đăng nhập</Label><div className="flex gap-2"><Input id="friend" value={name} onChange={e => setName(e.target.value)} maxLength={21} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="minhanh" className="h-12" /><Button type="submit" className="h-12" disabled={isPending || !name.trim()}><UserPlus />Mời</Button></div><p className="text-sm text-muted-foreground">Tên đăng nhập của bạn là <strong className="text-foreground">{me.username}</strong>.</p></form>
      {error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <Loading /> : <>
        {!!data.incoming.length && <section><SectionHead title="Lời mời đang chờ bạn" /><ul className="grid gap-2">{data.incoming.map(p => <Row key={p.username} p={p} note={`Cấp ${p.level}, hạng ${p.tier}`}><Button size="sm" disabled={isPending} onClick={() => mutate({ action: 'accept', username: p.username })}><Check />Chấp nhận</Button><Button size="sm" variant="ghost" disabled={isPending} onClick={() => mutate({ action: 'remove', username: p.username })}>Từ chối</Button></Row>)}</ul></section>}
        <section><SectionHead title={`Bạn bè${data.friends.length ? ` (${data.friends.length})` : ''}`} />{data.friends.length ? <ul className="grid gap-2">{data.friends.map(p => <Row key={p.username} p={p} note={<><span aria-hidden className={`mr-1.5 inline-block size-2 rounded-full ${p.online ? 'bg-good' : 'bg-input'}`} />{p.online ? 'Đang trực tuyến' : 'Ngoại tuyến'}, hạng {p.tier}</>}><Button size="sm" variant="outline" disabled={!p.online || !online || busy} onClick={() => void duel(p)}><Swords />Mời đấu</Button></Row>)}</ul> : <Empty title="Bạn chưa có người bạn nào"><p className="text-sm text-muted-foreground">Nhập tên đăng nhập ở trên, hoặc bấm Kết bạn trong hồ sơ của người khác.</p></Empty>}</section>
        {!!data.outgoing.length && <section><SectionHead title="Đã gửi lời mời" /><ul className="grid gap-2">{data.outgoing.map(p => <Row key={p.username} p={p} note="Đang chờ trả lời"><Button size="sm" variant="ghost" disabled={isPending} onClick={() => mutate({ action: 'remove', username: p.username })}><X />Rút lại</Button></Row>)}</ul></section>}</>}</div>
      <section><SectionHead title="Hoạt động gần đây" /><FriendActivity /></section></div></>;
}
