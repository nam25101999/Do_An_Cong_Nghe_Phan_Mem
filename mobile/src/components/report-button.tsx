import { useMutation } from '@tanstack/react-query';
import { Flag } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button } from './ui/button';
import { Dialog } from './ui/dialog';
import { Input } from './ui/input';
import { Text } from './ui/text';
import { api } from '@/lib/api';
import { color, space } from '@/lib/theme';
import { toast } from '@/lib/toast';
import { REASON } from '@/lib/types';

export function ReportButton({ id, text }: { id: number; text: string }) {
  const [open, setOpen] = useState(false), [reason, setReason] = useState<keyof typeof REASON | null>(null), [note, setNote] = useState('');
  const send = useMutation({ mutationFn: () => api(`/questions/${id}/report`, { body: { reason, note } }), onSuccess: () => { setOpen(false); toast.success('Cảm ơn bạn, quản trị viên sẽ xem lại câu này'); } });
  return <><Button small look="ghost" icon={Flag} onPress={() => setOpen(true)}>Báo lỗi câu này</Button><Dialog open={open} onClose={() => setOpen(false)} title="Báo lỗi câu hỏi" text={text}>
    <View accessibilityRole="radiogroup">{(Object.keys(REASON) as (keyof typeof REASON)[]).map(key => <Pressable key={key} accessibilityRole="radio" accessibilityState={{ checked: reason === key }} onPress={() => setReason(key)} style={styles.row}><View style={[styles.dot, reason === key && styles.on]} /><Text>{REASON[key]}</Text></Pressable>)}</View>
    <Input label="Ghi chú (không bắt buộc)" value={note} onChangeText={setNote} maxLength={300} multiline />{send.error && <Text accessibilityRole="alert" tone="bad">{send.error.message}</Text>}<Button disabled={!reason} busy={send.isPending} onPress={() => send.mutate()}>Gửi báo lỗi</Button></Dialog></>;
}
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 }, dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: color.input }, on: { borderColor: color.neon, borderWidth: 6 } });
