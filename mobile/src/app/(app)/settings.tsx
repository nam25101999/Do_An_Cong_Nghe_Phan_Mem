import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LogOut } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Failed, Loading, Screen } from '@/components/bits';
import { AvatarArt, AVATARS } from '@/components/avatar-art';
import { FramedAvatar } from '@/components/framed-avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { api, signIn } from '@/lib/api';
import { useFrames } from '@/lib/queries';
import { setToken } from '@/lib/session';
import { color, fade, radius, space } from '@/lib/theme';
import { toast } from '@/lib/toast';
import { num, type Me } from '@/lib/types';
import { useMe, useSetMe } from '@/lib/use-me';

const secret = { secureTextEntry: true, autoCapitalize: 'none', autoCorrect: false, maxLength: 128 } as const;
const ErrorText = ({ error }: { error: Error | null }) => error && <Text accessibilityRole="alert" tone="bad">{error.message}</Text>;
function Profile({ me }: { me: Me }) {
  const client = useQueryClient(), frames = useFrames(), [name, setName] = useState(me.displayName), [avatar, setAvatar] = useState(me.avatar), [frame, setFrame] = useState(me.frame);
  const save = useMutation({ mutationFn: () => api<{ user: Me }>('/players/me', { method: 'PATCH', body: { displayName: name, avatar, frame } }), onSuccess: ({ user }) => { client.setQueryData(['me'], user); void client.invalidateQueries({ queryKey: ['profile'] }); toast.success('Đã lưu hồ sơ'); } });
  return <Card tone="neon"><View style={styles.row}><FramedAvatar player={{ avatar, frame, tier: me.tier }} size={88} /><View style={styles.flex}><Text variant="title">Hồ sơ</Text><Text variant="small" tone="muted">Người khác thấy bạn như thế này.</Text></View></View>
    <Input label="Tên hiển thị" value={name} onChangeText={setName} maxLength={40} />
    <Text variant="strong">Ảnh đại diện</Text><View accessibilityRole="radiogroup" style={styles.wrap}>{Object.entries(AVATARS).map(([key, a]) => <Pressable key={key} accessibilityRole="radio" accessibilityLabel={a.name} accessibilityState={{ checked: avatar === key }} onPress={() => setAvatar(key)} style={[styles.avatar, avatar === key && styles.on]}><AvatarArt name={key} size={54} /></Pressable>)}</View>
    <Text variant="strong">Khung avatar</Text>{frames.error ? <Failed error={frames.error} retry={frames.refetch} /> : !frames.data ? <Loading /> : <View accessibilityRole="radiogroup" style={styles.wrap}>{frames.data.map(f => <Pressable key={f.code} accessibilityRole="radio" accessibilityLabel={`${f.name}. ${f.hint}`} accessibilityState={{ checked: frame === f.code, disabled: !f.unlocked }} disabled={!f.unlocked} onPress={() => setFrame(f.code)} style={[styles.frame, frame === f.code && styles.on]}><FramedAvatar player={{ avatar, frame: f.code, tier: me.tier }} size={58} dim={!f.unlocked} /><Text variant="strong" center>{f.name}</Text><Text variant="small" tone="muted" center>{f.unlocked ? 'Đã mở' : `${f.hint} (${num(f.progress)}/${num(f.threshold)})`}</Text></Pressable>)}</View>}
    <ErrorText error={save.error} /><Button busy={save.isPending} onPress={() => save.mutate()}>Lưu hồ sơ</Button></Card>;
}
function Password() {
  const client = useQueryClient(), [current, setCurrent] = useState(''), [next, setNext] = useState('');
  const change = useMutation({ mutationFn: () => signIn('/auth/password', { current, next }), onSuccess: user => { client.setQueryData(['me'], user); setCurrent(''); setNext(''); toast.success('Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất.'); } });
  return <Card><Text variant="title">Đổi mật khẩu</Text><Input label="Mật khẩu hiện tại" value={current} onChangeText={setCurrent} autoComplete="current-password" {...secret} /><Input label="Mật khẩu mới" hint="Ít nhất 8 ký tự" value={next} onChangeText={setNext} autoComplete="new-password" {...secret} /><ErrorText error={change.error} /><Button look="outline" disabled={!current || !next} busy={change.isPending} onPress={() => change.mutate()}>Đổi mật khẩu</Button></Card>;
}
function DeleteAccount({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(false), [password, setPassword] = useState(''), close = () => { setOpen(false); setPassword(''); remove.reset(); };
  const remove = useMutation({ mutationFn: () => api('/auth/delete', { body: { password } }), onSuccess: () => { setOpen(false); onDone(); toast.success('Tài khoản của bạn đã được xóa'); } });
  return <Card><Text variant="title">Xóa tài khoản</Text><Text tone="muted">Xóa tên, email và thứ hạng của bạn. Không khôi phục được.</Text><Button look="danger" onPress={() => setOpen(true)}>Xóa tài khoản</Button>
    <Dialog open={open} onClose={close} title="Xóa tài khoản vĩnh viễn?" text="Tên, email, thứ hạng và nhiệm vụ của bạn sẽ bị xóa. Các trận đã đấu vẫn còn trong lịch sử của đối thủ dưới tên “Người chơi đã xóa”."><Input label="Nhập mật khẩu để xác nhận" value={password} onChangeText={setPassword} autoComplete="current-password" {...secret} /><ErrorText error={remove.error} /><Button look="danger" disabled={!password} busy={remove.isPending} onPress={() => remove.mutate()}>Xóa vĩnh viễn</Button><Button look="ghost" onPress={close}>Giữ tài khoản</Button></Dialog></Card>;
}
export default function SettingsPage() {
  const me = useMe().data, setMe = useSetMe(), leave = () => { void setToken(null); setMe(null); };
  const logout = useMutation({ mutationFn: () => api('/auth/logout', { method: 'POST' }), onSuccess: leave, onError: e => toast.error(e.message) });
  if (!me) return null;
  return <Screen back title="Cài đặt"><Profile me={me} /><Password /><Button look="outline" icon={LogOut} busy={logout.isPending} onPress={() => logout.mutate()}>Đăng xuất</Button>{me.role !== 'ADMIN' && <DeleteAccount onDone={leave} />}</Screen>;
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: space.lg }, flex: { flex: 1 }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }, avatar: { borderWidth: 2, borderColor: 'transparent', borderRadius: radius.md, overflow: 'hidden', padding: 3 }, frame: { width: '47%', flexGrow: 1, alignItems: 'center', gap: space.xs, padding: space.md, borderWidth: 2, borderColor: color.border, borderRadius: radius.md }, on: { borderColor: color.neon, backgroundColor: fade(color.primary, 0.22) } });
