import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Screen } from '@/components/bits';
import { Emblem } from '@/components/logo';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { space } from '@/lib/theme';

export default function Home() {
  const router = useRouter();
  return <Screen contentStyle={styles.page}><View style={styles.hero}><Emblem size={132} /><Text variant="hero" center>Đấu trí, <Text variant="hero" tone="neon">không đấu may.</Text></Text><Text tone="muted" center>Giải đố IQ, logic, toán, thị giác, trí nhớ và kiến thức. Chơi một mình hoặc đấu 1v1 theo thời gian thực.</Text></View>
    <View style={styles.actions}><Button onPress={() => router.push('/register')}>Tạo tài khoản</Button><Button look="outline" onPress={() => router.push('/login')}>Đăng nhập</Button></View></Screen>;
}
const styles = StyleSheet.create({ page: { flexGrow: 1, justifyContent: 'center', gap: 48, maxWidth: 440 }, hero: { alignItems: 'center', gap: space.lg }, actions: { gap: space.md } });
