import { BeVietnamPro_400Regular } from '@expo-google-fonts/be-vietnam-pro/400Regular';
import { BeVietnamPro_600SemiBold } from '@expo-google-fonts/be-vietnam-pro/600SemiBold';
import { SairaCondensed_700Bold } from '@expo-google-fonts/saira-condensed/700Bold';
import { SairaCondensed_800ExtraBold } from '@expo-google-fonts/saira-condensed/800ExtraBold';
import { focusManager, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { Failed, Screen } from '@/components/bits';
import { Toaster } from '@/components/toaster';
import { ApiError } from '@/lib/api';
import { loadToken } from '@/lib/session';
import { color, isWeb } from '@/lib/theme';
import { useMe } from '@/lib/use-me';

void SplashScreen.preventAutoHideAsync();
const client: QueryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: (count, e) => count < 2 && !(e instanceof ApiError && e.status >= 400 && e.status < 500) } },
  // Phiên hết hạn giữa chừng: kiểm tra lại để đưa về trang đăng nhập.
  queryCache: new QueryCache({ onError: (e, q) => { if (e instanceof ApiError && e.status === 401 && q.queryKey[0] !== 'me') void client.invalidateQueries({ queryKey: ['me'] }); } }),
});

function Routes() {
  const { data: me, error, isPending, refetch } = useMe();
  useEffect(() => { if (!isPending) void SplashScreen.hideAsync(); }, [isPending]);
  if (isPending) return null;
  if (error && me === undefined) return <Screen contentStyle={{ flexGrow: 1, justifyContent: 'center' }}><Failed error={error} retry={refetch} /></Screen>;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.background } }}>
    <Stack.Protected guard={!!me}><Stack.Screen name="(app)" /></Stack.Protected>
    <Stack.Protected guard={!me}><Stack.Screen name="index" /><Stack.Screen name="login" /><Stack.Screen name="register" /></Stack.Protected></Stack>;
}
export default function RootLayout() {
  const [fonts, fontError] = useFonts({ BeVietnamPro_400Regular, BeVietnamPro_600SemiBold, SairaCondensed_700Bold, SairaCondensed_800ExtraBold }), [session, setSession] = useState(false);
  useEffect(() => { void loadToken().finally(() => setSession(true)); }, []);
  // Quay lại app thì làm mới dữ liệu cũ, giống lúc quay lại tab trên trình duyệt.
  useEffect(() => { if (isWeb) return; const s = AppState.addEventListener('change', status => focusManager.setFocused(status === 'active')); return () => s.remove(); }, []);
  if (!(fonts || fontError) || !session) return null; // phông hỏng thì vẫn mở app bằng phông của máy
  return <QueryClientProvider client={client}><StatusBar style="light" /><Routes /><Toaster /></QueryClientProvider>;
}
