import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Text } from './text';
import { color, radius, space } from '@/lib/theme';

export function Dialog({ open, onClose, title, text, children }: { open: boolean; onClose: () => void; title: string; text?: string; children: React.ReactNode }) {
  return <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.fill}><Pressable accessibilityLabel="Đóng" onPress={onClose} style={[StyleSheet.absoluteFill, styles.scrim]} />
      <ScrollView accessibilityViewIsModal style={styles.box} contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled"><Text variant="title">{title}</Text>{text && <Text tone="muted">{text}</Text>}{children}</ScrollView></KeyboardAvoidingView></Modal>;
}
const styles = StyleSheet.create({ fill: { flex: 1, justifyContent: 'center', padding: space.xl }, scrim: { backgroundColor: color.scrim }, box: { flexGrow: 0, width: '100%', maxWidth: 440, alignSelf: 'center', backgroundColor: color.raised, borderColor: color.input, borderWidth: 1, borderRadius: radius.xl }, inner: { padding: space.xl, gap: space.lg } });
