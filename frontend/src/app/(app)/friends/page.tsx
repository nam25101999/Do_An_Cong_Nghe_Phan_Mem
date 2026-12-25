'use client';
import { Check, Swords, Trophy, UserPlus, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Empty, Failed, Loading, PageHead } from '@/components/bits';
import { FramedAvatar } from '@/components/framed-avatar';
import { FriendActivity, useFriendAction, useFriends } from '@/components/friends';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useArena } from '@/lib/arena';
import type { Friends, Player } from '@/lib/types';
import { useMe } from '@/lib/use-me';

function Row({ p, note, children }: { p: Player; note: React.ReactNode; children: React.ReactNode }) {
  return <li className="flex flex-wrap items-center gap-3 p-3.5 sm:px-5"><Link href={`/profile/${p.username}`} className="flex min-w-44 flex-1 items-center gap-3 hover:underline"><FramedAvatar player={p} fx={false} className="size-12 text-2xl" /><span className="min-w-0"><span className="block truncate font-semibold">{p.displayName}</span><span className="block truncate text-sm text-muted-foreground">{note}</span></span></Link><span className="flex gap-2">{children}</span></li>;
}
export default function FriendsPage() {
  const { data, error, refetch } = useFriends(), { mutate, isPending } = useFriendAction(), { state, send, online } = useArena(), me = useMe().data!, router = useRouter(), [name, setName] = useState(''), [busy, setBusy] = useState(false);
  const code = state?.match?.phase === 'waiting' ? state.match.code : null;
  // Mời đấu: chưa có phòng thì tạo phòng trước rồi mời vào.
  const duel = async (f: Friends['friends'][number]) => { setBusy(true); if ((code || await send('room:create')) && await send('room:invite', { username: f.username })) router.push('/arena'); setBusy(false); };
  return <><PageHead title="Bạn bè" action={<Button asChild variant="outline"><Link href="/leaderboard?ban-be=1"><Trophy />Xếp hạng bạn bè</Link></Button>}>Thấy bạn bè đang chơi gì, ai đang trực tuyến và mời họ đấu.</PageHead>
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"><div className="grid gap-6">
      <form className="panel grid gap-2 p-5" onSubmit={e => { e.preventDefault(); mutate({ action: 'add', username: name }, { onSuccess: () => setName('') }); }}><Label htmlFor="friend">Thêm bạn bằng tên đăng nhập</Label><div className="flex gap-2"><Input id="friend" value={name} onChange={e => setName(e.target.value)} maxLength={21} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="minhanh" className="h-11" /><Button type="submit" className="h-11" disabled={isPending || !name.trim()}><UserPlus />Mời</Button></div><p className="text-sm text-muted-foreground">Tên đăng nhập của bạn là <strong className="text-foreground">{me.username}</strong>.</p></form>
      {error ? <Failed error={error} retry={() => void refetch()} /> : !data ? <Loading /> : <>
        {!!data.incoming.length && <section><h2 className="mb-3 text-xl font-semibold">Lời mời đang chờ bạn</h2><ul className="panel divide-y border-electric/50">{data.incoming.map(p => <Row key={p.username} p={p} note={`Cấp ${p.level}, hạng ${p.tier}`}><Button size="sm" disabled={isPending} onClick={() => mutate({ action: 'accept', username: p.username })}><Check />Chấp nhận</Button><Button size="sm" variant="ghost" disabled={isPending} onClick={() => mutate({ action: 'remove', username: p.username })}>Từ chối</Button></Row>)}</ul></section>}
        <section><h2 className="mb-3 text-xl font-semibold">Bạn bè{data.friends.length ? ` (${data.friends.length})` : ''}</h2>{data.friends.length ? <ul className="panel divide-y">{data.friends.map(p => <Row key={p.username} p={p} note={<><span aria-hidden className={`mr-1.5 inline-block size-2 rounded-full ${p.online ? 'bg-good' : 'bg-input'}`} />{p.online ? 'Đang trực tuyến' : 'Ngoại tuyến'}, hạng {p.tier}</>}><Button size="sm" variant="outline" disabled={!p.online || !online || busy} onClick={() => void duel(p)}><Swords />Mời đấu</Button></Row>)}</ul> : <Empty title="Bạn chưa có người bạn nào"><p className="text-sm text-muted-foreground">Nhập tên đăng nhập ở trên, hoặc bấm Kết bạn trong hồ sơ của người khác.</p></Empty>}</section>
        {!!data.outgoing.length && <section><h2 className="mb-3 text-xl font-semibold">Đã gửi lời mời</h2><ul className="panel divide-y">{data.outgoing.map(p => <Row key={p.username} p={p} note="Đang chờ trả lời"><Button size="sm" variant="ghost" disabled={isPending} onClick={() => mutate({ action: 'remove', username: p.username })}><X />Rút lại</Button></Row>)}</ul></section>}</>}</div>
      <section className="panel p-5"><h2 className="mb-3 text-xl font-semibold">Hoạt động gần đây</h2><FriendActivity /></section></div></>;
}
