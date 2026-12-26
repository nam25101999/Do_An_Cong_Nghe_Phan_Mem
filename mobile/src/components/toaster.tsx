import { useEffect, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from './ui/button';
import { Text } from './ui/text';
import { color, radius, space } from '@/lib/theme';
import { toast, toastStore, type Toast } from '@/lib/toast';

const BORDER = { plain: color.neon, good: color.good, bad: color.bad };
function Item({ t }: { t: Toast }) {
  useEffect(() => { const timer = setTimeout(() => toast.dismiss(t.id), t.ms); return () => clearTimeout(timer); }, [t]);
  return <View accessibilityLiveRegion="polite" accessibilityRole="alert" style={[styles.item, { borderLeftColor: BORDER[t.tone] }]}><Text style={styles.text}>{t.text}</Text>{t.action && <Button small onPress={() => { toast.dismiss(t.id); t.action!.run(); }}>{t.action.label}</Button>}</View>;
}
export function Toaster() {
  const list = useSyncExternalStore(toastStore.subscribe, toastStore.read, toastStore.read), { top } = useSafeAreaInsets();
  return <View style={[styles.wrap, { top: top + space.sm }]}>{list.map(t => <Item key={t.id} t={t} />)}</View>;
}
const styles = StyleSheet.create({ wrap: { position: 'absolute', left: space.lg, right: space.lg, gap: space.sm, pointerEvents: 'box-none' }, item: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: color.raised, borderWidth: 1, borderColor: color.input, borderLeftWidth: 4, borderRadius: radius.md, padding: space.md, boxShadow: '0 10px 24px rgba(0, 0, 0, .5)' }, text: { flex: 1 } });
