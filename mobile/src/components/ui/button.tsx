import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from './text';
import { color, radius, space, type Tone } from '@/lib/theme';

const LOOK: Record<'cta' | 'outline' | 'ghost' | 'gold' | 'danger', { bg: string; border: string; text: Tone }> = {
  cta: { bg: color.primary, border: color.neon, text: 'white' }, outline: { bg: color.raised, border: color.input, text: 'text' }, ghost: { bg: 'transparent', border: 'transparent', text: 'muted' },
  gold: { bg: color.gold, border: color.gold, text: 'ink' }, danger: { bg: 'transparent', border: color.bad, text: 'bad' },
};
interface Props { children?: string; icon?: LucideIcon; label?: string; look?: keyof typeof LOOK; small?: boolean; busy?: boolean; disabled?: boolean; onPress: () => void; style?: StyleProp<ViewStyle> }
// Nút chỉ có biểu tượng thì phải truyền label cho trình đọc màn hình.
export function Button({ children, icon: I, label, look = 'cta', small, busy, disabled, onPress, style }: Props) {
  const c = LOOK[look], off = disabled || busy;
  return <Pressable accessibilityRole="button" accessibilityLabel={label ?? children} accessibilityState={{ disabled: !!off, busy: !!busy }} disabled={off} onPress={onPress}
    style={({ pressed }) => [styles.base, small ? styles.small : styles.large, { backgroundColor: c.bg, borderColor: c.border }, pressed && styles.pressed, off && styles.off, style]}>
    {busy ? <ActivityIndicator color={color[c.text]} /> : I && <I size={small ? 17 : 21} color={color[c.text]} />}
    {children && <Text variant={small ? 'strong' : 'name'} tone={c.text} numberOfLines={1} style={styles.label}>{children}</Text>}
  </Pressable>;
}
const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, borderWidth: 1, borderRadius: radius.md }, label: { flexShrink: 1 },
  small: { minHeight: 44, minWidth: 44, paddingHorizontal: space.md }, large: { minHeight: 54, minWidth: 54, paddingHorizontal: space.xl }, pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] }, off: { opacity: 0.45 },
});
