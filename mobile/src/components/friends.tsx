import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, UserMinus, UserPlus, X } from 'lucide-react-native';
import { useState } from 'react';
import { Confirm } from './confirm';
import { Button } from './ui/button';
import { api } from '@/lib/api';
import { toast } from '@/lib/toast';
import type { Friends, Relation } from '@/lib/types';

export const useFriends = () => useQuery({ queryKey: ['friends'], queryFn: () => api<Friends>('/friends'), staleTime: 10_000, refetchInterval: 30_000 });
export function useFriendAction() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ action, username }: { action: 'add' | 'accept' | 'remove'; username: string }) => action === 'add' ? api<{ relation: Relation }>('/friends', { body: { username } }) : api<{ relation: Relation }>(`/friends/${encodeURIComponent(username)}${action === 'accept' ? '/accept' : ''}`, action === 'accept' ? { body: {} } : { method: 'DELETE' }),
    onSuccess: (r, { action }) => { toast.success(r.relation === 'friends' ? 'Hai bạn đã là bạn bè' : action === 'add' ? 'Đã gửi lời mời kết bạn' : 'Đã cập nhật danh sách bạn bè'); for (const key of ['friends', 'profile', 'notifications']) void client.invalidateQueries({ queryKey: [key] }); },
    onError: e => toast.error(e.message),
  });
}
export function FriendButton({ username, relation }: { username: string; relation: Relation }) {
  const { mutate, isPending } = useFriendAction(), [asking, setAsking] = useState(false), run = (action: 'add' | 'accept' | 'remove') => mutate({ action, username });
  if (relation === 'none') return <Button icon={UserPlus} busy={isPending} onPress={() => run('add')}>Kết bạn</Button>;
  if (relation === 'received') return <Button icon={Check} busy={isPending} onPress={() => run('accept')}>Chấp nhận lời mời</Button>;
  if (relation === 'sent') return <Button look="outline" icon={X} busy={isPending} onPress={() => run('remove')}>Rút lời mời</Button>;
  return <><Button look="outline" icon={UserMinus} busy={isPending} onPress={() => setAsking(true)}>Hủy kết bạn</Button><Confirm open={asking} onClose={() => setAsking(false)} title="Hủy kết bạn?" text="Hai bên sẽ không còn thấy hoạt động của nhau." action="Hủy kết bạn" onConfirm={() => run('remove')} /></>;
}
