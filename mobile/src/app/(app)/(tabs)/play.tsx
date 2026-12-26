import { useRouter } from 'expo-router';
import { Play as PlayIcon, RotateCcw } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Failed, Icon, Loading, Screen, Section } from '@/components/bits';
import { ModeCards } from '@/components/mode-cards';
import { useStartGame } from '@/components/start-game';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useCategories, useUnfinished } from '@/lib/queries';
import { color, fade, radius, space } from '@/lib/theme';
import { DIFFICULTY, MODE, num, type Difficulty } from '@/lib/types';

function Choice({ on, icon, children, onPress }: { on: boolean; icon?: string; children: string; onPress: () => void }) {
  return <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={onPress} style={[styles.choice, on && styles.on]}>{icon && <Icon name={icon} size={18} tone={on ? 'good' : 'muted'} />}<Text variant="strong">{children}</Text></Pressable>;
}
export default function Play() {
  const router = useRouter(), [category, setCategory] = useState<string | null>(null), [difficulty, setDifficulty] = useState<Difficulty | null>(null), start = useStartGame(), unfinished = useUnfinished(), game = unfinished.data?.game, { data, error, refetch } = useCategories();
  return <Screen title="Chơi" text="Mọi chế độ đều cộng XP. Đúng liên tiếp và trả lời nhanh thì nhiều điểm hơn." refresh={() => Promise.all([refetch(), unfinished.refetch()])}>
    {game && <Card tone="gold"><Text variant="name">Ván dở: {MODE[game.mode]}</Text><Text tone="muted">Câu {game.index + 1}, {num(game.score)} điểm. Bắt đầu ván mới thì ván này dừng lại.</Text><Button look="outline" icon={RotateCcw} onPress={() => router.push(`/game/${game.id}`)}>Chơi tiếp</Button></Card>}
    <Card tone="good"><Text variant="title">Chơi đơn</Text>{error ? <Failed error={error} retry={refetch} /> : !data ? <Loading /> : <>
      <Text variant="strong" tone="muted">Chủ đề</Text><View accessibilityRole="radiogroup" style={styles.wrap}><Choice on={!category} icon="star" onPress={() => setCategory(null)}>Tất cả</Choice>{data.map(c => <Choice key={c.slug} on={category === c.slug} icon={c.icon} onPress={() => setCategory(c.slug)}>{c.name}</Choice>)}</View>
      <Text variant="strong" tone="muted">Độ khó</Text><View accessibilityRole="radiogroup" style={styles.wrap}><Choice on={!difficulty} onPress={() => setDifficulty(null)}>Trộn lẫn</Choice>{(Object.keys(DIFFICULTY) as Difficulty[]).map(d => <Choice key={d} on={difficulty === d} onPress={() => setDifficulty(d)}>{DIFFICULTY[d].label}</Choice>)}</View>
      <Button icon={PlayIcon} busy={start.isPending} onPress={() => start.mutate({ mode: 'SOLO', category, difficulty })}>Bắt đầu 10 câu</Button></>}</Card>
    <Section title="Chế độ khác"><ModeCards /></Section></Screen>;
}
const styles = StyleSheet.create({ wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }, choice: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44, paddingHorizontal: space.md, borderRadius: radius.md, borderWidth: 1.5, borderColor: color.border, backgroundColor: color.deep }, on: { borderColor: color.good, backgroundColor: fade(color.good, 0.14) } });
