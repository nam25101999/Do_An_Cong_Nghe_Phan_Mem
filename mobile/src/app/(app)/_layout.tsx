import { Stack, usePathname, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Loading } from '@/components/bits';
import { ArenaProvider, useArena } from '@/lib/arena';
import { color } from '@/lib/theme';
import { useMe } from '@/lib/use-me';

// Mở app từ đường dẫn sâu thì vẫn có trang chính nằm dưới để quay lại.
export const unstable_settings = { initialRouteName: '(tabs)' };

function Shell() {
  const { state } = useArena(), path = usePathname(), router = useRouter(), phase = state?.match?.phase, live = !!phase && !['waiting', 'ended', 'cancelled'].includes(phase);
  // Trận bắt đầu khi đang ở trang nào cũng chuyển thẳng vào trận.
  useEffect(() => { if (live && path !== '/arena/match') router.push('/arena/match'); }, [live, path, router]);
  const still = { gestureEnabled: false } as const; // đang chơi thì không cho vuốt thoát nhầm
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.background } }}><Stack.Screen name="(tabs)" /><Stack.Screen name="game/[id]" options={still} /><Stack.Screen name="arena/match" options={still} /></Stack>;
}
export default function AppLayout() {
  const me = useMe().data;
  if (!me) return <Loading />; // vừa đăng xuất, đang chờ chuyển trang
  return <ArenaProvider key={me.id}><Shell /></ArenaProvider>;
}
