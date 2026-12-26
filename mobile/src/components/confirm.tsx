import { StyleSheet, View } from 'react-native';
import { Button } from './ui/button';
import { Dialog } from './ui/dialog';
import { space } from '@/lib/theme';

interface Props { open: boolean; onClose: () => void; title: string; text: string; action: string; onConfirm: () => void }
export function Confirm({ open, onClose, title, text, action, onConfirm }: Props) {
  return <Dialog open={open} onClose={onClose} title={title} text={text}><View style={styles.row}><Button look="outline" onPress={onClose} style={styles.half}>Ở lại</Button><Button look="danger" onPress={() => { onClose(); onConfirm(); }} style={styles.half}>{action}</Button></View></Dialog>;
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: space.md }, half: { flex: 1, paddingHorizontal: space.sm } });
