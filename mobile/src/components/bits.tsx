import { useRouter } from 'expo-router';
import { BookOpen, Brain, BrainCircuit, Calculator, CalendarDays, ChevronLeft, ChevronRight, Crown, Eye, Flame, Gamepad2, Heart, Infinity as InfinityIcon, Medal, Puzzle, Rocket, Shield, Star, Swords, Trophy, Zap, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FramedAvatar } from './framed-avatar';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Text } from './ui/text';
import { color, fade, radius, space, type Tone } from '@/lib/theme';
import { DIFFICULTY, type Difficulty, type Player, type Unlocked } from '@/lib/types';

// Tên biểu tượng do máy chủ gửi, giống bảng ICONS trong frontend/src/components/bits.tsx.
const ICONS: Record<string, LucideIcon> = { memory: BrainCircuit, brain: Brain, puzzle: Puzzle, calculator: Calculator, eye: Eye, book: BookOpen, swords: Swords, gamepad: Gamepad2, medal: Medal, flame: Flame, zap: Zap, star: Star, calendar: CalendarDays, heart: Heart, infinity: InfinityIcon, trophy: Trophy, crown: Crown, shield: Shield, rocket: Rocket };
export function Icon({ name, size = 22, tone = 'text' }: { name: string; size?: number; tone?: Tone }) { const I = ICONS[name] ?? Star; return <I size={size} color={color[tone]} />; }
export const IconTile = ({ name, tone, size = 46 }: { name: string; tone: Tone; size?: number }) => <View style={[styles.tile, { width: size, height: size, backgroundColor: fade(color[tone], 0.16), borderColor: fade(color[tone], 0.5) }]}><Icon name={name} tone={tone} size={size * 0.5} /></View>;

// Khung chung của mọi trang: chừa tai thỏ, kéo xuống để tải lại, tab thì không cần nút quay lại.
export function Screen({ title, text, back, refresh, children, contentStyle }: { title?: string; text?: string; back?: boolean; refresh?: () => Promise<unknown>; children: React.ReactNode; contentStyle?: StyleProp<ViewStyle> }) {
  const router = useRouter(), [pulling, setPulling] = useState(false);
  const pull = refresh && (() => { setPulling(true); void refresh().finally(() => setPulling(false)); });
  return <SafeAreaView edges={back ? ['top', 'bottom', 'left', 'right'] : ['top', 'left', 'right']} style={styles.screen}>
    {back && <View style={styles.bar}><Button small look="ghost" icon={ChevronLeft} label="Quay lại" onPress={() => (router.canGoBack() ? router.back() : router.replace('/dashboard'))} /></View>}
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, back && { paddingTop: 0 }, contentStyle]} refreshControl={pull ? <RefreshControl refreshing={pulling} onRefresh={pull} tintColor={color.neon} colors={[color.primary]} /> : undefined}>
      {title && <View style={styles.head}><Text variant="hero">{title}</Text>{text && <Text tone="muted">{text}</Text>}</View>}{children}</ScrollView></SafeAreaView>;
}
export const Loading = () => <View accessibilityLabel="Đang tải" style={styles.center}><ActivityIndicator size="large" color={color.neon} /></View>;
export const Failed = ({ error, retry }: { error: Error; retry?: () => unknown }) => <Card tone="bad"><Text variant="name">Chưa tải được</Text><Text tone="muted">{error.message}</Text>{retry && <Button small look="outline" onPress={() => void retry()}>Thử lại</Button>}</Card>;
export const Empty = ({ title, text }: { title: string; text?: string }) => <Card style={styles.empty}><Text variant="name" center>{title}</Text>{text && <Text variant="small" tone="muted" center>{text}</Text>}</Card>;
export const Section = ({ title, link, onLink, children }: { title: string; link?: string; onLink?: () => void; children: React.ReactNode }) => <View style={styles.section}><View style={styles.sectionHead}><Text variant="title" style={styles.flex}>{title}</Text>{link && <Pressable accessibilityRole="link" onPress={onLink} hitSlop={12} style={styles.row}><Text variant="strong" tone="violet">{link}</Text><ChevronRight size={16} color={color.violet} /></Pressable>}</View>{children}</View>;
export function Bar({ label, value, max, tone = 'neon' }: { label: string; value: number; max: number; tone?: Tone }) {
  const p = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(p * 100) }} style={styles.bar2}><View style={{ width: `${p * 100}%`, height: '100%', borderRadius: radius.full, backgroundColor: color[tone] }} /></View>;
}
export const Stat = ({ label, value }: { label: string; value: string | number }) => <View accessible style={styles.stat}><Text variant="title" numberOfLines={1} adjustsFontSizeToFit>{value}</Text><Text variant="small" tone="muted" center>{label}</Text></View>;
export const Tag = ({ children, tone }: { children: string; tone: Tone }) => <View style={[styles.tag, { borderColor: fade(color[tone], 0.5) }]}><Text variant="small" tone={tone}>{children}</Text></View>;
export const DifficultyTag = ({ value }: { value: Difficulty }) => <Tag tone={DIFFICULTY[value].tone}>{DIFFICULTY[value].label}</Tag>;
export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: readonly (readonly [T, string])[] }) {
  return <View accessibilityRole="tablist" style={styles.tabs}>{items.map(([key, label]) => <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: key === value }} onPress={() => onChange(key)} style={[styles.tab, key === value && styles.tabOn]}><Text variant="strong" tone={key === value ? 'white' : 'muted'} numberOfLines={1}>{label}</Text></Pressable>)}</View>;
}
export function PlayerRow({ player, note, left, right, mine }: { player: Pick<Player, 'username' | 'displayName' | 'avatar'> & Partial<Player>; note?: string; left?: React.ReactNode; right?: React.ReactNode; mine?: boolean }) {
  const router = useRouter();
  return <Pressable accessibilityRole="link" accessibilityLabel={`${player.displayName}${note ? `, ${note}` : ''}`} onPress={() => router.push(`/profile/${player.username}`)} style={({ pressed }) => [styles.player, mine && { borderColor: color.neon }, pressed && { backgroundColor: color.raised }]}>{left}<FramedAvatar player={{ avatar: player.avatar, frame: player.frame ?? 'rank', tier: player.tier ?? '' }} size={42} /><View style={styles.flex}><Text variant="strong" numberOfLines={1}>{player.displayName}</Text>{note && <Text variant="small" tone="muted" numberOfLines={1}>{note}</Text>}</View>{right}</Pressable>;
}
// Hình của câu hỏi là chữ: hàng cách nhau bằng dấu /, ô cách nhau bằng khoảng trắng.
export function Figure({ value }: { value: string }) {
  const rows = value.split('/').map(r => r.trim().split(/\s+/)), wide = Math.max(...rows.map(r => r.length)), size = wide > 6 ? 34 : 44;
  return <View accessible accessibilityRole="image" accessibilityLabel={`Hình: ${value.replaceAll('/', ', hàng tiếp theo:')}`} style={styles.figure}>{rows.map((row, y) => <View key={y} style={styles.figureRow}>{row.map((cell, x) => { const sign = /^[+=×−]$/.test(cell), ask = cell === '?'; return <View key={x} style={[styles.cell, { minWidth: sign ? 22 : size, height: size }, sign ? styles.sign : ask && styles.ask]}><Text variant="name" tone={ask ? 'cyan' : sign ? 'muted' : 'text'} allowFontScaling={false} style={{ fontSize: size * 0.5, lineHeight: size * 0.8 }}>{cell}</Text></View>; })}</View>)}</View>;
}
export function UnlockedList({ items }: { items: Unlocked[] }) {
  if (!items.length) return null;
  return <Section title="Thành tựu vừa mở">{items.map(u => <Card key={u.code} tone="gold" style={styles.row}><IconTile name={u.icon} tone="gold" /><View style={styles.flex}><Text variant="name">{u.name}</Text><Text variant="small" tone="muted">{u.description}</Text></View><Text variant="name" tone="gold">+{u.xpReward} XP</Text></Card>)}</Section>;
}
export const Rules = ({ items }: { items: string[] }) => <Card>{items.map(r => <View key={r} style={styles.rule}><View style={styles.bullet} /><Text tone="muted" style={styles.flex}>{r}</Text></View>)}</Card>;
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.background }, content: { padding: space.lg, paddingBottom: space.xxl, gap: space.xl, width: '100%', maxWidth: 680, alignSelf: 'center' }, bar: { flexDirection: 'row', paddingHorizontal: space.xs }, head: { gap: space.xs },
  center: { paddingVertical: 80, alignItems: 'center' }, empty: { alignItems: 'center', paddingVertical: space.xl }, section: { gap: space.md }, sectionHead: { flexDirection: 'row', alignItems: 'center', gap: space.md }, row: { flexDirection: 'row', alignItems: 'center' }, flex: { flex: 1, minWidth: 0 },
  tile: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, borderWidth: 1 }, bar2: { height: 9, borderRadius: radius.full, backgroundColor: color.deep, overflow: 'hidden', borderWidth: 1, borderColor: color.border },
  stat: { flex: 1, minWidth: 92, alignItems: 'center', backgroundColor: color.deep, borderRadius: radius.md, paddingVertical: space.md, paddingHorizontal: space.xs }, tag: { borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: space.sm, paddingVertical: 1 },
  tabs: { flexDirection: 'row', backgroundColor: color.deep, borderRadius: radius.md, padding: 3 }, tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, paddingHorizontal: space.xs }, tabOn: { backgroundColor: color.primary },
  player: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: color.card, borderWidth: 1, borderColor: color.border, borderRadius: radius.md, padding: space.md, minHeight: 64 },
  figure: { gap: 6, alignItems: 'center' }, figureRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }, cell: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, paddingHorizontal: 5, backgroundColor: color.raised, borderWidth: 1, borderColor: color.border }, sign: { backgroundColor: 'transparent', borderColor: 'transparent', paddingHorizontal: 0 }, ask: { borderStyle: 'dashed', borderColor: color.cyan, borderWidth: 2 },
  rule: { flexDirection: 'row', gap: space.md }, bullet: { width: 7, height: 7, borderRadius: 2, marginTop: 8, backgroundColor: color.neon, transform: [{ rotate: '45deg' }] },
});
