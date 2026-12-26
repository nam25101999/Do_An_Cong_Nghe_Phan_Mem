'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, UserMinus, UserPlus, X } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Empty, Failed, Icon } from './bits';
import { Confirm } from './confirm';
import { FramedAvatar } from './framed-avatar';
import { Button } from './ui/button';
import { Skeleton } from './ui/skeleton';
import { api } from '@/lib/api';
import { MODE, num, RESULT, when, type Activity, type Friends, type Relation } from '@/lib/types';

export const useFriends = () => useQuery({ queryKey: ['friends'], queryFn: () => api<Friends>('/friends'), staleTime: 5000, refetchInterval: 10_000 });
export function useFriendAction() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ action, username }: { action: 'add' | 'accept' | 'remove'; username: string }) => action === 'add' ? api<{ relation: Relation }>('/friends', { body: { username } }) : api<{ relation: Relation }>(`/friends/${encodeURIComponent(username)}${action === 'accept' ? '/accept' : ''}`, { method: action === 'accept' ? 'POST' : 'DELETE', ...(action === 'accept' && { body: {} }) }),
    onSuccess: (r, { action }) => { toast.success(r.relation === 'friends' ? 'Hai bạn đã là bạn bè' : action === 'add' ? 'Đã gửi lời mời kết bạn' : 'Đã cập nhật danh sách bạn bè'); for (const key of ['friends', 'profile', 'notifications']) void client.invalidateQueries({ queryKey: [key] }); },
    onError: e => toast.error(e.message),
  });
}
export function FriendButton({ username, relation }: { username: string; relation: Relation }) {
  const { mutate, isPending } = useFriendAction(), run = (action: 'add' | 'accept' | 'remove') => mutate({ action, username });
  if (relation === 'none') return <Button disabled={isPending} onClick={() => run('add')}><UserPlus />Kết bạn</Button>;
  if (relation === 'received') return <Button disabled={isPending} onClick={() => run('accept')}><Check />Chấp nhận lời mời</Button>;
  if (relation === 'sent') return <Button variant="outline" disabled={isPending} onClick={() => run('remove')}><X />Rút lời mời</Button>;
  return <Confirm title="Hủy kết bạn?" text="Hai bên sẽ không còn thấy hoạt động của nhau." action="Hủy kết bạn" onConfirm={() => run('remove')}><Button variant="outline" disabled={isPending}><UserMinus />Hủy kết bạn</Button></Confirm>;
}
const line = (a: Activity) => a.kind === 'achievement' ? <>mở thành tựu <strong>{a.detail}</strong></> : a.kind === 'match' ? <>{a.result && <strong className={RESULT[a.result].className}>{RESULT[a.result].label.toLowerCase()}</strong>} {MODE[a.mode!]}{a.detail && <> với {a.detail}</>}</> : <>được <strong>{num(a.score!)}</strong> điểm ở {MODE[a.mode!]}</>;
export function FriendActivity({ limit = 15, invite }: { limit?: number; invite?: boolean }) {
  const { data, error, refetch } = useQuery({ queryKey: ['friends', 'activity'], queryFn: () => api<Activity[]>('/friends/activity'), staleTime: 10_000, refetchInterval: 60_000 });
  if (error) return <Failed error={error} retry={() => void refetch()} />;
  if (!data) return <Skeleton className="h-48" />;
  if (!data.length) return <Empty title="Chưa có hoạt động nào trong 7 ngày qua"><p className="text-sm text-muted-foreground">Ván, trận và thành tựu mới của bạn bè sẽ hiện ở đây.</p>{invite && <Button asChild size="sm" variant="outline"><Link href="/friends"><UserPlus />Tìm bạn</Link></Button>}</Empty>;
  return <ul className="panel grid gap-1 p-2.5">{data.slice(0, limit).map(a => <li key={a.id}><Link href={`/profile/${a.player.username}`} className="flex items-center gap-3 rounded-md p-2 transition-colors hover:bg-raised"><FramedAvatar player={a.player} fx={false} className="size-11" /><span className="min-w-0 flex-1 text-sm"><strong>{a.player.displayName}</strong> {line(a)}<span className="block text-xs text-muted-foreground">{when(a.at)}</span></span><Icon name={a.kind === 'achievement' ? 'medal' : a.kind === 'match' ? 'swords' : 'brain'} className="size-4 shrink-0 text-violet-soft" /></Link></li>)}</ul>;
}
