import { useRouter } from 'expo-router';
import { Check, Swords, UserPlus, X } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Empty, Failed, Loading, PlayerRow, Screen, Section } from '@/components/bits';
import { useFriendAction, useFriends } from '@/components/friends';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useArena } from '@/lib/arena';
import { space } from '@/lib/theme';

export default function FriendsPage() {
  const { data, error, refetch } = useFriends(), { mutate, isPending } = useFriendAction(), { state, send, online } = useArena(), router = useRouter(), [name, setName] = useState(''), [busy, setBusy] = useState(false);
  const code = state?.match?.phase === 'waiting' ? state.match.code : null, add = () => mutate({ action: 'add', username: name.trim().toLowerCase() }, { onSuccess: () => setName('') });
  // Mời đấu: chưa có phòng thì tạo phòng trước rồi mời vào.
  const duel = async (username: string) => { setBusy(true); if ((code || await send('room:create')) && await send('room:invite', { username })) router.navigate('/arena'); setBusy(false); };
  return <Screen title="Bạn bè" text="Xem ai đang trực tuyến và mời họ đấu." refresh={refetch}>
    <Card><Input label="Thêm bạn bằng tên đăng nhập" value={name} onChangeText={setName} maxLength={21} autoCapitalize="none" autoCorrect={false} placeholder="minhanh" onSubmitEditing={() => { if (name.trim()) add(); }} /><Button small icon={UserPlus} disabled={!name.trim()} busy={isPending} onPress={add}>Kết bạn</Button></Card>
    {error ? <Failed error={error} retry={refetch} /> : !data ? <Loading /> : <>
      {!!data.incoming.length && <Section title="Lời mời đang chờ bạn">{data.incoming.map(p => <PlayerRow key={p.username} player={p} note={`Cấp ${p.level}, hạng ${p.tier}`} right={<View style={styles.row}><Button small icon={Check} label={`Chấp nhận ${p.displayName}`} disabled={isPending} onPress={() => mutate({ action: 'accept', username: p.username })} /><Button small look="outline" icon={X} label={`Từ chối ${p.displayName}`} disabled={isPending} onPress={() => mutate({ action: 'remove', username: p.username })} /></View>} />)}</Section>}
      <Section title="Danh sách">{data.friends.length ? data.friends.map(p => <PlayerRow key={p.username} player={p} note={`${p.online ? 'Đang trực tuyến' : 'Ngoại tuyến'}, hạng ${p.tier}`} right={<Button small look={p.online ? 'cta' : 'outline'} icon={Swords} label={`Mời ${p.displayName} đấu`} disabled={!p.online || !online || busy} onPress={() => void duel(p.username)} />} />) : <Empty title="Bạn chưa có bạn bè nào" text="Nhập tên đăng nhập của bạn mình ở trên để gửi lời mời." />}</Section>
      {!!data.outgoing.length && <Section title="Đã gửi lời mời">{data.outgoing.map(p => <PlayerRow key={p.username} player={p} note="Đang chờ trả lời" right={<Button small look="ghost" disabled={isPending} onPress={() => mutate({ action: 'remove', username: p.username })}>Rút lại</Button>} />)}</Section>}</>}</Screen>;
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: space.sm } });
