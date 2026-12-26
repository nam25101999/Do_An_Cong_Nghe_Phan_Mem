import { Tabs } from 'expo-router';
import { Gamepad2, Home, Swords, Trophy, Users, type LucideIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useArena } from '@/lib/arena';
import { color, font } from '@/lib/theme';

// Vừa đăng nhập xong thì mở trang Tổng quan.
export const unstable_settings = { initialRouteName: 'dashboard' };
const TABS: [string, string, LucideIcon][] = [['dashboard', 'Tổng quan', Home], ['arena', 'Đấu 1v1', Swords], ['play', 'Chơi', Gamepad2], ['leaderboard', 'Xếp hạng', Trophy], ['friends', 'Bạn bè', Users]];
export default function TabsLayout() {
  const { state } = useArena(), waiting = !!state?.searching || state?.match?.phase === 'waiting', { bottom } = useSafeAreaInsets();
  return <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.background }, tabBarActiveTintColor: color.violet, tabBarInactiveTintColor: color.muted, tabBarStyle: { backgroundColor: color.deep, borderTopColor: color.border, height: 62 + bottom, paddingTop: 4 }, tabBarItemStyle: { paddingHorizontal: 0 }, tabBarLabelStyle: { fontFamily: font.bold, fontSize: 11, lineHeight: 16, marginHorizontal: 0 }, tabBarBadgeStyle: { backgroundColor: color.cyan, color: color.background } }}>
    {TABS.map(([name, title, I]) => <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color: c, size }) => <I color={c as string} size={size} />, tabBarBadge: name === 'arena' && waiting ? '…' : undefined }} />)}</Tabs>;
}
