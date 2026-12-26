import { Check, Clock, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { DifficultyTag, Figure, Section } from './bits';
import { ReportButton } from './report-button';
import { Card } from './ui/card';
import { Text } from './ui/text';
import { color, space } from '@/lib/theme';
import { num, type Review } from '@/lib/types';

function Item({ a, i }: { a: Review; i: number }) {
  const [open, setOpen] = useState(false), tone = a.correct ? 'good' : a.choice === null ? 'gold' : 'bad', I = a.correct ? Check : a.choice === null ? Clock : X;
  return <Card style={[styles.card, { borderLeftColor: color[tone] }]}><Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`Câu ${i + 1}, ${a.correct ? 'đúng' : a.choice === null ? 'hết giờ' : 'sai'}. ${a.text}`} onPress={() => setOpen(!open)} style={styles.head}><I size={20} color={color[tone]} /><Text style={styles.flex} numberOfLines={open ? undefined : 2}>{i + 1}. {a.text}</Text><Text variant="name">{num(a.points)}</Text></Pressable>
    {open && <View style={styles.body}>{a.figure && <Figure value={a.figure} />}<Text tone="muted">Đáp án đúng: <Text variant="strong" tone="good">{a.options[a.answerIndex]}</Text></Text>{!a.correct && <Text tone="muted">Bạn chọn: <Text>{a.choice === null ? 'chưa kịp trả lời' : a.options[a.choice]}</Text></Text>}<Text>{a.explanation}</Text>
      <View style={styles.meta}><DifficultyTag value={a.difficulty} /><Text variant="small" tone="muted">{a.category}, {(a.timeMs / 1000).toFixed(1).replace('.', ',')} giây</Text></View><ReportButton id={a.id} text={a.text} /></View>}</Card>;
}
export const ReviewList = ({ answers }: { answers: Review[] }) => <Section title="Xem lại đáp án">{answers.map((a, i) => <Item key={i} a={a} i={i} />)}</Section>;
const styles = StyleSheet.create({ card: { padding: 0, gap: 0, borderLeftWidth: 4 }, head: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, minHeight: 56 }, flex: { flex: 1 }, body: { gap: space.md, padding: space.md, borderTopWidth: 1, borderTopColor: color.border, alignItems: 'flex-start' }, meta: { flexDirection: 'row', alignItems: 'center', gap: space.sm } });
