import { Check, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { DifficultyTag, Figure } from './bits';
import { Card } from './ui/card';
import { Text } from './ui/text';
import { color, fade, radius, space, type Tone } from '@/lib/theme';
import type { Question, Reveal } from '@/lib/types';

interface Props { question: Question; choice: number | null; reveal: Reveal | null; rivalChoice?: number | null; rivalName?: string; disabled?: boolean; onChoose: (i: number) => void }
// Thời gian ghi nhớ còn lại của câu trí nhớ, đếm từ số máy chủ báo lúc mới nhận câu.
function useMemorize(ms: number) {
  const [end] = useState(() => performance.now() + ms), [left, setLeft] = useState(ms), on = left > 0;
  useEffect(() => { if (!on) return; const t = setInterval(() => setLeft(Math.max(0, end - performance.now())), 100); return () => clearInterval(t); }, [end, on]);
  return left;
}
// Bảng câu hỏi dùng chung cho chơi đơn và đấu 1v1. Nơi dùng phải đặt key theo từng câu, để thời gian ghi nhớ tính lại từ đầu.
export function QuestionBoard({ question, choice, reveal, rivalChoice, rivalName, disabled, onChoose }: Props) {
  const [total] = useState(question.memorizeMs), left = useMemorize(total);
  if (left > 0 && !reveal) return <Card tone="cyan" style={styles.memory}><Text variant="title" center>Ghi nhớ hình này</Text><Text tone="muted" center>Hình biến mất rồi câu hỏi mới hiện ra.</Text>{question.figure && <Figure value={question.figure} />}
    <View style={styles.track}><View style={{ height: '100%', width: `${(left / total) * 100}%`, backgroundColor: color.cyan }} /></View><Text accessibilityRole="timer" accessibilityLabel={`Còn ${Math.ceil(left / 1000)} giây để ghi nhớ`} variant="hero">{Math.ceil(left / 1000)}</Text></Card>;
  const locked = disabled || choice !== null || !!reveal, mood: Tone = !reveal || choice === null ? 'neon' : choice === reveal.correctChoice ? 'good' : 'bad';
  return <View style={styles.board}>
    <Card tone={mood} style={styles.ask}><View style={styles.meta}><Text variant="strong" tone="muted">{question.category}</Text><DifficultyTag value={question.difficulty} /></View><Text variant="question" center accessibilityRole="header">{question.text}</Text>{question.figure && (!question.memory || reveal) && <Figure value={question.figure} />}</Card>
    {question.options.map((option, i) => {
      const right = reveal?.correctChoice === i, picked = choice === i, wrong = !!reveal && picked && !right, tone: Tone = right ? 'good' : wrong ? 'bad' : picked ? 'neon' : 'input', on = right || wrong || picked;
      return <Pressable key={i} accessibilityRole="button" accessibilityLabel={`${'ABCDEF'[i]}. ${option}${right ? ', đáp án đúng' : wrong ? ', bạn chọn sai' : ''}`} accessibilityState={{ disabled: locked, selected: picked }} disabled={locked} onPress={() => onChoose(i)}
        style={({ pressed }) => [styles.option, { borderColor: color[tone] }, on && { backgroundColor: fade(color[tone], 0.2) }, pressed && styles.pressed, !!reveal && !right && !wrong && styles.faded]}>
        <View style={[styles.letter, { backgroundColor: color[tone] }]}>{right ? <Check size={20} color={color.background} strokeWidth={3} /> : wrong ? <X size={20} color={color.background} strokeWidth={3} /> : <Text variant="name">{'ABCDEF'[i]}</Text>}</View>
        <Text variant="strong" style={styles.label}>{option}</Text>{reveal && rivalChoice === i && <Text variant="small" tone="bad" numberOfLines={1} style={styles.rival}>{rivalName}</Text>}</Pressable>;
    })}</View>;
}
// Đồng hồ: vòng tròn vơi dần kèm số giây; 5 giây cuối đổi màu.
export function TimerRing({ left, limit, paused, size = 74 }: { left: number; limit: number; paused?: boolean; size?: number }) {
  const p = paused ? 0 : Math.min(1, left / limit), c = 2 * Math.PI * 43, seconds = Math.ceil(Math.min(left, limit) / 1000), hot = !paused && left < 5000, tone: Tone = hot ? 'bad' : left < 10_000 ? 'gold' : 'cyan';
  return <View accessible accessibilityRole="timer" accessibilityLabel={paused ? 'Đã dừng đồng hồ' : `Còn ${seconds} giây`} style={[styles.ring, { width: size, height: size }]}>
    <Svg viewBox="0 0 100 100" width={size} height={size} style={[StyleSheet.absoluteFill, styles.turn]}><Circle cx={50} cy={50} r={43} fill={color.deep} stroke={color.raised} strokeWidth={8} />{p > 0 && <Circle cx={50} cy={50} r={43} fill="none" stroke={color[tone]} strokeWidth={8} strokeDasharray={[c * p, c]} />}</Svg>
    <Text variant="title" tone={paused ? 'muted' : hot ? 'bad' : 'text'} allowFontScaling={false}>{paused ? '–' : seconds}</Text></View>;
}
export const ProgressDots = ({ index, total, last }: { index: number; total: number; last: boolean | null }) => <View accessible accessibilityLabel={`Câu ${index + 1} trên ${total}`} style={styles.dots}>{Array.from({ length: total }, (_, i) => <View key={i} style={[styles.dot, { backgroundColor: i < index ? color.primary : i > index ? color.raised : last === null ? color.cyan : last ? color.good : color.bad }]} />)}</View>;
const styles = StyleSheet.create({
  board: { gap: space.md }, memory: { alignItems: 'center', paddingVertical: space.xl }, track: { height: 10, alignSelf: 'stretch', borderRadius: radius.full, overflow: 'hidden', backgroundColor: color.deep }, ask: { alignItems: 'center', paddingVertical: space.xl }, meta: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  option: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 60, borderWidth: 1.5, borderRadius: radius.md, backgroundColor: color.card, padding: space.sm }, pressed: { borderColor: color.cyan, transform: [{ scale: 0.985 }] }, faded: { opacity: 0.45 }, letter: { width: 40, height: 40, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' }, label: { flex: 1 }, rival: { maxWidth: 90 },
  ring: { alignItems: 'center', justifyContent: 'center' }, turn: { transform: [{ rotate: '-90deg' }] }, dots: { flexDirection: 'row', gap: 4 }, dot: { flex: 1, height: 6, borderRadius: 3 },
});
