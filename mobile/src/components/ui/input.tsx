import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { Text } from './text';
import { color, font, radius, space } from '@/lib/theme';

export function Input({ label, hint, invalid, style, ...props }: TextInputProps & { label: string; hint?: string; invalid?: boolean }) {
  const [focus, setFocus] = useState(false);
  return <View style={styles.field}><Text variant="strong">{label}</Text>
    <TextInput accessibilityLabel={label} accessibilityHint={hint} placeholderTextColor={color.input} selectionColor={color.neon} maxFontSizeMultiplier={1.4} {...props} onFocus={e => { setFocus(true); props.onFocus?.(e); }} onBlur={e => { setFocus(false); props.onBlur?.(e); }} style={[styles.input, focus && { borderColor: color.cyan }, invalid && { borderColor: color.bad }, style]} />
    {hint && <Text variant="small" tone="muted">{hint}</Text>}</View>;
}
const styles = StyleSheet.create({ field: { gap: space.xs + 2 }, input: { minHeight: 50, borderWidth: 1, borderColor: color.input, borderRadius: radius.md, backgroundColor: color.deep, paddingHorizontal: space.lg, color: color.text, fontFamily: font.body, fontSize: 16 } });
