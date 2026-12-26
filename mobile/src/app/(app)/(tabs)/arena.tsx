import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams } from 'expo-router';
import { Bot, Copy, Share2, Swords } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, View } from 'react-native';
import { PlayerRow, Rules, Screen, Section } from '@/components/bits';
import { FramedAvatar } from '@/components/framed-avatar';
import { useFriends } from '@/components/friends';
import { RankBadge } from '@/components/rank-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { keepLevel, lastLevel, useArena } from '@/lib/arena';
import { RULES } from '@/lib/modes';
import { color, font, space } from '@/lib/theme';
import { toast } from '@/lib/toast';
import { num } from '@/lib/types';
import { useMe } from '@/lib/use-me';

const BOTS = [['EASY', 'Dễ'], ['NORMAL', 'Vừa'], ['HARD', 'Khó']] as const;
function Waited({ from, at }: { from: number; at: number }) {
  const [now, setNow] = useState(at);
  useEffect(() => { const t = setInterval(() => setNow(performance.now()), 500); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.floor((from + now - at) / 1000));
  return <Text variant="score">{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</Text>;
}
// Bạn bè đang trực tuyến, để mời thẳng vào phòng đang mở.
function InviteFriends() {
  const list = useFriends().data?.friends.filter(f => f.online) ?? [], { send } = useArena(), [sent, setSent] = useState<string[]>([]);
  if (!list.length) return <Text variant="small" tone="muted" center>Bạn bè đang trực tuyến sẽ hiện ở đây để bạn mời nhanh.</Text>;
  return <Section title="Mời bạn đang trực tuyến">{list.slice(0, 6).map(f => <PlayerRow key={f.username} player={f} right={<Button small look="outline" onPress={async () => { if (await send('room:invite', { username: f.username })) setSent(s => [...s, f.username]); }}>{sent.includes(f.username) ? 'Mời lại' : 'Mời'}</Button>} />)}</Section>;
}
export default function ArenaPage() {
  const { state, receivedAt, online, send, clear } = useArena(), me = useMe().data, { ma } = useLocalSearchParams<{ ma?: string }>(), [busy, setBusy] = useState(false), [code, setCode] = useState('');
  const match = state?.match, off = busy || !online, run = async (event: string, body?: unknown) => { setBusy(true); await send(event, body); setBusy(false); };
  useEffect(() => { if (ma) setCode(ma.toUpperCase().slice(0, 6)); }, [ma]); // mở từ đường dẫn mời
  useEffect(() => { if (match?.phase === 'cancelled') { toast(match.note ?? 'Phòng đã đóng'); clear(); } }, [match, clear]);
  if (!me) return null;
  if (!state) return <Screen contentStyle={styles.middle}><ActivityIndicator size="large" color={color.electric} /><Text center>Đang kết nối đấu trường</Text></Screen>;
  if (state.searching) return <Screen contentStyle={styles.middle}><Text variant="hero" center>Đang tìm đối thủ</Text><FramedAvatar player={me} size={120} /><Waited from={state.searching.waitedMs} at={receivedAt} />
    <Text tone="muted" center>Ưu tiên người có điểm hạng gần {num(me.rating)}. Chờ càng lâu, phạm vi tìm càng rộng. Bạn có thể xem trang khác trong lúc chờ.</Text>
    <View style={styles.wide}><Button icon={Bot} disabled={off} onPress={() => run('practice:start', { level: lastLevel() })}>Đấu tập với máy</Button><Button look="outline" disabled={off} onPress={() => run('queue:leave')}>Hủy tìm trận</Button></View></Screen>;
  // Trận giải đấu và trận với máy không có mã phòng, chỉ chờ bên kia kết nối.
  if (match?.phase === 'waiting' && !match.code) return <Screen contentStyle={styles.middle}><ActivityIndicator size="large" color={color.cyan} /><Text variant="title" center>Đang chờ đối thủ vào trận</Text><Text tone="muted" center>Trận bắt đầu ngay khi cả hai đã kết nối.</Text></Screen>;
  if (match?.phase === 'waiting') { const room = match.code!; return <Screen title="Phòng của bạn" text="Gửi mã này cho bạn bè. Trận bắt đầu ngay khi họ vào.">
    <Card tone="neon" style={styles.room}><Text accessibilityLabel={`Mã phòng ${room.split('').join(' ')}`} variant="score" tone="cyan" style={styles.code} numberOfLines={1} adjustsFontSizeToFit>{room}</Text>
      <View style={styles.wide}><Button icon={Share2} onPress={() => void Share.share({ message: `Vào đấu 1v1 với mình trên Brain Arena nhé. Mã phòng: ${room}` }).catch(() => {})}>Gửi lời mời</Button><Button look="outline" icon={Copy} onPress={() => void Clipboard.setStringAsync(room).then(() => toast.success('Đã chép mã phòng'))}>Chép mã</Button></View></Card>
    <InviteFriends /><Button look="ghost" disabled={busy} onPress={() => run('room:leave')}>Đóng phòng</Button></Screen>; }
  return <Screen title="Đấu trường 1v1" text="7 câu, hai người cùng đề. Đúng và nhanh hơn thì nhiều điểm hơn.">
    {!online && <Card tone="gold"><Text>Mất kết nối, đang thử lại.</Text></Card>}
    <Card tone="electric"><View style={styles.row}><RankBadge tier={me.tier} size={72} /><View style={styles.flex}><Text variant="title">Đấu hạng</Text><Text tone="muted">Hạng {me.tier}, {num(me.rating)} điểm hạng</Text></View></View><Text tone="muted">Gặp người có trình độ gần bạn. Thắng thì tăng điểm hạng, thua thì giảm.</Text><Button icon={Swords} disabled={off} onPress={() => run('queue:join')}>Tìm trận</Button></Card>
    <Card tone="neon"><Text variant="title">Chơi với bạn bè</Text><Text tone="muted">Có XP, không ảnh hưởng điểm hạng.</Text><Button disabled={off} onPress={() => run('room:create')}>Tạo phòng</Button>
      <Input label="Hoặc nhập mã phòng" value={code} onChangeText={v => setCode(v.toUpperCase())} maxLength={6} autoCapitalize="characters" autoCorrect={false} placeholder="ABC234" style={styles.codeInput} /><Button look="outline" disabled={off || code.trim().length < 6} onPress={() => run('room:join', { code: code.trim() })}>Vào phòng</Button></Card>
    <Card tone="good"><Text variant="title">Luyện tập với máy</Text><Text tone="muted">Vào trận ngay, không cần chờ. Có XP, không đổi điểm hạng.</Text><View style={styles.row}>{BOTS.map(([level, label]) => <Button key={level} small look="outline" label={`Máy ${label.toLowerCase()}`} disabled={off} style={styles.flex} onPress={() => { keepLevel(level); void run('practice:start', { level }); }}>{label}</Button>)}</View></Card>
    <Section title="Luật đấu hạng"><Rules items={RULES.ranked} /></Section></Screen>;
}
const styles = StyleSheet.create({ middle: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: space.lg }, wide: { alignSelf: 'stretch', gap: space.md }, room: { alignItems: 'center', gap: space.lg }, code: { letterSpacing: 8 }, row: { flexDirection: 'row', alignItems: 'center', gap: space.md }, flex: { flex: 1 }, codeInput: { fontFamily: font.heavy, fontSize: 24, letterSpacing: 5 } });
